import { uploadPendingAvatar } from "@/lib/avatar";
import { supabase } from "@/lib/supabase";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { ReactNode, useCallback, useEffect, useRef } from "react";
import {
  Alert,
  Animated,
  Image,
  StatusBar as NativeStatusBar,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import RefreshableScrollView from "../components/RefreshableScrollView";

const GLOW_COLORS = ["#E23744", "#4C6EF5", "#22B07D", "#F2AF3A", "#8B5CF6", "#0EA5E9"];

type HsvColor = { h: number; s: number; v: number };

function hexToHsv(hex: string): HsvColor {
  const value = hex.replace("#", "");
  const r = parseInt(value.slice(0, 2), 16) / 255;
  const g = parseInt(value.slice(2, 4), 16) / 255;
  const b = parseInt(value.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  let h = 0;
  if (delta) {
    if (max === r) h = 60 * (((g - b) / delta) % 6);
    else if (max === g) h = 60 * ((b - r) / delta + 2);
    else h = 60 * ((r - g) / delta + 4);
  }
  return { h: (h + 360) % 360, s: max === 0 ? 0 : delta / max, v: max };
}

function hsvToHex({ h, s, v }: HsvColor): string {
  const chroma = v * s;
  const x = chroma * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = v - chroma;
  const rgb =
    h < 60
      ? [chroma, x, 0]
      : h < 120
        ? [x, chroma, 0]
        : h < 180
          ? [0, chroma, x]
          : h < 240
            ? [0, x, chroma]
            : h < 300
              ? [x, 0, chroma]
              : [chroma, 0, x];
  return `#${rgb
    .map((channel) =>
      Math.round((channel + m) * 255)
        .toString(16)
        .padStart(2, "0")
    )
    .join("")
    .toUpperCase()}`;
}

function hexToRgba(hex: string, opacity: number): string {
  const value = hex.replace("#", "");
  const red = parseInt(value.slice(0, 2), 16);
  const green = parseInt(value.slice(2, 4), 16);
  const blue = parseInt(value.slice(4, 6), 16);
  return `rgba(${red}, ${green}, ${blue}, ${opacity})`;
}

function ColorPickerPanel({
  initialColor,
  initialOpacity,
  colors,
  onApply,
}: {
  initialColor: string;
  initialOpacity: number;
  colors: ProfileColors;
  onApply: (hex: string, opacity: number) => void;
}) {
  const [hsv, setHsv] = React.useState(() => hexToHsv(initialColor));
  const [opacity, setOpacity] = React.useState(initialOpacity);
  const [squareWidth, setSquareWidth] = React.useState(280);
  const [hueWidth, setHueWidth] = React.useState(280);
  const [opacityWidth, setOpacityWidth] = React.useState(280);
  const pickerRef = useRef({ hsv, opacity });
  useEffect(() => {
    pickerRef.current = { hsv, opacity };
  }, [hsv, opacity]);
  const hueColor = hsvToHex({ h: hsv.h, s: 1, v: 1 });
  const selectedHex = hsvToHex(hsv);

  const updateHsv = (next: HsvColor) => {
    pickerRef.current = { ...pickerRef.current, hsv: next };
    setHsv(next);
  };
  const updateOpacity = (next: number) => {
    pickerRef.current = { ...pickerRef.current, opacity: next };
    setOpacity(next);
  };

  return (
    <View
      style={[
        styles.colorPickerPanel,
        { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
      ]}
    >
      <View
        style={styles.saturationSquare}
        onLayout={(event) => setSquareWidth(event.nativeEvent.layout.width)}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderGrant={(event) => {
          const x = Math.max(0, Math.min(squareWidth, event.nativeEvent.locationX));
          const y = Math.max(0, Math.min(176, event.nativeEvent.locationY));
          updateHsv({ ...pickerRef.current.hsv, s: x / squareWidth, v: 1 - y / 176 });
        }}
        onResponderMove={(event) => {
          const x = Math.max(0, Math.min(squareWidth, event.nativeEvent.locationX));
          const y = Math.max(0, Math.min(176, event.nativeEvent.locationY));
          updateHsv({ ...pickerRef.current.hsv, s: x / squareWidth, v: 1 - y / 176 });
        }}
      >
        <View
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, { backgroundColor: hueColor }]}
        />
        <LinearGradient
          pointerEvents="none"
          colors={["#FFFFFF", "rgba(255,255,255,0)"]}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={StyleSheet.absoluteFill}
        />
        <LinearGradient
          pointerEvents="none"
          colors={["rgba(0,0,0,0)", "#000000"]}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        <View
          pointerEvents="none"
          style={[
            styles.squareCursor,
            { left: hsv.s * squareWidth - 9, top: (1 - hsv.v) * 176 - 9 },
          ]}
        />
      </View>

      <View
        style={styles.pickerTrack}
        onLayout={(event) => setHueWidth(event.nativeEvent.layout.width)}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderGrant={(event) =>
          updateHsv({
            ...pickerRef.current.hsv,
            h: Math.max(0, Math.min(1, event.nativeEvent.locationX / hueWidth)) * 360,
          })
        }
        onResponderMove={(event) =>
          updateHsv({
            ...pickerRef.current.hsv,
            h: Math.max(0, Math.min(1, event.nativeEvent.locationX / hueWidth)) * 360,
          })
        }
      >
        <LinearGradient
          pointerEvents="none"
          colors={["#FF0000", "#FFFF00", "#00FF00", "#00FFFF", "#0000FF", "#FF00FF", "#FF0000"]}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={StyleSheet.absoluteFill}
        />
        <View
          pointerEvents="none"
          style={[styles.trackCursor, { left: (hsv.h / 360) * hueWidth - 8 }]}
        />
      </View>

      <View
        style={styles.pickerTrack}
        onLayout={(event) => setOpacityWidth(event.nativeEvent.layout.width)}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderGrant={(event) =>
          updateOpacity(Math.max(0, Math.min(1, event.nativeEvent.locationX / opacityWidth)))
        }
        onResponderMove={(event) =>
          updateOpacity(Math.max(0, Math.min(1, event.nativeEvent.locationX / opacityWidth)))
        }
      >
        <View pointerEvents="none" style={styles.checkerboard}>
          {Array.from({ length: 4 }, (_, row) => (
            <View key={row} style={styles.checkerboardRow}>
              {Array.from({ length: 24 }, (_, column) => (
                <View
                  key={column}
                  style={[
                    styles.checkerCell,
                    { backgroundColor: (row + column) % 2 ? "#777" : "#BDBDBD" },
                  ]}
                />
              ))}
            </View>
          ))}
        </View>
        <LinearGradient
          pointerEvents="none"
          colors={[hexToRgba(selectedHex, 0), selectedHex]}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={StyleSheet.absoluteFill}
        />
        <View pointerEvents="none" style={[styles.trackCursor, { left: opacity * opacityWidth - 8 }]} />
      </View>

      <View style={styles.pickerFooter}>
        <View
          style={[
            styles.colorPreview,
            { backgroundColor: hexToRgba(selectedHex, opacity) },
          ]}
        />
        <Text style={[styles.pickerHexText, { color: colors.text }]}>
          {selectedHex} · {Math.round(opacity * 100)}%
        </Text>
        <TouchableOpacity
          style={styles.useColorButton}
          onPress={() => onApply(selectedHex, opacity)}
        >
          <Text style={styles.useColorText}>Use color</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

function normalizeHexColor(input: string): string | null {
  let value = input.trim().replace("#", "");
  if (/^[0-9a-fA-F]{3}$/.test(value)) {
    value = value
      .split("")
      .map((character) => character + character)
      .join("");
  }
  if (!/^[0-9a-fA-F]{6}$/.test(value)) return null;
  return `#${value.toUpperCase()}`;
}

function AnimatedProfileBlock({ children, delay = 0 }: { children: ReactNode; delay?: number }) {
  const [progress] = React.useState(() => new Animated.Value(0));

  useEffect(() => {
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: 360,
      delay,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [delay, progress]);

  return (
    <Animated.View
      style={{
        opacity: progress,
        transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }],
      }}
    >
      {children}
    </Animated.View>
  );
}

type ProfileColors = {
  background: [string, string, string];
  surface: string;
  surfaceAlt: string;
  border: string;
  text: string;
  muted: string;
  accent: string;
  inactive: string;
};

export default function ProfilePage() {
  const router = useRouter();
  const avatar = require("../assets/home/6.jpg");
  const [isDarkMode, setIsDarkMode] = React.useState(true);
  const [avatarGlowColor, setAvatarGlowColor] = React.useState<string>("#E23744");
  const [proBadgeColor, setProBadgeColor] = React.useState<string>("#E23744");
  const [avatarGlowOpacity, setAvatarGlowOpacity] = React.useState(1);
  const [proBadgeOpacity, setProBadgeOpacity] = React.useState(1);
  const [showGlowOptions, setShowGlowOptions] = React.useState<boolean>(false);
  const [showProOptions, setShowProOptions] = React.useState<boolean>(false);
  const [notificationsEnabled, setNotificationsEnabled] = React.useState(true);
  const [customGlowColors, setCustomGlowColors] = React.useState<string[]>([]);
  const [customProColors, setCustomProColors] = React.useState<string[]>([]);
  const [showGlowPalette, setShowGlowPalette] = React.useState(false);
  const [showProPalette, setShowProPalette] = React.useState(false);
  const [customColorInput, setCustomColorInput] = React.useState("");
  const [colorInputError, setColorInputError] = React.useState("");
  const [animationVersion, setAnimationVersion] = React.useState(0);
  const [displayName, setDisplayName] = React.useState("");
  const [displayEmail, setDisplayEmail] = React.useState("");
  const [avatarUrl, setAvatarUrl] = React.useState<string | null>(null);
  const [totalOrders, setTotalOrders] = React.useState(0);
  const [activeOrders, setActiveOrders] = React.useState(0);
  const [favoriteCount, setFavoriteCount] = React.useState(0);

  useFocusEffect(
    useCallback(() => {
      let active = true;

      (async () => {
        const { data } = await supabase.auth.getSession();
        const user = data.session?.user;
        if (!user || !active) return;

        setDisplayEmail(user.email ?? "");

        const { data: profile } = await supabase
          .from("profiles")
          .select("first_name, last_name, avatar_url")
          .eq("id", user.id)
          .maybeSingle();
        if (!active) return;

        const fullName = [profile?.first_name, profile?.last_name].filter(Boolean).join(" ");
        setDisplayName(fullName || "Wheelix User");

        let url: string | null = profile?.avatar_url ?? null;

        if (!url && user.email) {
          url = await uploadPendingAvatar(user.id, user.email);
        }
        if (active) setAvatarUrl(url);

        const [bookingsRes, favsRes] = await Promise.all([
          supabase.from("bookings").select("id, status").eq("customer_id", user.id),
          supabase.from("favorites").select("branch_id").eq("user_id", user.id),
        ]);

        if (!active) return;
        if (!bookingsRes.error && bookingsRes.data) {
          setTotalOrders(bookingsRes.data.length);
          setActiveOrders(
            bookingsRes.data.filter((b: { status: string }) =>
              ["pending", "confirmed", "in_progress"].includes(b.status)
            ).length
          );
        }
        if (!favsRes.error && favsRes.data) {
          setFavoriteCount(favsRes.data.length);
        }
      })();

      return () => {
        active = false;
      };
    }, [])
  );

  const colors: ProfileColors = isDarkMode
    ? {
        background: ["#13131B", "#191923", "#25252D"],
        surface: "#20202B",
        surfaceAlt: "#191923",
        border: "#393944",
        text: "#F7F8FC",
        muted: "#AAAAB4",
        accent: "#A33622",
        inactive: "#B8B8C0",
      }
    : {
        background: ["#FFFFFF", "#FAF6F3", "#F3F4F8"],
        surface: "#FFFFFF",
        surfaceAlt: "#FAF6F3",
        border: "#F0E8E3",
        text: "#13131B",
        muted: "#786A63",
        accent: "#A33622",
        inactive: "#77717A",
      };

  const addCustomColor = (
    color: string,
    setSelectedColor: React.Dispatch<React.SetStateAction<string>>,
    setCustomColors: React.Dispatch<React.SetStateAction<string[]>>
  ) => {
    setSelectedColor(color);
    if (!GLOW_COLORS.includes(color)) {
      setCustomColors((previous) => {
        if (previous.includes(color)) return previous;
        return [...previous, color].slice(-8);
      });
    }
  };

  const renderColorSwatches = (
    selectedColor: string,
    setSelectedColor: React.Dispatch<React.SetStateAction<string>>,
    selectedOpacity: number,
    setSelectedOpacity: React.Dispatch<React.SetStateAction<number>>,
    customColors: string[],
    setCustomColors: React.Dispatch<React.SetStateAction<string[]>>,
    showPalette: boolean,
    setShowPalette: React.Dispatch<React.SetStateAction<boolean>>,
    prefix: string
  ) => (
    <>
      <View style={styles.colorControlsRow}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          nestedScrollEnabled
          contentContainerStyle={styles.colorSwatchScroll}
          style={styles.colorSwatchScroller}
        >
          {[...GLOW_COLORS, ...customColors].map((color) => (
            <Pressable
              key={`${prefix}-${color}`}
              style={[
                styles.colorSwatch,
                { backgroundColor: color },
                selectedColor === color && styles.colorSwatchActive,
              ]}
              onPress={() => {
                setSelectedColor(color);
                setSelectedOpacity(1);
              }}
              accessibilityRole="button"
              accessibilityLabel={`Select ${color}`}
            >
              {selectedColor === color ? <Ionicons name="checkmark" size={14} color="#fff" /> : null}
            </Pressable>
          ))}
        </ScrollView>
        <TouchableOpacity
          style={[
            styles.customPaletteButton,
            { borderColor: colors.border, backgroundColor: colors.surfaceAlt },
          ]}
          onPress={() => setShowPalette((shown) => !shown)}
          accessibilityRole="button"
          accessibilityState={{ expanded: showPalette }}
        >
          <Ionicons name="color-palette-outline" size={14} color={colors.accent} />
          <Text style={[styles.customPaletteButtonText, { color: colors.text }]}>Custom</Text>
        </TouchableOpacity>
      </View>
      {showPalette && (
        <ColorPickerPanel
          key={`${prefix}-picker`}
          initialColor={selectedColor}
          initialOpacity={selectedOpacity}
          colors={colors}
          onApply={(color, opacity) => {
            addCustomColor(color, setSelectedColor, setCustomColors);
            setSelectedOpacity(opacity);
            setShowPalette(false);
          }}
        />
      )}
      <View style={styles.customColorRow}>
        <TextInput
          value={customColorInput}
          onChangeText={(value) => {
            setCustomColorInput(value);
            if (colorInputError) setColorInputError("");
          }}
          placeholder="#RRGGBB"
          placeholderTextColor="#9AA1B2"
          autoCapitalize="characters"
          autoCorrect={false}
          maxLength={7}
          style={[
            styles.customColorInput,
            {
              backgroundColor: colors.surfaceAlt,
              borderColor: colors.border,
              color: colors.text,
            },
          ]}
          accessibilityLabel="Enter a custom HEX color"
        />
        <TouchableOpacity
          style={styles.addColorBtn}
          onPress={() => {
            const normalized = normalizeHexColor(customColorInput);
            if (!normalized) {
              setColorInputError("Enter a valid HEX color, such as #4C6EF5");
              return;
            }
            setColorInputError("");
            addCustomColor(normalized, setSelectedColor, setCustomColors);
            setSelectedOpacity(1);
            setCustomColorInput("");
          }}
          accessibilityRole="button"
          accessibilityLabel="Add HEX color"
        >
          <Ionicons name="add" size={16} color="#FFFFFF" />
          <Text style={styles.addColorBtnText}>Add</Text>
        </TouchableOpacity>
      </View>
      {colorInputError ? <Text style={styles.colorInputError}>{colorInputError}</Text> : null}
    </>
  );

  return (
    <SafeAreaView style={StyleSheet.flatten([styles.safe, { backgroundColor: colors.background[0] }])}>
      <StatusBar style={isDarkMode ? "light" : "dark"} />

      <LinearGradient
        colors={colors.background}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={{
          flex: 1,
          paddingTop: Platform.OS === "android" ? (NativeStatusBar.currentHeight || 20) + 4 : 0,
        }}
      >
        <View style={styles.topGlow} />

        <RefreshableScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          onRefreshComplete={() => setAnimationVersion((version) => version + 1)}
        >
          <AnimatedProfileBlock key={`${animationVersion}-header`} delay={0}>
            <View style={styles.headerRow}>
              <Text style={[styles.headerTitle, { color: colors.text }]}>Profile</Text>
              <View style={styles.headerActions}>
                <Pressable
                  style={[
                    styles.headerIconBtn,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                  ]}
                  onPress={() =>
                    Alert.alert(
                      "Help & Support",
                      "For help with an order, open My Orders. Additional support options are not available yet."
                    )
                  }
                >
                  <Ionicons name="settings-outline" size={20} color={colors.accent} />
                </Pressable>
                <Pressable
                  style={[
                    styles.modeToggle,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                  ]}
                  onPress={() => setIsDarkMode((current) => !current)}
                  accessibilityRole="switch"
                  accessibilityLabel={`Switch to ${isDarkMode ? "light" : "dark"} mode`}
                  accessibilityState={{ checked: isDarkMode }}
                >
                  <Ionicons
                    name={isDarkMode ? "moon" : "sunny-outline"}
                    size={18}
                    color={colors.accent}
                  />
                  <View
                    style={[
                      styles.toggleTrack,
                      { backgroundColor: isDarkMode ? colors.accent : "#D9D4D0" },
                    ]}
                  >
                    <View
                      style={[
                        styles.toggleThumb,
                        { alignSelf: isDarkMode ? "flex-end" : "flex-start" },
                      ]}
                    />
                  </View>
                </Pressable>
              </View>
            </View>
          </AnimatedProfileBlock>

          <AnimatedProfileBlock key={`${animationVersion}-profile`} delay={55}>
            <View
              style={[
                styles.profileCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <View style={styles.profileTopRow}>
                <View style={styles.avatarWrap}>
                  <View
                    style={[
                      styles.avatarGlow,
                      {
                        backgroundColor: hexToRgba(avatarGlowColor, avatarGlowOpacity * 0.19),
                      },
                    ]}
                  />
                  <Image
                    source={avatarUrl ? { uri: avatarUrl } : avatar}
                    style={[
                      styles.avatar,
                      {
                        borderColor: hexToRgba(avatarGlowColor, avatarGlowOpacity * 0.6),
                        shadowColor: avatarGlowColor,
                        shadowOpacity: 0.45 * avatarGlowOpacity,
                      },
                    ]}
                  />
                </View>

                <View style={styles.profileTextWrap}>
                  <Text style={[styles.name, { color: colors.text }]}>{displayName}</Text>
                  <Text style={[styles.email, { color: colors.muted }]}>{displayEmail}</Text>

                  <View style={styles.badgeRow}>
                    <View
                      style={[
                        styles.proBadge,
                        { backgroundColor: hexToRgba(proBadgeColor, proBadgeOpacity) },
                      ]}
                    >
                      <Ionicons name="star" size={12} color="#fff" />
                      <Text style={styles.proText}>Pro Member</Text>
                    </View>
                  </View>
                </View>
              </View>

              <View style={styles.statsRow}>
                <View
                  style={[
                    styles.statCard,
                    { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
                  ]}
                >
                  <Text style={[styles.statLabel, { color: colors.muted }]}>Orders</Text>
                  <Text style={[styles.statNumber, { color: colors.text }]}>{totalOrders}</Text>
                </View>
                <View
                  style={[
                    styles.statCard,
                    { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
                  ]}
                >
                  <Text style={[styles.statLabel, { color: colors.muted }]}>Active</Text>
                  <Text style={[styles.statNumber, { color: colors.text }]}>{activeOrders}</Text>
                </View>
                <View
                  style={[
                    styles.statCard,
                    { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
                  ]}
                >
                  <Text style={[styles.statLabel, { color: colors.muted }]}>Saved</Text>
                  <Text style={[styles.statNumber, { color: colors.text }]}>{favoriteCount}</Text>
                </View>
              </View>
            </View>
          </AnimatedProfileBlock>

          <AnimatedProfileBlock key={`${animationVersion}-account`} delay={110}>
            <Text style={[styles.sectionHeading, { color: colors.text }]}>Account</Text>
            <View
              style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
            >
              <OptionRow
                colors={colors}
                icon="list-outline"
                label="My Orders"
                onPress={() => router.push("/cart")}
              />
              <Divider colors={colors} />
              <OptionRow
                colors={colors}
                icon="heart-outline"
                label="Favorites"
                onPress={() => router.push("/favourite")}
              />
              <Divider colors={colors} />
              <OptionRow
                colors={colors}
                icon="card-outline"
                label="Payment Methods"
                onPress={() =>
                  Alert.alert(
                    "Payment Methods",
                    "Wheelix currently supports cash payments at the shop."
                  )
                }
              />

              <Divider colors={colors} />
              <OptionRow
                colors={colors}
                icon="color-palette-outline"
                label="Border / Shadow Color"
                onPress={() => setShowGlowOptions((prev) => !prev)}
              />

              {showGlowOptions &&
                renderColorSwatches(
                  avatarGlowColor,
                  setAvatarGlowColor,
                  avatarGlowOpacity,
                  setAvatarGlowOpacity,
                  customGlowColors,
                  setCustomGlowColors,
                  showGlowPalette,
                  setShowGlowPalette,
                  "border"
                )}

              <Divider colors={colors} />
              <OptionRow
                colors={colors}
                icon="star-outline"
                label="Pro Member Color"
                onPress={() => setShowProOptions((prev) => !prev)}
              />

              {showProOptions &&
                renderColorSwatches(
                  proBadgeColor,
                  setProBadgeColor,
                  proBadgeOpacity,
                  setProBadgeOpacity,
                  customProColors,
                  setCustomProColors,
                  showProPalette,
                  setShowProPalette,
                  "pro"
                )}
            </View>
          </AnimatedProfileBlock>

          <AnimatedProfileBlock key={`${animationVersion}-support`} delay={165}>
            <Text style={[styles.sectionHeading, { color: colors.text }]}>Support</Text>
            <View
              style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
            >
              <Pressable
                style={styles.optionRow}
                onPress={() => setNotificationsEnabled((enabled) => !enabled)}
                accessibilityRole="switch"
                accessibilityLabel="Notifications"
                accessibilityState={{ checked: notificationsEnabled }}
              >
                <View style={styles.optionLeft}>
                  <View style={[styles.optionIconWrap, { backgroundColor: isDarkSurface(colors) }]}>
                    <Ionicons name="notifications-outline" size={18} color={colors.accent} />
                  </View>
                  <Text style={[styles.optionText, { color: colors.text }]}>Notifications</Text>
                </View>
                <View
                  style={[
                    styles.notificationSwitch,
                    { backgroundColor: notificationsEnabled ? colors.accent : colors.border },
                  ]}
                >
                  <View
                    style={[
                      styles.notificationSwitchThumb,
                      { alignSelf: notificationsEnabled ? "flex-end" : "flex-start" },
                    ]}
                  />
                </View>
              </Pressable>
              <Divider colors={colors} />
              <OptionRow
                colors={colors}
                icon="help-circle-outline"
                label="Help & Support"
                onPress={() =>
                  Alert.alert(
                    "Help & Support",
                    "For help with an order, open My Orders. Additional support options are not available yet."
                  )
                }
              />
            </View>
          </AnimatedProfileBlock>

          <AnimatedProfileBlock key={`${animationVersion}-logout`} delay={220}>
            <Pressable
              onPress={async () => {
                await supabase.auth.signOut();
                router.replace("/login");
              }}
              android_ripple={{ color: "rgba(226,55,68,0.15)" }}
              style={({ pressed }) =>
                StyleSheet.flatten([
                  styles.logoutBtn,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                  pressed && { backgroundColor: isDarkMode ? "#30232A" : "#FFF4F5" },
                ])
              }
              accessibilityRole="button"
              accessibilityLabel="Logout"
            >
              <View style={styles.logoutContent}>
                <Ionicons
                  name="log-out-outline"
                  size={18}
                  color={colors.accent}
                  style={{ marginRight: 10 }}
                />
                <Text style={[styles.logoutText, { color: colors.accent }]}>Logout</Text>
              </View>
            </Pressable>
          </AnimatedProfileBlock>
        </RefreshableScrollView>
      </LinearGradient>
    </SafeAreaView>
  );
}

function OptionRow({
  icon,
  label,
  onPress,
  colors,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress?: () => void;
  colors: ProfileColors;
}) {
  return (
    <TouchableOpacity style={styles.optionRow} onPress={onPress}>
      <View style={styles.optionLeft}>
        <View style={[styles.optionIconWrap, { backgroundColor: isDarkSurface(colors) }]}>
          <Ionicons name={icon} size={18} color={colors.accent} />
        </View>
        <Text style={[styles.optionText, { color: colors.text }]}>{label}</Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.muted} />
    </TouchableOpacity>
  );
}

function isDarkSurface(colors: ProfileColors) {
  return colors.surface === "#20202B" ? "#3A252B" : "#FFF1F2";
}

function Divider({ colors }: { colors: ProfileColors }) {
  return <View style={[styles.divider, { backgroundColor: colors.border }]} />;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#101018" },
  topGlow: {
    position: "absolute",
    top: -110,
    right: -80,
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: "rgba(226, 55, 68, 0.18)",
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 140,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  headerTitle: {
    color: "#F6F8FD",
    fontSize: 28,
    fontWeight: "800",
  },
  headerIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#F9FAFE",
    borderWidth: 1,
    borderColor: "#E7EAF3",
    alignItems: "center",
    justifyContent: "center",
  },
  modeToggle: {
    minWidth: 76,
    height: 40,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 10,
  },
  toggleTrack: {
    width: 26,
    height: 15,
    borderRadius: 8,
    justifyContent: "center",
    paddingHorizontal: 2,
  },
  toggleThumb: {
    width: 11,
    height: 11,
    borderRadius: 6,
    backgroundColor: "#FFFFFF",
  },
  profileCard: {
    borderRadius: 20,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E6EAF3",
    padding: 14,
    shadowColor: "#111326",
    shadowOpacity: 0.12,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
    marginBottom: 14,
  },
  profileTopRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  avatarWrap: {
    marginRight: 12,
    position: "relative",
    width: 82,
    height: 82,
    justifyContent: "center",
    alignItems: "center",
  },
  avatarGlow: {
    position: "absolute",
    width: 98,
    height: 98,
    borderRadius: 24,
  },
  avatar: {
    width: 82,
    height: 82,
    borderRadius: 16,
    borderWidth: 3,
    borderColor: "#EFF2FB",
    shadowOpacity: 0.45,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  profileTextWrap: {
    flex: 1,
  },
  name: {
    color: "#1B1E2A",
    fontSize: 20,
    fontWeight: "800",
  },
  email: {
    marginTop: 4,
    color: "#7D869A",
    fontSize: 13,
    fontWeight: "600",
  },
  badgeRow: {
    marginTop: 9,
  },
  proBadge: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#E23744",
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 10,
  },
  proText: {
    color: "#fff",
    fontSize: 11,
    fontWeight: "700",
  },
  statsRow: {
    marginTop: 14,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  statCard: {
    width: "31.5%",
    borderRadius: 12,
    backgroundColor: "#F8FAFF",
    borderWidth: 1,
    borderColor: "#E8ECF6",
    paddingVertical: 10,
    alignItems: "center",
  },
  statNumber: {
    color: "#222634",
    fontSize: 18,
    fontWeight: "800",
  },
  statLabel: {
    marginTop: 3,
    color: "#7F8698",
    fontSize: 11,
    fontWeight: "700",
  },
  sectionHeading: {
    marginTop: 4,
    marginBottom: 8,
    color: "#D8E3F8",
    fontSize: 14,
    fontWeight: "800",
    letterSpacing: 0.3,
  },
  card: {
    backgroundColor: "#fff",
    borderRadius: 16,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: "#EAECF3",
    marginBottom: 12,
  },
  optionRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 12,
    paddingHorizontal: 12,
  },
  notificationSwitch: {
    width: 44,
    height: 26,
    borderRadius: 13,
    justifyContent: "center",
    padding: 3,
  },
  notificationSwitchThumb: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "#FFFFFF",
  },
  optionLeft: {
    flexDirection: "row",
    alignItems: "center",
  },
  optionIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: "#FFF1F2",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  optionText: {
    fontWeight: "700",
    color: "#232737",
    fontSize: 14,
  },
  divider: {
    height: 1,
    backgroundColor: "#EEF1F7",
    marginHorizontal: 12,
  },
  colorControlsRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 2,
    gap: 8,
  },
  colorSwatchScroller: {
    flex: 1,
  },
  colorSwatchScroll: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingRight: 2,
  },
  colorSwatch: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.7)",
  },
  colorSwatchActive: {
    borderColor: "#1F2433",
  },
  customPaletteButton: {
    height: 30,
    borderRadius: 15,
    borderWidth: 1,
    paddingHorizontal: 9,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
  },
  customPaletteButtonText: {
    fontSize: 12,
    fontWeight: "700",
  },
  customColorRow: {
    marginTop: 2,
    paddingHorizontal: 12,
    paddingBottom: 6,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  customColorInput: {
    flex: 1,
    height: 38,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 10,
    fontSize: 13,
    fontWeight: "700",
  },
  addColorBtn: {
    height: 38,
    borderRadius: 10,
    backgroundColor: "#A33622",
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  addColorBtnText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "800",
  },
  colorInputError: {
    marginTop: -2,
    marginBottom: 10,
    paddingHorizontal: 12,
    color: "#C62828",
    fontSize: 12,
    fontWeight: "600",
  },
  colorPickerPanel: {
    marginHorizontal: 12,
    marginBottom: 10,
    marginTop: 2,
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
  },
  saturationSquare: {
    height: 176,
    borderRadius: 5,
    overflow: "hidden",
  },
  squareCursor: {
    position: "absolute",
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: "#FFFFFF",
    backgroundColor: "transparent",
    shadowColor: "#000000",
    shadowOpacity: 0.8,
    shadowRadius: 2,
    elevation: 3,
  },
  pickerTrack: {
    height: 17,
    borderRadius: 9,
    overflow: "hidden",
    marginTop: 12,
    justifyContent: "center",
  },
  trackCursor: {
    position: "absolute",
    top: -2,
    width: 17,
    height: 21,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: "#FFFFFF",
    backgroundColor: "transparent",
    shadowColor: "#000000",
    shadowOpacity: 0.7,
    shadowRadius: 2,
    elevation: 3,
  },
  checkerboard: {
    ...StyleSheet.absoluteFill,
    flexDirection: "column",
  },
  checkerboardRow: {
    flex: 1,
    flexDirection: "row",
  },
  checkerCell: {
    flex: 1,
  },
  pickerFooter: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 10,
    gap: 8,
  },
  colorPreview: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.7)",
  },
  pickerHexText: {
    flex: 1,
    fontSize: 12,
    fontWeight: "700",
  },
  useColorButton: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 9,
    backgroundColor: "#A33622",
  },
  useColorText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "800",
  },
  logoutBtn: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#F0DADA",
    marginTop: 6,
    height: 52,
  },
  logoutContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  logoutText: {
    color: "#E23744",
    fontWeight: "800",
    fontSize: 16,
  },
});