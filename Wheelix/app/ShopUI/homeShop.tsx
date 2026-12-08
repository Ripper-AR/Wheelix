import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { Href, useRouter } from "expo-router";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
    Animated,
    Easing,
    Platform,
    Pressable,
    SafeAreaView,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    View,
} from "react-native";
import RefreshableScrollView from "../../components/RefreshableScrollView";

type ShopLocation = "Nasr City" | "Maadi" | "Heliopolis";
type LocationFilter = "ALL" | ShopLocation;
type QueueStatus = "Checked In" | "In Service" | "Waiting" | "Done";

type LocationSummary = {
    bookingsToday: number;
    activeCars: number;
    revenueToday: number;
    rating: number;
    reviews: number;
    utilization: number;
    avgWait: number;
    monthlyRevenue: number;
    monthlyGoal: number;
};

type QueueItem = {
    id: string;
    location: ShopLocation;
    customer: string;
    vehicle: string;
    service: string;
    time: string;
    price: number;
    status: QueueStatus;
};

type DemandTemplate = {
    id: string;
    name: string;
    color: string;
    byLocation: Record<ShopLocation, number>;
};

type StatCard = {
    id: string;
    title: string;
    value: string;
    delta: string;
    icon: keyof typeof Ionicons.glyphMap;
    iconBg: string;
};

type SidebarLink = {
    id: string;
    label: string;
    icon: keyof typeof Ionicons.glyphMap;
    route?: Href;
};

const SHOP_LOCATIONS: ShopLocation[] = ["Nasr City", "Maadi", "Heliopolis"];

const LOCATION_SUMMARY: Record<ShopLocation, LocationSummary> = {
    "Nasr City": {
        bookingsToday: 11,
        activeCars: 3,
        revenueToday: 2240,
        rating: 4.9,
        reviews: 14,
        utilization: 86,
        avgWait: 11,
        monthlyRevenue: 14500,
        monthlyGoal: 20000,
    },
    Maadi: {
        bookingsToday: 8,
        activeCars: 2,
        revenueToday: 1540,
        rating: 4.7,
        reviews: 10,
        utilization: 74,
        avgWait: 15,
        monthlyRevenue: 11200,
        monthlyGoal: 17000,
    },
    Heliopolis: {
        bookingsToday: 7,
        activeCars: 2,
        revenueToday: 1080,
        rating: 4.8,
        reviews: 8,
        utilization: 68,
        avgWait: 17,
        monthlyRevenue: 9200,
        monthlyGoal: 15000,
    },
};

const QUEUE: QueueItem[] = [
    {
        id: "q1",
        location: "Nasr City",
        customer: "Omar Selim",
        vehicle: "Toyota Corolla",
        service: "Premium Wash + Wax",
        time: "09:40 AM",
        price: 320,
        status: "In Service",
    },
    {
        id: "q2",
        location: "Nasr City",
        customer: "Mariam Adel",
        vehicle: "Hyundai Tucson",
        service: "Exterior Deep Clean",
        time: "10:15 AM",
        price: 250,
        status: "Checked In",
    },
    {
        id: "q3",
        location: "Maadi",
        customer: "Ahmed Nabil",
        vehicle: "Nissan Sunny",
        service: "Quick Wash",
        time: "10:45 AM",
        price: 150,
        status: "Waiting",
    },
    {
        id: "q4",
        location: "Heliopolis",
        customer: "Nour Khaled",
        vehicle: "Kia Sportage",
        service: "Interior Detailing",
        time: "11:10 AM",
        price: 420,
        status: "In Service",
    },
    {
        id: "q5",
        location: "Maadi",
        customer: "Salma Tarek",
        vehicle: "Peugeot 3008",
        service: "Quick Wash + Vacuum",
        time: "11:30 AM",
        price: 190,
        status: "Checked In",
    },
];

const SERVICE_DEMAND: DemandTemplate[] = [
    {
        id: "d1",
        name: "Premium Wash",
        color: "#A33622",
        byLocation: {
            "Nasr City": 14,
            Maadi: 8,
            Heliopolis: 6,
        },
    },
    {
        id: "d2",
        name: "Quick Wash",
        color: "#C45838",
        byLocation: {
            "Nasr City": 10,
            Maadi: 12,
            Heliopolis: 8,
        },
    },
    {
        id: "d3",
        name: "Interior Detailing",
        color: "#DB7A57",
        byLocation: {
            "Nasr City": 7,
            Maadi: 4,
            Heliopolis: 6,
        },
    },
    {
        id: "d4",
        name: "Engine Cleaning",
        color: "#ECA487",
        byLocation: {
            "Nasr City": 4,
            Maadi: 3,
            Heliopolis: 2,
        },
    },
];

