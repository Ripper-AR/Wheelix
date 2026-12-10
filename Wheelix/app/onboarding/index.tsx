import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import {
    FlatList,
    Image,
    NativeScrollEvent,
    NativeSyntheticEvent,
    Pressable,
    StatusBar,
    StyleSheet,
    Text,
    useWindowDimensions,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { completeOnboarding } from '@/lib/onboarding';

const slides = [
    {
        key: 'slide-1',
        title: 'Verify your email',
        subtitle: 'Check your inbox mail',
        image: require('../../assets/onboarding/mail48.png'),
        button: 'Next',
    },
    {
        key: 'slide-2',
        title: 'Find Nearby Services',
        subtitle: 'Locate the best car service stations around you',
        image: require('../../assets/onboarding/location-100.png'),
        button: 'Next',
    },
    {
        key: 'slide-3',
        title: 'Easy Booking',
        subtitle: 'Schedule your car maintenance appointments',
        image: require('../../assets/onboarding/calendar-100.png'),
        button: 'Next',
    },
    {
        key: 'slide-4',
        title: 'Expert Assistance',
        subtitle: 'Get instant help from our AI Mechanic',
        image: require('../../assets/onboarding/bot-100.png'),
        button: 'Get Started',
    },
];

export default function Onboarding() {
    const [index, setIndex] = useState(0);
    const [isDarkMode, setIsDarkMode] = useState(true);
    const flatListRef = useRef<FlatList<(typeof slides)[number]>>(null);
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const { width } = useWindowDimensions();

    const onMomentumScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
        setIndex(Math.round(event.nativeEvent.contentOffset.x / width));
    };

    const handleNext = async () => {
        if (index < slides.length - 1) {
            flatListRef.current?.scrollToIndex({ index: index + 1, animated: true });
            setIndex(index + 1);
        } else {
            await completeOnboarding();
            router.replace('/home');
        }
    };

    return (
        <View style={StyleSheet.flatten([styles.container, { paddingTop: insets.top }])}>
            <LinearGradient
                colors={isDarkMode ? ['#13131B', '#191923', '#25252D'] : ['#FFFFFF', '#FAF6F3', '#F3F4F8']}
                locations={[0, 0.5, 1]}
                style={StyleSheet.absoluteFill}
            />
            <View pointerEvents="none" style={styles.bgBlob} />
            <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />

            <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Switch to ${isDarkMode ? 'light' : 'dark'} mode`}
                onPress={() => setIsDarkMode((current) => !current)}
                style={styles.modeToggle}
            >
                <Text style={[styles.modeToggleText, !isDarkMode && styles.modeToggleTextLight]}>
                    {isDarkMode ? 'Light mode' : 'Dark mode'}
                </Text>
            </Pressable>

            <FlatList
                ref={flatListRef}
                style={[styles.slides, { marginTop: 52, marginBottom: 120 + Math.max(insets.bottom, 20) }]}
                data={slides}
                keyExtractor={(item) => item.key}
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                renderItem={({ item }) => (
                    <View style={[styles.slide, { width }]}>
                        <View style={[styles.iconCircle, !isDarkMode && styles.iconCircleLight]}>
                            <Image source={item.image} style={styles.icon} resizeMode="contain" />
                        </View>
                        <Text style={[styles.title, !isDarkMode && styles.titleLight]}>{item.title}</Text>
                        <Text style={[styles.subtitle, !isDarkMode && styles.subtitleLight]}>{item.subtitle}</Text>
                    </View>
                )}
                onMomentumScrollEnd={onMomentumScrollEnd}
                getItemLayout={(_, itemIndex) => ({
                    length: width,
                    offset: width * itemIndex,
                    index: itemIndex,
                })}
            />

            <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 20) }]}>
                <View style={styles.pagination} accessibilityLabel={`Page ${index + 1} of ${slides.length}`}>
                    {slides.map((slide, slideIndex) => (
                        <View
                            key={slide.key}
                            style={[styles.dot, slideIndex === index ? styles.activeDot : styles.inactiveDot]}
                        />
                    ))}
                </View>
                {/* <Pressable
                    onPress={handleNext}
                    style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
                    accessibilityRole="button"
                >
                    <Text style={styles.buttonText}>{slides[index].button}</Text>
                </Pressable> */}
                {/* Bottom button */}
            <View className="px-5 pb-8" >

                <Pressable
                    onPress={handleNext}
                    className=" h-14 rounded-xl items-center justify-center mb-7 "
                >
                    <LinearGradient
                        colors={["#A33622", "#A33622", "#A33622"]}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.buttonGradient}
                    >
                        <Text style={styles.buttonText}>{slides[index].button}</Text>
                    </LinearGradient>
                </Pressable>
            </View>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#101018',
    },
    bgBlob: {
        position: 'absolute',
        top: -120,
        right: -40,
        width: 260,
        height: 260,
        borderRadius: 130,
        backgroundColor: 'rgba(226, 55, 68, 0.18)',
    },
    slides: {
        flex: 1,
    },
    slide: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 28,
    },
    iconCircle: {
        width: 112,
        height: 112,
        borderRadius: 56,
        backgroundColor: '#FAF6F3',
        borderWidth: 1,
        borderColor: '#EFE6E0',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 24,
        elevation: 6,
        shadowColor: '#512A21',
        shadowOpacity: 0.12,
        shadowRadius: 16,
        shadowOffset: { width: 0, height: 8 },
    },
    iconCircleLight: {
        backgroundColor: '#FAF6F3',
        borderColor: '#EFE6E0',
    },
    icon: {
        width: 60,
        height: 60,
    },
    title: {
        color: '#F7F8FC',
        fontSize: 26,
        fontWeight: '800',
        textAlign: 'center',
    },
    titleLight: {
        color: '#1E1A18',
    },
    subtitle: {
        maxWidth: 320,
        marginTop: 10,
        color: 'rgba(247,248,252,0.75)',
        fontSize: 15,
        lineHeight: 22,
        textAlign: 'center',
        letterSpacing: 0.1,
    },
    subtitleLight: {
        color: '#786A63',
    },
    pagination: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: 14,
    },
    dot: {
        width: 12,
        height: 12,
        borderRadius: 6,
        marginHorizontal: 6,
    },
    activeDot: {
        backgroundColor: '#A33622',
    },
    inactiveDot: {
        backgroundColor: '#786A63',
    },
    modeToggle: {
        position: 'absolute',
        top: 10,
        right: 20,
        zIndex: 3,
        paddingHorizontal: 14,
        paddingVertical: 9,
        borderWidth: 1,
        borderColor: 'rgba(255,248,242,0.35)',
        borderRadius: 20,
        backgroundColor: 'rgba(255,255,255,0.1)',
    },
    modeToggleText: {
        color: '#FFF8F2',
        fontSize: 13,
        fontWeight: '700',
    },
    modeToggleTextLight: {
        color: '#A33622',
    },
    footer: {
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 10,
        paddingHorizontal: 20,
        paddingTop: 4,
        zIndex: 2,
    },
    button: {
        height: 54,
        borderRadius: 16,
        backgroundColor: '#A33622',
        alignItems: 'center',
        justifyContent: 'center',
        elevation: 5,
        shadowColor: '#11121A',
        shadowOpacity: 0.25,
        shadowRadius: 10,
        shadowOffset: { width: 0, height: 4 },
    },
    buttonPressed: {
        opacity: 0.88,
    },
    buttonGradient: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        borderRadius: 12,
        width: "100%",
        height: 54,
    },
    buttonText: {
        fontSize: 18,
        fontWeight: "800",
        color: "#FFFFFF",
        letterSpacing: 0.5,
    },
});