// // Signup.tsx
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import * as Location from "expo-location";
import { Link, useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  Alert,
  Button,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView as RNScrollView,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from "react-native";
import MapView, { MapPressEvent, Marker } from "react-native-maps";
import DateTimePickerModal from "react-native-modal-datetime-picker";
import { LinearGradient } from "expo-linear-gradient";
import { supabase } from "@/lib/supabase";
import { getAuthRedirectUrl } from "@/lib/authRedirect";
import {
  createPendingShopApplication,
  createShopApplicationKey,
  type ShopApplication,
} from "@/lib/shopApplication";
type ServiceItem = {
  id: string;
  title: string;
  description: string;
  photo?: string | null;
  durationHours: number;
  durationMinutes: number;
};

type Service = {
  id: string;
  name: string;
  items: ServiceItem[];
};

type BreakItem = {
  id: string;
  title: string;
  description: string;
  fromHour: number; // 0-23
  fromMinute: number;
  toHour: number; // 0-23
  toMinute: number;
};

export default function Signup() {
  const [breakFromTime, setBreakFromTime] = useState<Date>(new Date());
  const [breakToTime, setBreakToTime] = useState<Date>(new Date(Date.now() + 60 * 60 * 1000)); // +1h default
  const [isFromPickerVisible, setFromPickerVisible] = useState(false);
  const [isToPickerVisible, setToPickerVisible] = useState(false);
  const showFromPicker = () => setFromPickerVisible(true);
  const hideFromPicker = () => setFromPickerVisible(false);
  const showToPicker = () => setToPickerVisible(true);
  const hideToPicker = () => setToPickerVisible(false);
  const handleConfirmFrom = (date: Date) => {
    setBreakFromTime(date);
    hideFromPicker();
  };
  const handleConfirmTo = (date: Date) => {
    setBreakToTime(date);
    hideToPicker();
  };
  const formatTime12h = (date: Date) => {
    let hours = date.getHours();
    const minutes = date.getMinutes();
    const period = hours >= 12 ? "PM" : "AM";
    hours = hours % 12 === 0 ? 12 : hours % 12;
    return `${hours}:${minutes.toString().padStart(2, "0")} ${period}`;
  };
  const router = useRouter();
  const [breakFromPeriod, setBreakFromPeriod] = useState<"AM" | "PM">("AM");
  const [breakToPeriod, setBreakToPeriod] = useState<"AM" | "PM">("AM");
  const [timePeriod, setTimePeriod] = useState<"AM" | "PM">("AM");
  const [image, setImage] = useState<string | null>(null); // avatar
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [shopName, setshopName] = useState("");
  const [locations, setLocations] = useState<string[]>([""]);
  const [activeLocationIndex, setActiveLocationIndex] = useState<number | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState<{ latitude: number; longitude: number } | null>(null);
  const [region, setRegion] = useState({
    latitude: 30.0444, // Cairo
    longitude: 31.2357,
    latitudeDelta: 0.05,
    longitudeDelta: 0.05,
  });
  const [errors, setErrors] = useState<{
    firstName?: string;
    lastName?: string;
    email?: string;
    phone?: string;
    password?: string;
    confirmPassword?: string;
    shopname?: string;
    shoplocations?: string;
  }>({});
  const [photos, setPhotos] = useState<string[]>([]);

  /* ================= SERVICES STEP ================= */
  const [services, setServices] = useState<Service[]>([]);
  const [serviceNameInput, setServiceNameInput] = useState("");

  // item modal state (adding a new item)
  const [itemModalVisible, setItemModalVisible] = useState(false);
  const [itemTitle, setItemTitle] = useState("");
  const [itemDescription, setItemDescription] = useState("");
  const [itemPhoto, setItemPhoto] = useState<string | null>(null);
  const [itemHours, setItemHours] = useState(0);
  const [itemMinutes, setItemMinutes] = useState(0);
  const [activeServiceIndexForItem, setActiveServiceIndexForItem] = useState<number | null>(null);

  // time picker modal (re-usable for new-item and edit-item)
  const [timePickerVisible, setTimePickerVisible] = useState(false);
  const [timePickerHours, setTimePickerHours] = useState<number>(0);
  const [timePickerMinutes, setTimePickerMinutes] = useState<number>(0);
  const [timeEditTarget, setTimeEditTarget] = useState<{ serviceIndex: number; itemId: string } | null>(null);

  /* ================= HOURS / BREAKS STEP ================= */
  const [breaks, setBreaks] = useState<BreakItem[]>([]);
  const [breakModalVisible, setBreakModalVisible] = useState(false);
  const [breakTitle, setBreakTitle] = useState("");
  const [breakDescription, setBreakDescription] = useState("");
  // keep numeric fields available if you want to also supply them
  const [breakFromHour, setBreakFromHour] = useState<number>(12);
  const [breakFromMinute, setBreakFromMinute] = useState<number>(0);
  const [breakToHour, setBreakToHour] = useState<number>(13);
  const [breakToMinute, setBreakToMinute] = useState<number>(0);

  /* ========== LOCATION PERMISSION ========== */
  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("Permission required", "Location permission is required");
      }
    })();
  }, []);

  /* ================= IMAGE PICKER (avatar) ================= */
  const pickAvatar = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.6,
      });

      if (!result.canceled) {
        setImage(result.assets[0].uri);
      }
    } catch (err) {
      console.warn("pickAvatar error", err);
    }
  };

  /* ================= IMAGE PICKER (photos for upload step) ================= */
  const addPhoto = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        allowsEditing: true,
        quality: 0.7,
      });

      if (!result.canceled) {
        setPhotos((p) => [...p, result.assets[0].uri]);
      }
    } catch (err) {
      console.warn("addPhoto error", err);
    }
  };

  /* ================= IMAGE PICKER (item photo) ================= */
  const pickItemPhoto = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        allowsEditing: true,
        quality: 0.7,
      });

      if (!result.canceled) {
        setItemPhoto(result.assets[0].uri);
      }
    } catch (err) {
      console.warn("pickItemPhoto error", err);
    }
  };

  /* ================= MAP HANDLERS ================= */
  const onMapPress = (e: MapPressEvent) => {
    setSelectedLocation(e.nativeEvent.coordinate);
  };

  const openMapForLocation = (index: number) => {
    setActiveLocationIndex(index);
    setSelectedLocation(null);
    setModalVisible(true);
  };

  const confirmLocation = async () => {
    if (activeLocationIndex === null) return;
    if (!selectedLocation) {
      Alert.alert("Select a location", "Tap on the map to place a marker first.");
      return;
    }

    try {
      const addresses = await Location.reverseGeocodeAsync(selectedLocation);
      const address = addresses && addresses.length ? addresses[0] : null;

      const parts = [address?.name, address?.street, address?.city, address?.region, address?.postalCode, address?.country].filter(Boolean);
      const locationText = parts.join(", ");

      const updated = [...locations];
      updated[activeLocationIndex] = locationText;
      setLocations(updated);

      setModalVisible(false);
    } catch (err) {
      console.warn("reverseGeocode error", err);
      Alert.alert("Error", "Could not fetch address for selected location.");
    }
  };

  /* ================= VALIDATION / SUBMIT ================= */
  const validateInfo = () => {
    let newErrors: typeof errors = {};
    if (!firstName.trim()) newErrors.firstName = "First name is required";
    if (!lastName.trim()) newErrors.lastName = "Last name is required";
    if (!email.trim()) newErrors.email = "Email is required";
    if (!phone.trim()) newErrors.phone = "Phone is required";
    if (!password.trim()) newErrors.password = "Password is required";
    if (password !== confirmPassword) newErrors.confirmPassword = "Passwords do not match";
    if (!shopName.trim()) newErrors.shopname = "Shop name is required";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validateLocation = () => {
    const hasLocation = locations.some((l) => l && l.trim());
    setErrors((prev) => ({
      ...prev,
      shoplocations: hasLocation ? undefined : "At least one location is required",
    }));
    return hasLocation;
  };

  const submitSignup = async () => {
    const isInfoValid = validateInfo();
    const isLocationValid = validateLocation();

    if (!isInfoValid || !isLocationValid) {
      Alert.alert("Validation", "Please fix the errors in the form.");
      return;
    }

    setSubmitting(true);
    try {
      const branches = await Promise.all(
        locations
          .map((address) => address.trim())
          .filter(Boolean)
          .map(async (address, index) => {
            try {
              const results = await Location.geocodeAsync(address);
              const coordinate = results[0];
              return {
                name: `Branch ${index + 1}`,
                address,
                latitude: coordinate?.latitude ?? null,
                longitude: coordinate?.longitude ?? null,
              };
            } catch {
              return { name: `Branch ${index + 1}`, address, latitude: null, longitude: null };
            }
          }),
      );
      const application: ShopApplication = {
        applicationKey: createShopApplicationKey(),
        businessName: shopName.trim(),
        phone: phone.trim(),
        branches,
      };
      const { data, error } = await supabase.auth.signUp({
        email: email.trim().toLowerCase(),
        password,
        options: {
          emailRedirectTo: getAuthRedirectUrl("ShopUI/loginShop"),
          data: {
            display_name: `${firstName.trim()} ${lastName.trim()}`.trim(),
            phone: phone.trim(),
            shop_application: application,
          },
        },
      });
      if (error) throw error;
      if (!data.user) throw new Error("Supabase did not create an account.");

      if (data.session) {
        await createPendingShopApplication(application);
        const { error: metadataError } = await supabase.auth.updateUser({
          data: { shop_application: null },
        });
        if (metadataError) throw metadataError;
        Alert.alert("Application submitted", "Your shop is pending review. You can sign in to the shop portal after approval.");
        router.replace("/home");
      } else {
        Alert.alert(
          "Confirm your email",
          "After confirming your email, sign in through Shop Login to securely finish submitting this saved application.",
        );
        router.replace("/ShopUI/loginShop");
      }
    } catch (error) {
      Alert.alert(
        "Shop signup failed",
        error instanceof Error ? error.message : "Please check your connection and try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  /* ================= STEPPER ================= */
  const steps = ["INFO", "LOCATION", "UPLOAD PHOTO", "SERVICES", "HOURS", "SUMMARY"];
  const [currentStep, setCurrentStep] = useState<number>(0);

  const nextStep = () => {
    if (currentStep === 0) {
      if (!validateInfo()) {
        Alert.alert("Validation", "Please fill required fields before proceeding.");
        return;
      }
    }

    if (currentStep === 1) {
      if (!validateLocation()) {
        Alert.alert("Validation", "Please add at least one location before proceeding.");
        return;
      }
    }

    if (currentStep === 4 && breaks.length > 0) {
      submitSignup();
      return;
    }

    setCurrentStep((s) => Math.min(s + 1, steps.length - 1));
  };

  const prevStep = () => {
    setCurrentStep((s) => Math.max(s - 1, 0));
  };

  const addLocationField = () => {
    setLocations((prev) => [...prev, ""]);
  };

  const removeLocationField = (index: number) => {
    setLocations((prev) => prev.filter((_, i) => i !== index));
  };

  const updateLocationText = (text: string, index: number) => {
    const updated = [...locations];
    updated[index] = text;
    setLocations(updated);
  };

  /* ================= SERVICES HANDLERS ================= */
  const addService = () => {
    const name = serviceNameInput.trim();
    if (!name) {
      Alert.alert("Validation", "Please enter a service name.");
      return;
    }
    const newService: Service = {
      id: Date.now().toString(),
      name,
      items: [],
    };
    setServices((s) => [...s, newService]);
    setServiceNameInput("");
  };

  const openAddItemModal = (serviceIndex: number) => {
    setActiveServiceIndexForItem(serviceIndex);
    setItemTitle("");
    setItemDescription("");
    setItemPhoto(null);
    setItemHours(0);
    setItemMinutes(0);
    setItemModalVisible(true);
  };

  const addItemToService = () => {
    if (activeServiceIndexForItem === null) return;
    if (!itemTitle.trim()) {
      Alert.alert("Validation", "Please enter item title.");
      return;
    }

    const newItem: ServiceItem = {
      id: Date.now().toString(),
      title: itemTitle.trim(),
      description: itemDescription.trim(),
      photo: itemPhoto ?? null,
      durationHours: itemHours,
      durationMinutes: Math.min(59, itemMinutes),
    };

    setServices((prev) => {
      const updated = [...prev];
      updated[activeServiceIndexForItem].items = [...updated[activeServiceIndexForItem].items, newItem];
      return updated;
    });

    setItemModalVisible(false);
  };

  const removeService = (index: number) => {
    setServices((prev) => prev.filter((_, i) => i !== index));
  };

  const removeItem = (serviceIndex: number, itemId: string) => {
    setServices((prev) => {
      const updated = [...prev];
      updated[serviceIndex].items = updated[serviceIndex].items.filter((it) => it.id !== itemId);
      return updated;
    });
  };

  /* ================= DURATION (TIME PICKER) HANDLERS ================= */
  const openTimePickerForNewItem = () => {
    setTimePickerHours(itemHours);
    setTimePickerMinutes(itemMinutes);
    setTimePickerVisible(true);
    setTimeEditTarget(null);
  };

  const openTimePickerForExistingItem = (serviceIndex: number, itemId: string) => {
    const svc = services[serviceIndex];
    if (!svc) return;
    const it = svc.items.find((x) => x.id === itemId);
    if (!it) return;
    setTimePickerHours(it.durationHours);
    setTimePickerMinutes(it.durationMinutes);
    setTimeEditTarget({ serviceIndex, itemId });
    setTimePickerVisible(true);
  };

  const confirmTimePicker = () => {
    if (timeEditTarget) {
      const { serviceIndex, itemId } = timeEditTarget;
      setServices((prev) => {
        const updated = [...prev];
        const it = updated[serviceIndex].items.find((x) => x.id === itemId);
        if (it) {
          it.durationHours = timePickerHours;
          it.durationMinutes = Math.min(59, timePickerMinutes);
        }
        return updated;
      });
    } else {
      setItemHours(timePickerHours);
      setItemMinutes(Math.min(59, timePickerMinutes));
    }
    setTimePickerVisible(false);
    setTimeEditTarget(null);
  };

  /* ================= BREAKS HANDLERS (HOURS STEP) ================= */
  const openAddBreakModal = () => {
    setBreakTitle("");
    setBreakDescription("");
    // reset to default times (you can adjust as needed)
    const now = new Date();
    setBreakFromTime(now);
    setBreakToTime(new Date(now.getTime() + 60 * 60 * 1000)); // +1h
    setBreakFromHour(12);
    setBreakFromMinute(0);
    setBreakToHour(13);
    setBreakToMinute(0);
    setBreakFromPeriod("AM");
    setBreakToPeriod("AM");
    setBreakModalVisible(true);
  };

  // compare two Date objects (used with DateTimePicker)
  const validateBreakTimesDates = (fromDate: Date, toDate: Date) => {
    return toDate.getTime() > fromDate.getTime();
  };

  const addBreak = () => {
    if (!breakTitle.trim()) {
      Alert.alert("Validation", "Please enter break title.");
      return;
    }

    // use the picked Date objects to validate
    if (!validateBreakTimesDates(breakFromTime, breakToTime)) {
      Alert.alert("Validation", "End time must be after start time.");
      return;
    }

    const fromHour = breakFromTime.getHours();
    const fromMinute = breakFromTime.getMinutes();
    const toHour = breakToTime.getHours();
    const toMinute = breakToTime.getMinutes();

    const newBreak: BreakItem = {
      id: Date.now().toString(),
      title: breakTitle.trim(),
      description: breakDescription.trim(),
      fromHour,
      fromMinute,
      toHour,
      toMinute,
    };

    setBreaks((prev) => [...prev, newBreak]);
    setBreakModalVisible(false);
  };

  const removeBreak = (id: string) => {
    setBreaks((prev) => prev.filter((b) => b.id !== id));
  };

  const formatTime = (h: number, m: number) => {
    const hh = h.toString().padStart(2, "0");
    const mm = m.toString().padStart(2, "0");
    return `${hh}:${mm}`;
  };

  /* ================= JSX ================= */
  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <LinearGradient colors={["#FFF8F3", "#FFFFFF"]} style={StyleSheet.absoluteFill} />
      <View style={styles.topGlow} />
      <View style={styles.pageShell}>
        <KeyboardAvoidingView style={styles.flex1} behavior={Platform.OS === "ios" ? "padding" : "height"}>
          {/* <TouchableWithoutFeedback onPress={Keyboard.dismiss}> */}
            <View style={styles.content}>
              <View style={styles.heroCard}>
                <Image source={require("../../assets/logos/FullWheel.png")} style={styles.logo} resizeMode="contain" />
                {/* LOGIN LINK */}
                <View style={styles.signupContainer}>
                  <Text style={styles.signupText}>Already have an account?</Text>
                  <Link href="./loginShop" asChild>
                    <Text style={styles.signupLink}> Login</Text>
                  </Link>
                </View>
                <Text style={styles.title}>Sign Up</Text>
                <Text style={styles.subtitle}>Create your Wheelix account</Text>
              </View>

              {/* STEP HEADER */}
              <View style={styles.stepperWrapper}>
                <RNScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.stepperScroll}>
                  {steps.map((label, i) => {
                    const active = i === currentStep;
                    const icon =
                      i === 0
                        ? "document-text-outline"
                        : i === 1
                          ? "location-outline"
                          : i === 2
                            ? "camera-outline"
                            : i === 3
                              ? "hammer-outline"
                              : i === 4
                                ? "time-outline"
                                : "list-outline";

                    return (
                      <Pressable key={label} style={styles.stepItem} onPress={() => setCurrentStep(i)}>
                        <View style={[styles.stepCircle, active ? styles.stepCircleActive : styles.stepCircleInactive]}>
                          <Ionicons name={icon as any} size={18} color={active ? "#FFFFFF" : "#B7A69D"} />
                        </View>
                        <Text style={[styles.stepLabel, active ? styles.stepLabelActive : styles.stepLabelInactive]}>{label}</Text>
                      </Pressable>
                    );
                  })}
                </RNScrollView>
              </View>

              {/* ---------- STEP CONTENT ---------- */}

              {/* ---------- INFO STEP (0) ---------- */}
              {currentStep === 0 && (
                <ScrollView
                  showsVerticalScrollIndicator={false}
                  style={styles.stepScroll}
                  contentContainerStyle={styles.stepScrollContent}
                  keyboardShouldPersistTaps="handled"
                >
                  {/* Avatar */}
                  <Pressable style={styles.avatarContainer} onPress={pickAvatar}>
                    {image ? <Image source={{ uri: image }} style={styles.avatarImg} /> : <>
                      <Ionicons name="camera-outline" size={28} color="#A33622" />
                      <Text style={styles.avatarText}>Upload photo</Text>
                    </>}
                  </Pressable>
                  {/* FIRST / LAST */}
                  <View style={styles.row}>
                    <View style={[styles.inputContainer, styles.halfInput]}>
                      <TextInput placeholder="First name" placeholderTextColor="#9B8D85" value={firstName} onChangeText={setFirstName} style={styles.input} />
                    </View>

                    <View style={[styles.inputContainer, styles.halfInput]}>
                      <TextInput placeholder="Last name"  placeholderTextColor="#9B8D85" value={lastName} onChangeText={setLastName} style={styles.input} />
                    </View>
                  </View>
                  <View style={styles.Errorrow}>
                    {errors.firstName && <Text style={styles.errorText}>{errors.firstName}</Text>}
                    {errors.lastName && <Text style={styles.errorText}>{errors.lastName}</Text>}
                  </View>

                  {/* SHOP NAME */}
                  <View style={styles.inputContainer}>
                    <Ionicons name="storefront-outline" size={19} color="#A33622" />
                    <TextInput placeholder="Shop Name" placeholderTextColor="#9B8D85" value={shopName} onChangeText={setshopName} style={styles.input} />
                  </View>
                  {errors.shopname && <Text style={styles.errorText}>{errors.shopname}</Text>}

                  {/* Email */}
                  <View style={styles.inputContainer}>
                    <Ionicons name="mail-outline" size={19} color="#A33622" style={styles.leftIcon} />
                    <TextInput placeholder="Email address" placeholderTextColor="#9B8D85" keyboardType="email-address" autoCapitalize="none" value={email} onChangeText={setEmail} style={styles.input} />
                  </View>
                  {errors.email && <Text style={styles.errorText}>{errors.email}</Text>}

                  {/* Phone */}
                  <View style={styles.inputContainer}>
                    <Ionicons name="call-outline" size={19} color="#A33622" style={styles.leftIcon} />
                    <TextInput placeholder="Phone number" placeholderTextColor="#9B8D85" keyboardType="phone-pad" value={phone} onChangeText={setPhone} style={styles.input} />
                  </View>
                  {errors.phone && <Text style={styles.errorText}>{errors.phone}</Text>}

                  {/* Password */}
                  <View style={styles.inputContainer}>
                    <Ionicons name="lock-closed-outline" size={19} color="#A33622" style={styles.leftIcon} />
                    <TextInput placeholder="Password" placeholderTextColor="#9B8D85" secureTextEntry={!showPassword} value={password} onChangeText={setPassword} style={styles.input} />
                    <Pressable style={styles.eyeIcon} onPress={() => setShowPassword(prev => !prev)}>
                      <Ionicons name={showPassword ? "eye" : "eye-off"} size={22} color="#A33622" />
                    </Pressable>
                  </View>
                  {errors.password && <Text style={styles.errorText}>{errors.password}</Text>}

                  {/* Confirm Password */}
                  <View style={styles.inputContainer}>
                    <Ionicons name="lock-closed-outline" size={19} color="#A33622" style={styles.leftIcon} />
                    <TextInput placeholder="Confirm Password" placeholderTextColor="#9B8D85" secureTextEntry={!showConfirmPassword} value={confirmPassword} onChangeText={setConfirmPassword} style={styles.input} />
                    <Pressable style={styles.eyeIcon} onPress={() => setShowConfirmPassword(prev => !prev)}>
                      <Ionicons name={showConfirmPassword ? "eye" : "eye-off"} size={22} color="#A33622" />
                    </Pressable>
                  </View>
                  {errors.confirmPassword && <Text style={styles.errorText}>{errors.confirmPassword}</Text>}

                  {/* bottom Next button for info step */}
                  <TouchableOpacity style={styles.nextButton} onPress={nextStep}>
                    <Text style={styles.nextButtonText}>NEXT STEP</Text>
                  </TouchableOpacity>
                </ScrollView>
              )}

              {/* ---------- LOCATION STEP (1) ---------- */}
              {currentStep === 1 && (
                <ScrollView
                  showsVerticalScrollIndicator={false}
                  style={styles.stepScroll}
                  contentContainerStyle={styles.stepScrollContent}
                  keyboardShouldPersistTaps="handled"
                >
                  <Text style={styles.sectionTitle}>Shop Locations</Text>

                  {locations.map((location, idx) => (
                    <View key={idx} style={{ marginBottom: 8 }}>
                      <View style={styles.inputContainer}>
                        <Ionicons name="location-outline" size={19} color="#A33622" />
                        <TextInput
                          placeholderTextColor="#9B8D85"
                          placeholder={`Shop Location ${idx + 1}`}
                          value={location}
                          onChangeText={(t) => updateLocationText(t, idx)}
                          style={styles.input}
                        />
                        <Pressable onPress={() => openMapForLocation(idx)} style={{ marginRight: 8 }}>
                          <Ionicons name="navigate" size={22} color="#A33622" />
                        </Pressable>
                        {locations.length > 1 && (
                          <Pressable onPress={() => removeLocationField(idx)} style={{ marginLeft: 4 }}>
                            <Ionicons name="trash-outline" size={20} color="#A33622" />
                          </Pressable>
                        )}
                      </View>
                    </View>
                  ))}

                  {errors.shoplocations && <Text style={styles.errorText}>{errors.shoplocations}</Text>}

                  <Pressable style={styles.addLocationBtn} onPress={addLocationField}>
                    <Ionicons name="add-circle-outline" size={20} color="#A33622" />
                    <Text style={styles.addLocationText}>Add another location</Text>
                  </Pressable>

                  <View style={{ height: 12 }} />
                  <View style={styles.stepButtonsRow}>
                    <TouchableOpacity style={styles.backButton} onPress={prevStep}>
                      <Text style={styles.backButtonText}>BACK</Text>
                    </TouchableOpacity>

                    <TouchableOpacity style={[styles.nextButton, { flex: 1, marginLeft: 12 }]} onPress={nextStep}>
                      <Text style={styles.nextButtonText}>NEXT STEP</Text>
                    </TouchableOpacity>
                  </View>
                </ScrollView>
              )}

              {/* ---------- UPLOAD PHOTO STEP (2) ---------- */}
              {currentStep === 2 && (
                <ScrollView
                  showsVerticalScrollIndicator={false}
                  style={styles.stepScroll}
                  contentContainerStyle={styles.stepScrollContent}
                  keyboardShouldPersistTaps="handled"
                >
                  <Text style={styles.sectionTitle}>Photos</Text>

                  <View style={styles.photoGrid}>
                    {photos.map((uri, i) => (
                      <View key={i} style={styles.photoWrapper}>
                        <Image source={{ uri }} style={styles.photo} />
                        <Pressable style={styles.removePhotoBtn} onPress={() => setPhotos((p) => p.filter((_, idx) => idx !== i))}>
                          <Ionicons name="close" size={16} color="#fff" />
                        </Pressable>
                      </View>
                    ))}

                    <Pressable style={styles.addPhoto} onPress={addPhoto}>
                      <Ionicons name="add" size={28} color="#A33622" />
                      <Text style={styles.addPhotoText}>ADD PHOTO</Text>
                    </Pressable>
                  </View>

                  <View style={{ height: 12 }} />

                  <View style={styles.stepButtonsRow}>
                    <TouchableOpacity style={styles.backButton} onPress={prevStep}>
                      <Text style={styles.backButtonText}>BACK</Text>
                    </TouchableOpacity>

                    <TouchableOpacity style={[styles.nextButton, { flex: 1, marginLeft: 12 }]} onPress={() => setCurrentStep(3)}>
                      <Text style={styles.nextButtonText}>NEXT STEP</Text>
                    </TouchableOpacity>
                  </View>
                </ScrollView>
              )}

              {/* ---------- SERVICES STEP (3) ---------- */}
              {currentStep === 3 && (
                <ScrollView
                  showsVerticalScrollIndicator={false}
                  style={styles.stepScroll}
                  contentContainerStyle={styles.stepScrollContent}
                  keyboardShouldPersistTaps="handled"
                >
                  <Text style={styles.sectionTitle}>Services</Text>

                  {/* Add Service row */}
                  <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 12 }}>
                    <View style={[styles.inputContainer, { flex: 1 }]}>
                      <TextInput placeholder="Service name" placeholderTextColor="#9B8D85" value={serviceNameInput} onChangeText={setServiceNameInput} style={styles.input} />
                    </View>
                    <Pressable onPress={addService} style={styles.addServiceBtn}>
                      <Ionicons name="add" size={20} color="#fff" />
                    </Pressable>
                  </View>

                  {/* Services list */}
                  {services.length === 0 && <Text style={{ color: "#7F716B", marginBottom: 12 }}>No services added yet.</Text>}

                  {services.map((svc, sIdx) => (
                    <View key={svc.id} style={styles.serviceCard}>
                      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                        <Text style={styles.serviceName}>{svc.name}</Text>
                        <View style={{ flexDirection: "row", alignItems: "center" }}>
                          <Pressable onPress={() => openAddItemModal(sIdx)} style={styles.serviceAddItemBtn}>
                            <Ionicons name="add" size={18} color="#fff" />
                          </Pressable>
                          <Pressable onPress={() => removeService(sIdx)} style={{ marginLeft: 8 }}>
                            <Ionicons name="trash-outline" size={20} color="#A33622" />
                          </Pressable>
                        </View>
                      </View>

                      {/* items under service */}
                      <View style={{ marginTop: 8 }}>
                        {svc.items.length === 0 && <Text style={{ color: "#7F716B" }}>No items for this service yet.</Text>}

                        {svc.items.map((it) => (
                          <View key={it.id} style={styles.itemCard}>
                            <View style={{ flexDirection: "row", alignItems: "center" }}>
                              {it.photo ? (
                                <Image source={{ uri: it.photo }} style={styles.itemPhoto} />
                              ) : (
                                <View style={styles.itemPhotoPlaceholder}>
                                  <Ionicons name="image" size={18} color="#C9B8AF" />
                                </View>
                              )}
                              <View style={{ flex: 1, marginLeft: 10 }}>
                                <Text style={{ fontWeight: "700" }}>{it.title}</Text>
                                <Text style={{ color: "#7F716B", marginTop: 6 }}>{it.description}</Text>

                                {/* show chosen duration & edit button */}
                                <View style={{ flexDirection: "row", alignItems: "center", marginTop: 8 }}>
                                  <Text style={{ color: "#5D504A" }}>Duration: {it.durationHours} hr {it.durationMinutes} min</Text>
                                  <Pressable onPress={() => openTimePickerForExistingItem(sIdx, it.id)} style={{ marginLeft: 12 }}>
                                    <Text style={{ color: "#A33622", fontWeight: "700" }}>Edit</Text>
                                  </Pressable>
                                </View>
                              </View>
                              <Pressable onPress={() => removeItem(sIdx, it.id)} style={{ marginLeft: 8 }}>
                                <Ionicons name="trash-outline" size={18} color="#A33622" />
                              </Pressable>
                            </View>
                          </View>
                        ))}
                      </View>
                    </View>
                  ))}

                  {/* navigation buttons */}
                  <View style={{ height: 12 }} />
                  <View style={styles.stepButtonsRow}>
                    <TouchableOpacity style={styles.backButton} onPress={prevStep}>
                      <Text style={styles.backButtonText}>BACK</Text>
                    </TouchableOpacity>

                    <TouchableOpacity style={[styles.nextButton, { flex: 1, marginLeft: 12 }]} onPress={() => setCurrentStep(4)}>
                      <Text style={styles.nextButtonText}>NEXT STEP</Text>
                    </TouchableOpacity>
                  </View>
                </ScrollView>
              )}

              {/* ---------- HOURS (BREAKS) STEP (4) ---------- */}
              {currentStep === 4 && (
                <ScrollView
                  showsVerticalScrollIndicator={false}
                  style={styles.stepScroll}
                  contentContainerStyle={styles.stepScrollContent}
                  keyboardShouldPersistTaps="handled"
                >
                  <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 12, justifyContent: "space-between" }}>
                    <Text style={styles.sectionTitle}>Breaks (Hours)</Text>
                    <Pressable onPress={openAddBreakModal} style={[styles.addServiceBtn, { paddingHorizontal: 14 }]}>
                      <Ionicons name="add" size={20} color="#fff" />
                    </Pressable>
                  </View>

                  {breaks.length === 0 && <Text style={{ color: "#7F716B", marginBottom: 12 }}>No break periods added yet.</Text>}

                  {breaks.map((b) => (
                    <View key={b.id} style={styles.serviceCard}>
                      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                        <View>
                          <Text style={{ fontWeight: "800", fontSize: 16, }}>{b.title}</Text>
                          <Text style={{ color: "#7F716B", marginTop: 6 }}>{b.description}</Text>
                          <Text>Time: {formatTime12h(new Date(0, 0, 0, b.fromHour, b.fromMinute))} - {formatTime12h(new Date(0, 0, 0, b.toHour, b.toMinute))}</Text>
                        </View>
                        <Pressable onPress={() => removeBreak(b.id)}>
                          <Ionicons name="trash-outline" size={20} color="#A33622" />
                        </Pressable>
                      </View>
                    </View>
                  ))}

                  {/* navigation buttons: if at least one break, show SIGN UP on right */}
                  <View style={{ height: 12 }} />
                  <View style={styles.stepButtonsRow}>
                    <TouchableOpacity style={styles.backButton} onPress={prevStep}>
                      <Text style={styles.backButtonText}>BACK</Text>
                    </TouchableOpacity>

                    {/* <TouchableOpacity
                      style={[styles.nextButton, { flex: 1, marginLeft: 12 }]}
                      onPress={nextStep}
                    >
                      <Text style={styles.nextButtonText}>{breaks.length > 0 ? "SIGN UP" : "NEXT STEP"}</Text>
                    </TouchableOpacity> */}
                    <TouchableOpacity style={[styles.nextButton, { flex: 1, marginLeft: 12 }]} onPress={() => setCurrentStep(5)}>
                      <Text style={styles.nextButtonText}>NEXT STEP</Text>
                    </TouchableOpacity>
                  </View>
                </ScrollView>
              )}



              {currentStep === 5 && (
                <ScrollView
                  showsVerticalScrollIndicator={false}
                  style={styles.stepScroll}
                  contentContainerStyle={styles.stepScrollContent}
                  keyboardShouldPersistTaps="handled"
                >

                  {/* BASIC INFO */}
                  <Text style={styles.sectionTitle}>Personal Info</Text>

                  <View style={styles.summaryCard}>
                    <Text style={styles.summaryText}>Name: {firstName} {lastName}</Text>
                    <Text style={styles.summaryText}>Email: {email}</Text>
                    <Text style={styles.summaryText}>Phone: {phone}</Text>
                    <Text style={styles.summaryText}>Shop Name: {shopName}</Text>
                  </View>

                  {/* LOCATIONS */}
                  <Text style={styles.sectionTitle}>Shop Locations</Text>
                  <View style={styles.summaryCard}>
                    {locations.filter(Boolean).map((loc, i) => (
                      <Text key={i} style={styles.summaryText}>- {loc}</Text>
                    ))}
                  </View>

                  {/* AVATAR */}
                  {image && (
                    <>
                      <Text style={styles.sectionTitle}>Profile Photo</Text>
                      <Image source={{ uri: image }} style={styles.summaryAvatar} />
                    </>
                  )}

                  {/* UPLOADED PHOTOS */}
                  <Text style={styles.sectionTitle}>Shop Photos</Text>
                  <View style={styles.summaryPhotoRow}>
                    {photos.map((uri, i) => (
                      <Image key={i} source={{ uri }} style={styles.summaryPhoto} />
                    ))}
                  </View>

                  {/* SERVICES */}
                  <Text style={styles.sectionTitle}>Services</Text>

                  {services.map((svc) => (
                    <View key={svc.id} style={styles.summaryCard}>
                      <Text style={styles.summaryServiceName}>{svc.name}</Text>

                      {svc.items.map((it) => (
                        <View key={it.id} style={styles.summaryItem}>
                          <Text style={styles.summaryText}>- {it.title}</Text>
                          {it.description ? (
                            <Text style={styles.summarySubText}>{it.description}</Text>
                          ) : null}
                          <Text style={styles.summarySubText}>
                            Duration: {it.durationHours} hr {it.durationMinutes} min
                          </Text>
                        </View>
                      ))}
                    </View>
                  ))}

                  {/* BREAKS */}
                  <Text style={styles.sectionTitle}>Breaks</Text>

                  {breaks.map((b) => (
                    <View key={b.id} style={styles.summaryCard}>
                      <Text style={styles.summaryServiceName}>{b.title}</Text>
                      {b.description ? (
                        <Text style={styles.summarySubText}>{b.description}</Text>
                      ) : null}
                      <Text style={styles.summaryText}>
                        Time: {formatTime12h(new Date(0, 0, 0, b.fromHour, b.fromMinute))} -{" "}
                        {formatTime12h(new Date(0, 0, 0, b.toHour, b.toMinute))}
                      </Text>
                    </View>
                  ))}

                  {/* BUTTONS */}
                  <View style={styles.stepButtonsRow}>
                    <TouchableOpacity style={styles.backButton} onPress={prevStep}>
                      <Text style={styles.backButtonText}>BACK</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[styles.nextButton, { flex: 1, marginLeft: 12 }]}
                      onPress={() => void submitSignup()}
                      disabled={submitting}
                    >
                      <Text style={styles.nextButtonText}>{submitting ? "SUBMITTING…" : "CONFIRM & SIGN UP"}</Text>
                    </TouchableOpacity>
                  </View>

                </ScrollView>
              )}

              {/* MAP MODAL (used in Location step) */}
              <Modal visible={modalVisible} animationType="slide">
                <View style={{ flex: 1 }}>
                  <MapView style={{ flex: 1 }} initialRegion={region} onPress={onMapPress}>
                    {selectedLocation && <Marker coordinate={selectedLocation} />}
                  </MapView>

                  <View style={{ padding: 12 }}>
                    <Button title="Select Location" onPress={confirmLocation} />
                    <View style={{ height: 8 }} />
                    <Button title="Cancel" color="red" onPress={() => setModalVisible(false)} />
                  </View>
                </View>
              </Modal>

              {/* ITEM MODAL (used in Services step) */}
              <Modal visible={itemModalVisible} animationType="slide" transparent>
                <View style={modalStyles.overlay}>
                  <View style={modalStyles.container}>
                    <Text style={{ fontSize: 16, fontWeight: "700", marginBottom: 8 }}>Add Item</Text>

                    <Pressable style={modalStyles.photoPicker} onPress={pickItemPhoto}>
                      {itemPhoto ? <Image source={{ uri: itemPhoto }} style={{ width: "100%", height: "100%", borderRadius: 10 }} /> : <Text style={{ color: "#A33622" }}>Upload item photo</Text>}
                    </Pressable>

                    <TextInput placeholder="Title" placeholderTextColor="#9B8D85" value={itemTitle} onChangeText={setItemTitle} style={modalStyles.input} />
                    <TextInput placeholder="Description" placeholderTextColor="#9B8D85" value={itemDescription} onChangeText={setItemDescription} style={[modalStyles.input, { height: 100 }]} multiline />

                    {/* Duration for new item (shows current pick and opens clock picker) */}
                    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: "2%", marginBottom: "2%", }}>
                      <Text style={{ color: "#3E322D" }}>Duration: {itemHours} hr {itemMinutes} min</Text>
                      <Pressable onPress={openTimePickerForNewItem} style={[modalStyles.btn, { backgroundColor: "#A33622", }]}>
                        <Text style={{ color: "#FFF8F2", }}>Set Duration</Text>
                      </Pressable>
                    </View>

                    <View style={{ flexDirection: "row", justifyContent: "flex-end", marginTop: "5%", }}>
                      <Pressable onPress={() => setItemModalVisible(false)} style={[modalStyles.btn, { backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#D8C6BD", marginRight: 8 }]}>
                        <Text>Cancel</Text>
                      </Pressable>
                      <Pressable onPress={addItemToService} style={[modalStyles.btn, { backgroundColor: "#A33622", }]}>
                        <Text style={{ color: "#FFF8F2" }}>Add Item</Text>
                      </Pressable>
                    </View>
                  </View>
                </View>
              </Modal>

              {/* TIME PICKER MODAL (hours / minutes) */}
              <Modal visible={timePickerVisible} animationType="slide" transparent>
                <View style={modalStyles.overlay}>
                  <View style={[modalStyles.container, { width: "92%", maxHeight: 420, }]}>
                    <Text style={{ fontSize: 16, fontWeight: "700", marginBottom: 8, }}>Pick duration</Text>

                    <View style={{ flexDirection: "row", justifyContent: "center", alignItems: "center", marginBottom: 12 }}>
                      {/* Hours column */}
                      <View style={{ alignItems: "center", marginHorizontal: 8 }}>
                        <Text style={{ marginBottom: 8 }}>Hours</Text>
                        <ScrollView style={{ height: 180 }} contentContainerStyle={{ alignItems: "center" }}>
                          {Array.from({ length: 13 }).map((_, h) => {
                            const val = h;
                            const isSelected = val === timePickerHours;
                            return (
                              <Pressable key={h} onPress={() => setTimePickerHours(val)} style={{ paddingVertical: 8, paddingHorizontal: 16, width: 80, alignItems: "center", borderRadius: 8, backgroundColor: isSelected ? "#A33622" : "transparent", marginBottom: 6 }}>
                                <Text style={{ color: isSelected ? "#FFF8F2" : "#1E1A18", fontWeight: isSelected ? "700" : "600" }}>{val}</Text>
                              </Pressable>
                            );
                          })}
                        </ScrollView>
                      </View>

                      {/* Minutes column */}
                      <View style={{ alignItems: "center", marginHorizontal: 8 }}>
                        <Text style={{ marginBottom: 8 }}>Minutes</Text>
                        <ScrollView style={{ height: 180 }} contentContainerStyle={{ alignItems: "center" }}>
                          {Array.from({ length: 60 }).map((_, m) => {
                            const val = m;
                            const isSelected = val === timePickerMinutes;
                            return (
                              <Pressable key={m} onPress={() => setTimePickerMinutes(val)} style={{ paddingVertical: 6, paddingHorizontal: 14, width: 80, alignItems: "center", borderRadius: 8, backgroundColor: isSelected ? "#A33622" : "transparent", marginBottom: 4 }}>
                                <Text style={{ color: isSelected ? "#FFF8F2" : "#1E1A18", fontWeight: isSelected ? "700" : "600" }}>{val}</Text>
                              </Pressable>
                            );
                          })}
                        </ScrollView>
                      </View>
                    </View>

                    <View style={{ flexDirection: "row", justifyContent: "flex-end" }}>
                      <Pressable onPress={() => { setTimePickerVisible(false); setTimeEditTarget(null); }} style={[modalStyles.btn, { backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#D8C6BD", marginRight: 8 }]}>
                        <Text>Cancel</Text>
                      </Pressable>
                      <Pressable onPress={confirmTimePicker} style={[modalStyles.btn, { backgroundColor: "#A33622" }]}>
                        <Text style={{ color: "#FFF8F2" }}>Confirm</Text>
                      </Pressable>
                    </View>
                  </View>
                </View>
              </Modal>

              {/* BREAK (HOURS) MODAL */}
              <Modal visible={breakModalVisible} animationType="slide" transparent>
                <View style={modalStyles.overlay}>
                  <View style={[modalStyles.container, { maxHeight: 500 }]}>
                    <Text style={{ fontSize: 16, fontWeight: "700", marginBottom: 8, }}>Add Break</Text>

                    <TextInput placeholder="Title" placeholderTextColor="#9B8D85" value={breakTitle} onChangeText={setBreakTitle} style={modalStyles.input} />
                    <TextInput placeholder="Description" placeholderTextColor="#9B8D85" value={breakDescription} onChangeText={setBreakDescription} style={[modalStyles.input, { height: 80, }]} multiline />

                    {/* From / To pickers */}
                    <View style={{ marginVertical: 12 }}>
                      <Text>From</Text>
                      <Pressable
                        onPress={showFromPicker}
                        style={{ padding: 12, backgroundColor: "#FAF6F3", borderRadius: 10, marginTop: 4, borderWidth: 1, borderColor: "#EFE6E0" }}
                      >
                        <Text>{formatTime12h(breakFromTime)}</Text>
                      </Pressable>

                      <DateTimePickerModal
                        isVisible={isFromPickerVisible}
                        mode="time"
                        date={breakFromTime}
                        onConfirm={handleConfirmFrom}
                        onCancel={hideFromPicker}
                        is24Hour={false}
                        accentColor="#A33622" // Android
                        textColor="#A33622"   // iOS
                      />
                    </View>

                    {/* TO TIME */}
                    <View style={{ marginVertical: 12 }}>
                      <Text>To</Text>
                      <Pressable
                        onPress={showToPicker}
                        style={{ padding: 12, backgroundColor: "#FAF6F3", borderRadius: 10, marginTop: 4, borderWidth: 1, borderColor: "#EFE6E0" }}
                      >
                        <Text>{formatTime12h(breakToTime)}</Text>
                      </Pressable>
                      <DateTimePickerModal
                        isVisible={isToPickerVisible}
                        mode="time"
                        date={breakToTime}
                        onConfirm={handleConfirmTo}
                        onCancel={hideToPicker}
                        is24Hour={false} // shows AM/PM
                      />

                    </View>

                    <View style={{ flexDirection: "row", justifyContent: "flex-end", marginTop: 12 }}>
                      <Pressable onPress={() => setBreakModalVisible(false)} style={[modalStyles.btn, { backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#D8C6BD", marginRight: 8 }]}>
                        <Text>Cancel</Text>
                      </Pressable>
                      <Pressable onPress={addBreak} style={[modalStyles.btn, { backgroundColor: "#A33622" }]}>
                        <Text style={{ color: "#FFF8F2" }}>Add</Text>
                      </Pressable>
                    </View>
                  </View>
                </View>
              </Modal>

            </View>
          {/* </TouchableWithoutFeedback> */}
        </KeyboardAvoidingView>
      </View>
    </SafeAreaView >
  );
}







/* ================= STYLES ================= */
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#FFF8F3" },
  pageShell: {
    flex: 1,
    paddingTop: Platform.OS === "android" ? (StatusBar.currentHeight || 20) + 4 : 0,
  },
  flex1: { flex: 1 },
  topGlow: {
    position: "absolute",
    top: -150,
    left: -70,
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: "rgba(163,54,34,0.12)",
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 8,
  },
  heroCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "#F0E8E3",
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 16,
    shadowColor: "#512A21",
    shadowOpacity: 0.12,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
    marginBottom: 12,
  },
  logo: { width: 224, height: 84, alignSelf: "center", marginBottom: 6 },
  title: { fontSize: 28, fontWeight: "800", textAlign: "center", color: "#221B18", marginTop: 2 },
  subtitle: { fontSize: 14, color: "#7F716B", textAlign: "center", marginTop: 6 },
  signupContainer: { flexDirection: "row", justifyContent: "center", alignItems: "center", marginBottom: 4 },
  signupText: { fontSize: 13, color: "#786A63" },
  signupLink: { fontSize: 13, color: "#A33622", fontWeight: "700" },

  /* Stepper */
  stepperWrapper: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#F0E8E3",
    paddingVertical: 12,
    marginBottom: 12,
    shadowColor: "#512A21",
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
  },
  stepperScroll: {
    alignItems: "center",
    paddingHorizontal: 8,
  },
  stepItem: {
    width: 92,
    alignItems: "center",
    marginHorizontal: 4,
  },
  stepCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: "center",
    justifyContent: "center",
  },
  stepCircleActive: {
    backgroundColor: "#A33622",
    shadowColor: "#A33622",
    shadowOpacity: 0.25,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  stepCircleInactive: {
    backgroundColor: "#F7F0EB",
    borderWidth: 1,
    borderColor: "#EFE6E0",
  },
  stepLabel: {
    marginTop: 6,
    fontSize: 10,
    textAlign: "center",
    lineHeight: 12,
    letterSpacing: 0.1,
  },
  stepLabelActive: {
    color: "#A33622",
    fontWeight: "800",
  },
  stepLabelInactive: {
    color: "#9B8D85",
    fontWeight: "700",
  },
  stepScroll: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "#F0E8E3",
    paddingHorizontal: 14,
    marginBottom: 8,
    shadowColor: "#512A21",
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 2,
  },
  stepScrollContent: { paddingTop: 8, paddingBottom: 20 },

  avatarContainer: {
    width: 112,
    height: 112,
    borderRadius: 20,
    backgroundColor: "#FAF6F3",
    borderWidth: 1,
    borderColor: "#EFE6E0",
    alignSelf: "center",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
    marginTop: 8,
  },
  avatarImg: { width: "100%", height: "100%", borderRadius: 20 },
  avatarText: { fontSize: 12, color: "#A33622", marginTop: 6, fontWeight: "700" },

  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FAF6F3",
    borderRadius: 14,
    paddingHorizontal: 12,
    height: 54,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#EFE6E0",
  },
  input: { flex: 1, marginLeft: 8, fontSize: 15, color: "#1E1A18" },
  row: { flexDirection: "row", gap: 8 },
  Errorrow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 4,
    marginBottom: 6,
    marginTop: -2,
  },
  halfInput: { flex: 1 },
  loginButton: {
    backgroundColor: "#A33622",
    height: 50,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
    marginVertical: 20,
  },
  loginButtonText: { color: "#fff", fontSize: 16, fontWeight: "600" },
  errorText: { color: "#C62828", fontSize: 12, marginBottom: 7, marginTop: -2, marginLeft: 4, fontWeight: "600" },
  leftIcon: { marginRight: 6 },
  eyeIcon: { position: "absolute", right: 14, top: 0, bottom: 0, justifyContent: "center" },

  addLocationBtn: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 6,
    marginBottom: 8,
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 12,
    backgroundColor: "#FAF1EB",
  },
  addLocationText: {
    marginLeft: 8,
    color: "#A33622",
    fontWeight: "700",
    fontSize: 13,
  },

  /* Upload photo styles */
  sectionTitle: { fontSize: 17, fontWeight: "800", marginTop: 8, marginBottom: 12, color: "#221B18" },
  photoGrid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between" },
  photoWrapper: { width: "48%", marginBottom: 12, position: "relative", borderRadius: 14, overflow: "hidden" },
  photo: { width: "100%", height: 118, borderRadius: 14, borderWidth: 1, borderColor: "#EFE6E0" },
  removePhotoBtn: {
    position: "absolute",
    right: 8,
    top: 8,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "rgba(17,19,28,0.65)",
    alignItems: "center",
    justifyContent: "center",
  },
  addPhoto: {
    width: "48%",
    height: 118,
    borderRadius: 14,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: "#E5D6CD",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FAF1EB",
    marginBottom: 12,
  },
  addPhotoText: { fontSize: 11, color: "#A33622", marginTop: 6, fontWeight: "700" },

  stepButtonsRow: { flexDirection: "row", alignItems: "center", marginTop: 10, marginBottom: 12 },

  backButton: {
    backgroundColor: "#FAF6F3",
    borderWidth: 1,
    borderColor: "#D8C6BD",
    paddingVertical: 13,
    paddingHorizontal: 18,
    borderRadius: 12,
    minWidth: 104,
    alignItems: "center",
  },
  backButtonText: { color: "#8E3525", fontWeight: "800", fontSize: 13 },

  nextButton: {
    backgroundColor: "#A33622",
    height: 54,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 12,
    marginBottom: 18,
    shadowColor: "#A33622",
    shadowOpacity: 0.24,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 5 },
    elevation: 3,
  },
  nextButtonText: { color: "#FFF8F2", fontWeight: "800", letterSpacing: 0.3 },

  summaryCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#EFE6E0",
  },
  summaryText: {
    fontSize: 14,
    color: "#2D2521",
    marginBottom: 4,
    fontWeight: "600",
  },
  summarySubText: {
    fontSize: 12,
    color: "#7B6F69",
    marginLeft: 10,
    marginBottom: 2,
  },
  summaryServiceName: {
    fontSize: 15,
    fontWeight: "800",
    color: "#A33622",
    marginBottom: 6,
  },
  summaryItem: {
    marginTop: 6,
  },
  summaryAvatar: {
    width: 122,
    height: 122,
    borderRadius: 18,
    alignSelf: "center",
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#EFE6E0",
  },
  summaryPhotoRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginBottom: 12,
  },
  summaryPhoto: {
    width: 92,
    height: 92,
    borderRadius: 12,
    marginRight: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: "#EFE6E0",
  },

  /* Services styles */
  addServiceBtn: {
    backgroundColor: "#A33622",
    marginLeft: 8,
    padding: 12,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  serviceCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#EFE6E0",
  },
  serviceName: { fontWeight: "800", fontSize: 16, color: "#221B18" },
  serviceAddItemBtn: {
    backgroundColor: "#A33622",
    padding: 8,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  itemCard: {
    backgroundColor: "#FAF6F3",
    borderRadius: 12,
    padding: 10,
    marginTop: 8,
    borderWidth: 1,
    borderColor: "#EFE6E0",
  },
  itemPhoto: {
    width: 64,
    height: 64,
    borderRadius: 10,
    backgroundColor: "#F3ECE7",
  },
  itemPhotoPlaceholder: {
    width: 64,
    height: 64,
    borderRadius: 10,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#EFE6E0",
  },
  durationRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  durationInput: {
    width: 40,
    backgroundColor: "#FAF6F3",
    borderRadius: 8,
    textAlign: "center",
    marginHorizontal: 6,
    padding: 6,
    borderWidth: 1,
    borderColor: "#EFE6E0",
  },
});

/* Modal styles for Add Item modal */
const modalStyles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(38,25,20,0.35)",
    alignItems: "center",
    justifyContent: "center",
  },
  container: {
    width: "92%",
    maxHeight: "75%",
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: "#F0E8E3",
    shadowColor: "#512A21",
    shadowOpacity: 0.16,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  photoPicker: {
    width: "56%",
    height: 120,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#EFE6E0",
    backgroundColor: "#FAF6F3",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
    alignSelf: "center",
    overflow: "hidden",
  },
  input: {
    backgroundColor: "#FAF6F3",
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 46,
    borderWidth: 1,
    borderColor: "#EFE6E0",
    marginBottom: 8,
  },
  btn: {
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 12,
  },
});

