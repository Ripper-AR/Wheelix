import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import { Platform, Pressable, SafeAreaView, StatusBar, StyleSheet, Text, View } from "react-native";

export default function EmployeesScreen() {
    const router = useRouter();

    return (
        <SafeAreaView style={styles.safe}>
            <StatusBar barStyle="dark-content" />
            <View
                style={{
                    flex: 1,
                    paddingTop: Platform.OS === "android" ? (StatusBar.currentHeight || 20) + 4 : 0,
                }}
            >
                <View style={styles.container}>
                    <Pressable onPress={() => router.back()} style={styles.backButton}>
                        <Ionicons name="arrow-back-outline" size={20} color="#8E3525" />
                    </Pressable>

                    <View style={styles.iconWrap}>
                        <Ionicons name="people-outline" size={32} color="#8E3525" />
                    </View>
                    <Text style={styles.title}>Employees</Text>
                    <Text style={styles.subtitle}>This screen is ready for your employee management content.</Text>
                </View>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safe: {
        flex: 1,
        backgroundColor: "#FFF8F3",
    },
    container: {
        flex: 1,
        paddingHorizontal: 20,
        justifyContent: "center",
        alignItems: "center",
    },
    backButton: {
        position: "absolute",
        top: 14,
        left: 20,
        width: 40,
        height: 40,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: "#E9DCD5",
        backgroundColor: "#FFFFFF",
        alignItems: "center",
        justifyContent: "center",
    },
    iconWrap: {
        width: 72,
        height: 72,
        borderRadius: 22,
        backgroundColor: "#FAF1EB",
        alignItems: "center",
        justifyContent: "center",
    },
    title: {
        marginTop: 14,
        fontSize: 24,
        color: "#221B18",
        fontWeight: "800",
    },
    subtitle: {
        marginTop: 8,
        fontSize: 14,
        textAlign: "center",
        color: "#7A6C66",
        fontWeight: "600",
    },
});