const QUICK_ACTIONS: { id: string; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
    { id: "qa1", label: "Add Slot", icon: "add-circle-outline" },
    { id: "qa2", label: "Assign Team", icon: "people-outline" },
    { id: "qa3", label: "Offers", icon: "pricetags-outline" },
];

const SIDEBAR_LINKS: SidebarLink[] = [
    { id: "home", label: "Home", icon: "home-outline", route: "/ShopUI/homeShop" },
    { id: "employees", label: "Employees", icon: "people-outline", route: "/ShopUI/employees" },
    { id: "orders", label: "Orders", icon: "receipt-outline", route: "/order" },
];

const formatMoney = (value: number) => `EGP ${value.toLocaleString("en-US")}`;

const getStatusTheme = (status: QueueStatus) => {
    switch (status) {
        case "In Service":
            return { bg: "#FBE9E4", text: "#8D2A1A" };
        case "Checked In":
            return { bg: "#F8EFEA", text: "#95412A" };
        case "Waiting":
            return { bg: "#FFF2E8", text: "#A85A22" };
        default:
            return { bg: "#ECEDEB", text: "#415348" };
    }
};

export default function HomeShopScreen() {
    const router = useRouter();
    const appear = useRef(new Animated.Value(0)).current;
    const [selectedLocation, setSelectedLocation] = useState<LocationFilter>("ALL");
    const [isSidebarVisible, setIsSidebarVisible] = useState(false);
    const sidebarTranslate = useRef(new Animated.Value(-290)).current;
    const sidebarOverlayOpacity = useRef(new Animated.Value(0)).current;

    const openSidebar = () => {
        if (isSidebarVisible) return;
        setIsSidebarVisible(true);
        Animated.parallel([
            Animated.timing(sidebarTranslate, {
                toValue: 0,
                duration: 260,
                easing: Easing.out(Easing.cubic),
                useNativeDriver: true,
            }),
            Animated.timing(sidebarOverlayOpacity, {
                toValue: 1,
                duration: 260,
                easing: Easing.out(Easing.cubic),
                useNativeDriver: true,
            }),
        ]).start();
    };

    const closeSidebar = () => {
        Animated.parallel([
            Animated.timing(sidebarTranslate, {
                toValue: -290,
                duration: 220,
                easing: Easing.in(Easing.cubic),
                useNativeDriver: true,
            }),
            Animated.timing(sidebarOverlayOpacity, {
                toValue: 0,
                duration: 220,
                easing: Easing.in(Easing.cubic),
                useNativeDriver: true,
            }),
        ]).start(({ finished }) => {
            if (finished) {
                setIsSidebarVisible(false);
            }
        });
    };

    const handleSidebarItemPress = (item: SidebarLink) => {
        closeSidebar();
        if (item.route && item.route !== "/ShopUI/homeShop") {
            router.push(item.route);
        }
    };

    const handleSidebarLogout = () => {
        closeSidebar();
        router.replace("/ShopUI/loginShop");
    };

    const dateLabel = useMemo(() => {
        const today = new Date();
        return today.toLocaleDateString("en-US", {
            weekday: "long",
            month: "long",
            day: "numeric",
        });
    }, []);

    const summary = useMemo(() => {
        if (selectedLocation !== "ALL") {
            return LOCATION_SUMMARY[selectedLocation];
        }

        let bookingsToday = 0;
        let activeCars = 0;
        let revenueToday = 0;
        let utilization = 0;
        let avgWait = 0;
        let monthlyRevenue = 0;
        let monthlyGoal = 0;
        let reviewCount = 0;
        let weightedRating = 0;

        SHOP_LOCATIONS.forEach((location) => {
            const data = LOCATION_SUMMARY[location];
            bookingsToday += data.bookingsToday;
            activeCars += data.activeCars;
            revenueToday += data.revenueToday;
            utilization += data.utilization;
            avgWait += data.avgWait;
            monthlyRevenue += data.monthlyRevenue;
            monthlyGoal += data.monthlyGoal;
            reviewCount += data.reviews;
            weightedRating += data.rating * data.reviews;
        });

        return {
            bookingsToday,
            activeCars,
            revenueToday,
            rating: reviewCount ? weightedRating / reviewCount : 0,
            reviews: reviewCount,
            utilization: Math.round(utilization / SHOP_LOCATIONS.length),
            avgWait: Math.round(avgWait / SHOP_LOCATIONS.length),
            monthlyRevenue,
            monthlyGoal,
        };
    }, [selectedLocation]);

    const statCards = useMemo<StatCard[]>(
        () => [
            {
                id: "bookings",
                title: "Bookings Today",
                value: `${summary.bookingsToday}`,
                delta: selectedLocation === "ALL" ? "Across all branches" : "Selected location",
                icon: "calendar-outline",
                iconBg: "#FAF1EB",
            },
            {
                id: "active",
                title: "Cars In Service",
                value: `${summary.activeCars}`,
                delta: "Live bay activity",
                icon: "car-sport-outline",
                iconBg: "#F8EFE9",
            },
            {
                id: "revenue",
                title: "Revenue Today",
                value: formatMoney(summary.revenueToday),
                delta: "Updated in real time",
                icon: "cash-outline",
                iconBg: "#FAF1EB",
            },
            {
                id: "rating",
                title: "Avg Rating",
                value: summary.rating.toFixed(1),
                delta: `${summary.reviews} reviews`,
                icon: "star-outline",
                iconBg: "#F8EFE9",
            },
        ],
        [selectedLocation, summary.activeCars, summary.bookingsToday, summary.rating, summary.revenueToday, summary.reviews]
    );

    const visibleQueue = useMemo(() => {
        if (selectedLocation === "ALL") return QUEUE;
        return QUEUE.filter((item) => item.location === selectedLocation);
    }, [selectedLocation]);

    const visibleDemand = useMemo(() => {
        return SERVICE_DEMAND.map((service) => {
            const jobs =
                selectedLocation === "ALL"
                    ? SHOP_LOCATIONS.reduce((sum, location) => sum + service.byLocation[location], 0)
                    : service.byLocation[selectedLocation];
            return {
                id: service.id,
                name: service.name,
                color: service.color,
                jobs,
            };
        });
    }, [selectedLocation]);

    const maxDemandJobs = useMemo(() => {
        const maxValue = Math.max(...visibleDemand.map((item) => item.jobs), 0);
        return maxValue > 0 ? maxValue : 1;
    }, [visibleDemand]);

    const goalPercent = useMemo(() => {
        const value = (summary.monthlyRevenue / summary.monthlyGoal) * 100;
        const clamped = Math.max(0, Math.min(100, value));
        return Math.round(clamped);
    }, [summary.monthlyGoal, summary.monthlyRevenue]);

    useEffect(() => {
        Animated.timing(appear, {
            toValue: 1,
            duration: 550,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
        }).start();
    }, [appear]);

    return (
        <SafeAreaView style={styles.safe}>
            <StatusBar barStyle="dark-content" />
            <View
                style={{
                    flex: 1,
                    paddingTop: Platform.OS === "android" ? (StatusBar.currentHeight || 20) + 4 : 0,
                }}
            >
                <LinearGradient colors={["#FFF8F3", "#FFFFFF"]} style={StyleSheet.absoluteFill} />
                <View style={styles.blobTop} />
                <View style={styles.blobBottom} />

                <RefreshableScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                    <Animated.View
                        style={{
                            opacity: appear,
                            transform: [
                                {
                                    translateY: appear.interpolate({
                                        inputRange: [0, 1],
                                        outputRange: [16, 0],
                                    }),
                                },
                            ],
                        }}
                    >
                        <View style={styles.headerRow}>
                            <View style={styles.headerLeft}>
                                <Pressable onPress={openSidebar} style={styles.userMenuTrigger}>
                                    <Ionicons name="person-circle-outline" size={24} color="#8E3525" />
                                </Pressable>
                                <Text style={styles.kicker}>Owner Dashboard</Text>
                                <Text style={styles.shopTitle}>Pak De Station</Text>
                                <Text style={styles.dateText}>{dateLabel}</Text>
                            </View>

                            <View style={styles.headerActions}>
                                <Pressable style={styles.iconButton}>
                                    <Ionicons name="notifications-outline" size={20} color="#8E3525" />
                                    <View style={styles.notificationDot} />
                                </Pressable>
                            </View>
                        </View>

                        <View style={styles.filterCard}>
                            <Text style={styles.filterTitle}>Location Filter</Text>
                            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScrollContent}>
                                <Pressable
                                    onPress={() => setSelectedLocation("ALL")}
                                    style={[styles.filterChip, selectedLocation === "ALL" && styles.filterChipActive]}
                                >
                                    <Text style={[styles.filterChipText, selectedLocation === "ALL" && styles.filterChipTextActive]}>All Locations</Text>
                                </Pressable>

                                {SHOP_LOCATIONS.map((location) => {
                                    const isActive = selectedLocation === location;
                                    return (
                                        <Pressable
                                            key={location}
                                            onPress={() => setSelectedLocation(location)}
                                            style={[styles.filterChip, isActive && styles.filterChipActive]}
                                        >
                                            <Text style={[styles.filterChipText, isActive && styles.filterChipTextActive]}>{location}</Text>
                                        </Pressable>
                                    );
                                })}
                            </ScrollView>
                        </View>

                        <LinearGradient colors={["#A33622", "#C85A3A"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.heroCard}>
                            <View style={styles.heroBadge}>
                                <Ionicons name="radio-button-on-outline" size={14} color="#FDEBDF" />
                                <Text style={styles.heroBadgeText}>{selectedLocation === "ALL" ? "All Locations" : selectedLocation}</Text>
                            </View>
                            <Text style={styles.heroTitle}>{summary.bookingsToday} Bookings Scheduled Today</Text>
                            <Text style={styles.heroSubtitle}>{summary.activeCars} active cars currently in service</Text>

                            <View style={styles.heroMetricsRow}>
                                <View style={styles.heroMetricBlock}>
                                    <Text style={styles.heroMetricLabel}>Utilization</Text>
                                    <Text style={styles.heroMetricValue}>{summary.utilization}%</Text>
                                </View>
                                <View style={styles.heroMetricDivider} />
                                <View style={styles.heroMetricBlock}>
                                    <Text style={styles.heroMetricLabel}>Avg Wait</Text>
                                    <Text style={styles.heroMetricValue}>{summary.avgWait} min</Text>
                                </View>
                            </View>
                        </LinearGradient>
                    </Animated.View>

                    <View style={styles.sectionHeaderRow}>
                        <Text style={styles.sectionTitle}>Quick Actions</Text>
                    </View>
                    <View style={styles.quickActionsRow}>
                        {QUICK_ACTIONS.map((action) => (
                            <Pressable key={action.id} style={styles.quickActionCard}>
                                <View style={styles.quickActionIconWrap}>
                                    <Ionicons name={action.icon} size={18} color="#8E3525" />
                                </View>
                                <Text style={styles.quickActionText}>{action.label}</Text>
                            </Pressable>
                        ))}
                    </View>

                    <View style={styles.sectionHeaderRow}>
                        <Text style={styles.sectionTitle}>Today Snapshot</Text>
                    </View>
                    <View style={styles.statsGrid}>
                        {statCards.map((card) => (
                            <View key={card.id} style={styles.statCard}>
                                <View style={[styles.statIconWrap, { backgroundColor: card.iconBg }]}>
                                    <Ionicons name={card.icon} size={18} color="#8E3525" />
                                </View>
                                <Text style={styles.statValue}>{card.value}</Text>
                                <Text style={styles.statTitle}>{card.title}</Text>
                                <Text style={styles.statDelta}>{card.delta}</Text>
                            </View>
                        ))}
                    </View>

                    <View style={styles.sectionHeaderRow}>
                        <Text style={styles.sectionTitle}>Current Queue</Text>
                        <Text style={styles.sectionHint}>Live</Text>
                    </View>
                    <View style={styles.queueList}>
                        {visibleQueue.length === 0 && (
                            <View style={styles.emptyCard}>
                                <Text style={styles.emptyText}>No jobs in queue for this location right now.</Text>
                            </View>
                        )}

                        {visibleQueue.map((job) => {
                            const tone = getStatusTheme(job.status);
                            return (
                                <View key={job.id} style={styles.queueCard}>
                                    <View style={styles.queueTopRow}>
                                        <View style={styles.timeBadge}>
                                            <Ionicons name="time-outline" size={13} color="#A33622" />
                                            <Text style={styles.timeBadgeText}>{job.time}</Text>
                                        </View>
                                        <View style={[styles.statusBadge, { backgroundColor: tone.bg }]}>
                                            <Text style={[styles.statusBadgeText, { color: tone.text }]}>{job.status}</Text>
                                        </View>
                                    </View>

                                    <Text style={styles.queueCustomer}>{job.customer}</Text>
                                    <Text style={styles.queueService}>{job.service}</Text>

                                    <View style={styles.queueMetaRow}>
                                        <View style={styles.queueMetaItem}>
                                            <Ionicons name="car-sport-outline" size={15} color="#8E3525" />
                                            <Text style={styles.queueMetaText}>{job.vehicle}</Text>
                                        </View>
                                        <View style={styles.queueMetaItem}>
                                            <Ionicons name="cash-outline" size={15} color="#8E3525" />
                                            <Text style={styles.queueMetaText}>{formatMoney(job.price)}</Text>
                                        </View>
                                    </View>

                                    {selectedLocation === "ALL" && <Text style={styles.queueLocationText}>{job.location}</Text>}
                                </View>
                            );
                        })}
                    </View>

                    <View style={styles.sectionHeaderRow}>
                        <Text style={styles.sectionTitle}>Service Demand</Text>
                    </View>
                    <View style={styles.demandCard}>
                        {visibleDemand.map((item) => (
                            <View key={item.id} style={styles.demandRow}>
                                <View style={styles.demandTopRow}>
                                    <Text style={styles.demandName}>{item.name}</Text>
                                    <Text style={styles.demandJobs}>{item.jobs} jobs</Text>
                                </View>
                                <View style={styles.demandTrack}>
                                    <View
                                        style={[
                                            styles.demandFill,
                                            {
                                                width: `${Math.round((item.jobs / maxDemandJobs) * 100)}%`,
                                                backgroundColor: item.color,
                                            },
                                        ]}
                                    />
                                </View>
                            </View>
                        ))}
                    </View>

                    <View style={styles.goalCard}>
                        <View style={styles.goalTopRow}>
                            <Text style={styles.goalTitle}>Monthly Revenue Goal</Text>
                            <Text style={styles.goalPercent}>{goalPercent}%</Text>
                        </View>
                        <View style={styles.goalTrack}>
                            <View style={[styles.goalFill, { width: `${goalPercent}%` }]} />
                        </View>
                        <Text style={styles.goalHint}>
                            {formatMoney(summary.monthlyRevenue)} / {formatMoney(summary.monthlyGoal)} collected this month
                        </Text>
                    </View>

                    <View style={{ height: 26 }} />
                </RefreshableScrollView>

                {isSidebarVisible && (
                    <View style={styles.sidebarOverlay}>
                        <Pressable style={StyleSheet.absoluteFill} onPress={closeSidebar}>
                            <Animated.View style={[styles.sidebarBackdrop, { opacity: sidebarOverlayOpacity }]} />
                        </Pressable>

                        <Animated.View style={[styles.sidebarPanel, { transform: [{ translateX: sidebarTranslate }] }]}>
                            <View style={styles.sidebarHeader}>
                                <View style={styles.sidebarAvatarWrap}>
                                    <Ionicons name="person-outline" size={24} color="#8E3525" />
                                </View>
                                <View style={styles.sidebarHeaderText}>
                                    <Text style={styles.sidebarUserName}>Pak De Station</Text>
                                    <Text style={styles.sidebarUserRole}>Owner Dashboard</Text>
                                </View>
                                <Pressable onPress={closeSidebar} style={styles.sidebarCloseButton}>
                                    <Ionicons name="close-outline" size={20} color="#6E5F59" />
                                </Pressable>
                            </View>

                            <View style={styles.sidebarLinks}>
                                {SIDEBAR_LINKS.map((item) => (
                                    <Pressable key={item.id} onPress={() => handleSidebarItemPress(item)} style={styles.sidebarLinkButton}>
                                        <View style={styles.sidebarLinkIconWrap}>
                                            <Ionicons name={item.icon} size={19} color="#8E3525" />
                                        </View>
                                        <Text style={styles.sidebarLinkText}>{item.label}</Text>
                                    </Pressable>
                                ))}
                            </View>

                            <Pressable onPress={handleSidebarLogout} style={styles.sidebarLogoutButton}>
                                <Ionicons name="log-out-outline" size={19} color="#A33622" />
                                <Text style={styles.sidebarLogoutText}>Logout</Text>
                            </Pressable>
                        </Animated.View>
                    </View>
                )}
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safe: {
        flex: 1,
        backgroundColor: "#FFF8F3",
    },
    blobTop: {
        position: "absolute",
        top: -160,
        left: -70,
        width: 290,
        height: 290,
        borderRadius: 145,
        backgroundColor: "rgba(163,54,34,0.11)",
    },
    blobBottom: {
        position: "absolute",
        bottom: -120,
        right: -90,
        width: 260,
        height: 260,
        borderRadius: 130,
        backgroundColor: "rgba(200,90,58,0.09)",
    },
    content: {
        paddingHorizontal: 18,
        paddingTop: 14,
        paddingBottom: 12,
    },
    headerRow: {
        flexDirection: "row",
        alignItems: "flex-start",
        marginBottom: 12,
    },
    headerLeft: {
        flex: 1,
    },
    userMenuTrigger: {
        width: 42,
        height: 42,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: "#E9DCD5",
        backgroundColor: "#FFFFFF",
        alignItems: "center",
        justifyContent: "center",
        marginBottom: 8,
    },
    headerActions: {
        flexDirection: "row",
    },
    iconButton: {
        width: 40,
        height: 40,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: "#E9DCD5",
        backgroundColor: "#FFFFFF",
        alignItems: "center",
        justifyContent: "center",
    },
    notificationDot: {
        position: "absolute",
        top: 10,
        right: 11,
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: "#DB4C2A",
    },
    kicker: {
        fontSize: 12,
        color: "#8A7971",
        fontWeight: "700",
        letterSpacing: 0.3,
        textTransform: "uppercase",
    },
    shopTitle: {
        marginTop: 4,
        fontSize: 31,
        lineHeight: 36,
        fontWeight: "800",
        color: "#221B18",
    },
    dateText: {
        marginTop: 4,
        fontSize: 13,
        color: "#7F716B",
        fontWeight: "600",
    },
    filterCard: {
        borderRadius: 16,
        borderWidth: 1,
        borderColor: "#F0E3DC",
        backgroundColor: "#FFFFFF",
        padding: 10,
        marginBottom: 12,
    },
    filterTitle: {
        fontSize: 12,
        color: "#8A7971",
        fontWeight: "700",
        marginBottom: 8,
        textTransform: "uppercase",
        letterSpacing: 0.4,
    },
    filterScrollContent: {
        paddingRight: 8,
    },
    filterChip: {
        borderRadius: 999,
        borderWidth: 1,
        borderColor: "#E9DCD5",
        backgroundColor: "#FFFFFF",
        paddingHorizontal: 12,
        paddingVertical: 8,
        marginRight: 8,
    },
    filterChipActive: {
        backgroundColor: "#A33622",
        borderColor: "#A33622",
    },
    filterChipText: {
        fontSize: 12,
        color: "#6F615B",
        fontWeight: "700",
    },
    filterChipTextActive: {
        color: "#FFF8F2",
    },
    heroCard: {
        borderRadius: 24,
        paddingHorizontal: 18,
        paddingTop: 16,
        paddingBottom: 18,
        shadowColor: "#7A2D1D",
        shadowOpacity: 0.25,
        shadowRadius: 16,
        shadowOffset: { width: 0, height: 10 },
        elevation: 7,
        marginBottom: 16,
    },
    heroBadge: {
        alignSelf: "flex-start",
        borderRadius: 14,
        backgroundColor: "rgba(255,255,255,0.2)",
        paddingHorizontal: 10,
        paddingVertical: 6,
        flexDirection: "row",
        alignItems: "center",
    },
    heroBadgeText: {
        marginLeft: 6,
        color: "#FFF4ED",
        fontSize: 12,
        fontWeight: "700",
    },
    heroTitle: {
        marginTop: 12,
        fontSize: 24,
        lineHeight: 29,
        fontWeight: "800",
        color: "#FFF8F2",
    },
    heroSubtitle: {
        marginTop: 6,
        fontSize: 13,
        color: "rgba(255,248,242,0.88)",
    },
    heroMetricsRow: {
        marginTop: 14,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: "rgba(255,255,255,0.26)",
        backgroundColor: "rgba(255,255,255,0.12)",
        flexDirection: "row",
        alignItems: "center",
        paddingVertical: 10,
        paddingHorizontal: 12,
    },
    heroMetricBlock: {
        flex: 1,
    },
    heroMetricDivider: {
        width: 1,
        height: 34,
        backgroundColor: "rgba(255,255,255,0.28)",
        marginHorizontal: 12,
    },
    heroMetricLabel: {
        fontSize: 11,
        color: "rgba(255,248,242,0.82)",
        fontWeight: "700",
        textTransform: "uppercase",
        letterSpacing: 0.4,
    },
    heroMetricValue: {
        marginTop: 4,
        fontSize: 19,
        color: "#FFF8F2",
        fontWeight: "800",
    },
    sectionHeaderRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: 10,
        marginTop: 2,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: "800",
        color: "#221B18",
    },
    sectionHint: {
        fontSize: 12,
        color: "#8E3525",
        fontWeight: "700",
        backgroundColor: "#FAE8E0",
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 10,
    },
    quickActionsRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        marginBottom: 16,
    },
    quickActionCard: {
        width: "31%",
        borderRadius: 15,
        borderWidth: 1,
        borderColor: "#EEDFD8",
        backgroundColor: "#FFFFFF",
        paddingVertical: 12,
        alignItems: "center",
    },
    quickActionIconWrap: {
        width: 34,
        height: 34,
        borderRadius: 10,
        backgroundColor: "#FAF1EB",
        alignItems: "center",
        justifyContent: "center",
    },
    quickActionText: {
        marginTop: 8,
        fontSize: 12,
        color: "#6E5F59",
        fontWeight: "700",
    },
    statsGrid: {
        flexDirection: "row",
        flexWrap: "wrap",
        justifyContent: "space-between",
        marginBottom: 14,
    },
    statCard: {
        width: "48.5%",
        borderRadius: 16,
        borderWidth: 1,
        borderColor: "#F0E3DC",
        backgroundColor: "#FFFFFF",
        padding: 12,
        shadowColor: "#4D2A22",
        shadowOpacity: 0.07,
        shadowRadius: 10,
        shadowOffset: { width: 0, height: 5 },
        elevation: 2,
        marginBottom: 10,
    },
    statIconWrap: {
        width: 34,
        height: 34,
        borderRadius: 10,
        alignItems: "center",
        justifyContent: "center",
    },
    statValue: {
        marginTop: 10,
        fontSize: 20,
        color: "#221B18",
        fontWeight: "800",
    },
    statTitle: {
        marginTop: 2,
        fontSize: 12,
        color: "#7A6C66",
        fontWeight: "700",
    },
    statDelta: {
        marginTop: 6,
        fontSize: 11,
        color: "#9A8680",
        fontWeight: "600",
    },
    queueList: {
        marginBottom: 14,
    },
    queueCard: {
        borderRadius: 16,
        borderWidth: 1,
        borderColor: "#F0E3DC",
        backgroundColor: "#FFFFFF",
        padding: 12,
        marginBottom: 10,
    },
    queueTopRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: 10,
    },
    timeBadge: {
        flexDirection: "row",
        alignItems: "center",
        borderRadius: 10,
        backgroundColor: "#FAF1EB",
        paddingHorizontal: 8,
        paddingVertical: 5,
    },
    timeBadgeText: {
        marginLeft: 5,
        fontSize: 12,
        color: "#8E3525",
        fontWeight: "700",
    },
    statusBadge: {
        borderRadius: 10,
        paddingHorizontal: 8,
        paddingVertical: 5,
    },
    statusBadgeText: {
        fontSize: 11,
        fontWeight: "800",
        letterSpacing: 0.2,
    },
    queueCustomer: {
        fontSize: 15,
        color: "#221B18",
        fontWeight: "800",
    },
    queueService: {
        marginTop: 4,
        fontSize: 13,
        color: "#6F615B",
        fontWeight: "600",
    },
    queueMetaRow: {
        marginTop: 10,
        flexDirection: "row",
        alignItems: "center",
    },
    queueMetaItem: {
        flexDirection: "row",
        alignItems: "center",
        marginRight: 14,
    },
    queueMetaText: {
        marginLeft: 5,
        fontSize: 12,
        color: "#805B4E",
        fontWeight: "700",
    },
    queueLocationText: {
        marginTop: 9,
        fontSize: 12,
        color: "#8B7B74",
        fontWeight: "700",
    },
    emptyCard: {
        borderRadius: 16,
        borderWidth: 1,
        borderColor: "#F0E3DC",
        backgroundColor: "#FFFFFF",
        paddingVertical: 20,
        paddingHorizontal: 14,
    },
    emptyText: {
        textAlign: "center",
        color: "#7E6E67",
        fontSize: 13,
        fontWeight: "600",
    },
    demandCard: {
        borderRadius: 18,
        borderWidth: 1,
        borderColor: "#F0E3DC",
        backgroundColor: "#FFFFFF",
        padding: 14,
        marginBottom: 14,
    },
    demandRow: {
        marginBottom: 12,
    },
    demandTopRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: 6,
    },
    demandName: {
        fontSize: 13,
        color: "#4F413C",
        fontWeight: "700",
    },
    demandJobs: {
        fontSize: 12,
        color: "#8F7B74",
        fontWeight: "700",
    },
    demandTrack: {
        height: 9,
        borderRadius: 999,
        backgroundColor: "#F6ECE6",
        overflow: "hidden",
    },
    demandFill: {
        height: "100%",
        borderRadius: 999,
    },
    goalCard: {
        borderRadius: 18,
        borderWidth: 1,
        borderColor: "#F0E3DC",
        backgroundColor: "#FFFFFF",
        padding: 14,
    },
    goalTopRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
    },
    goalTitle: {
        fontSize: 15,
        color: "#221B18",
        fontWeight: "800",
    },
    goalPercent: {
        fontSize: 14,
        color: "#8E3525",
        fontWeight: "800",
    },
    goalTrack: {
        marginTop: 10,
        height: 10,
        borderRadius: 999,
        backgroundColor: "#F7ECE6",
        overflow: "hidden",
    },
    goalFill: {
        height: "100%",
        backgroundColor: "#A33622",
        borderRadius: 999,
    },
    goalHint: {
        marginTop: 10,
        fontSize: 12,
        color: "#7E6E67",
        fontWeight: "600",
    },
    sidebarOverlay: {
        ...StyleSheet.absoluteFill,
        zIndex: 20,
    },
    sidebarBackdrop: {
        ...StyleSheet.absoluteFill,
        backgroundColor: "rgba(20,14,12,0.4)",
    },
    sidebarPanel: {
        width: 288,
        maxWidth: "82%",
        height: "100%",
        borderRightWidth: 1,
        borderRightColor: "#EEDFD8",
        backgroundColor: "#FFF8F3",
        paddingTop: Platform.OS === "android" ? (StatusBar.currentHeight || 20) + 12 : 12,
        paddingHorizontal: 14,
        paddingBottom: 18,
        shadowColor: "#41261F",
        shadowOpacity: 0.18,
        shadowRadius: 12,
        shadowOffset: { width: 5, height: 0 },
        elevation: 7,
    },
    sidebarHeader: {
        flexDirection: "row",
        alignItems: "center",
        borderWidth: 1,
        borderColor: "#EEDFD8",
        backgroundColor: "#FFFFFF",
        borderRadius: 14,
        padding: 10,
        marginBottom: 14,
    },
    sidebarAvatarWrap: {
        width: 42,
        height: 42,
        borderRadius: 13,
        backgroundColor: "#FAF1EB",
        alignItems: "center",
        justifyContent: "center",
    },
    sidebarHeaderText: {
        marginLeft: 10,
        flex: 1,
    },
    sidebarUserName: {
        fontSize: 15,
        color: "#221B18",
        fontWeight: "800",
    },
    sidebarUserRole: {
        marginTop: 2,
        fontSize: 12,
        color: "#87756E",
        fontWeight: "600",
    },
    sidebarCloseButton: {
        width: 32,
        height: 32,
        borderRadius: 10,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#F7ECE6",
    },
    sidebarLinks: {
        marginTop: 4,
    },
    sidebarLinkButton: {
        borderRadius: 13,
        borderWidth: 1,
        borderColor: "#EEDFD8",
        backgroundColor: "#FFFFFF",
        paddingVertical: 11,
        paddingHorizontal: 10,
        flexDirection: "row",
        alignItems: "center",
        marginBottom: 9,
    },
    sidebarLinkIconWrap: {
        width: 32,
        height: 32,
        borderRadius: 10,
        backgroundColor: "#FAF1EB",
        alignItems: "center",
        justifyContent: "center",
    },
    sidebarLinkText: {
        marginLeft: 10,
        fontSize: 14,
        color: "#4F413C",
        fontWeight: "700",
    },
    sidebarLogoutButton: {
        marginTop: "auto",
        borderRadius: 13,
        borderWidth: 1,
        borderColor: "#F3D8CC",
        backgroundColor: "#FFF0EA",
        paddingVertical: 11,
        paddingHorizontal: 10,
        flexDirection: "row",
        alignItems: "center",
    },
    sidebarLogoutText: {
        marginLeft: 10,
        fontSize: 14,
        color: "#A33622",
        fontWeight: "800",
    },
});
