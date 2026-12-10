import { Ionicons } from "@expo/vector-icons";
import { Link } from "expo-router";
import React, { useState } from "react";
import {
    ActivityIndicator,
    Alert,
    Image,
    KeyboardAvoidingView,
    Platform,
    SafeAreaView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from "react-native";
import { supabase } from "@/lib/supabase";
import { getAuthRedirectUrl } from "@/lib/authRedirect";
import DismissKeyboard from "@/components/DismissKeyboard";

const ForgotPass = () => {
    const [email, setEmail] = useState("");
    const [emailError, setEmailError] = useState("");
    const [sending, setSending] = useState(false);
    const [sent, setSent] = useState(false);

    const handleForgotPass = async () => {
        const normalizedEmail = email.trim();
        setEmailError("");
        setSent(false);
        if (!/^\S+@\S+\.\S+$/.test(normalizedEmail)) {
            setEmailError("Enter a valid email address");
            return;
        }

        setSending(true);
        try {
            const redirectTo = getAuthRedirectUrl("reset-password");
            const { error } = await supabase.auth.resetPasswordForEmail(normalizedEmail, {
                redirectTo,
            });
            if (error) throw error;
            setSent(true);
        } catch (error) {
            Alert.alert(
                "Could not send reset email",
                error instanceof Error ? error.message : "Please try again.",
            );
        } finally {
            setSending(false);
        }
    };
    return (
        <SafeAreaView style={styles.container}>
            <KeyboardAvoidingView
                style={{ flex: 1 }}
                behavior={Platform.OS === "android" ? "padding" : "height"}
                keyboardVerticalOffset={Platform.OS === "android" ? 0 : 20}
            >
                <DismissKeyboard>
                    <View style={styles.content}>
                        {/* Logo */}
                        <Image
                            source={require("../assets/logos/FullWheel.png")} // change path if needed
                            resizeMode="contain"
                            style={styles.logo}
                        />

                        {/* Title */}
                        <Text style={styles.title}>Forgot Password</Text>


                        <Text style={styles.subtitle}>We&apos;ll email you a secure password reset link.</Text>
                        <View style={styles.inputContainer}>
                            <Ionicons name="person-outline" size={20}
                                color="#8B0000"
                                style={styles.leftIcon} />
                            <TextInput
                                placeholder="Email address"
                                placeholderTextColor="#999"
                                keyboardType="email-address"
                                autoCapitalize="none"
                                autoCorrect={false}
                                value={email}
                                onChangeText={(text) => {
                                    setEmail(text);
                                    if (text.trim() !== "") setEmailError("");
                                }}
                                style={styles.input}
                            />
                        </View>
                        {emailError !== "" && (
                            <Text style={styles.errorText}>{emailError}</Text>
                        )}
                        {sent && (
                            <Text style={styles.successText} accessibilityRole="text">
                                If an account exists for this address, a reset link has been sent.
                            </Text>
                        )}

                        <TouchableOpacity
                            style={styles.loginButton}
                            onPress={() => void handleForgotPass()}
                            disabled={sending}
                        >
                            {sending ? <ActivityIndicator color="#fff" /> : <Text style={styles.loginButtonText}>Send reset link</Text>}
                        </TouchableOpacity>

                        <View style={styles.logContainer}>
                            <Text style={styles.logText}>Return to </Text>
                            <Link href="/login" asChild>
                                <TouchableOpacity>
                                    <Text style={styles.logLink}> Login Page</Text>
                                </TouchableOpacity>
                            </Link>
                        </View>

                    </View>
                </DismissKeyboard>
            </KeyboardAvoidingView>
        </SafeAreaView >
    );
};

export default ForgotPass;

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#fff",
    },
    errorText: {
        color: "red",
        fontSize: 12,
        marginBottom: 15,
        marginTop: -5,
        marginLeft: 10,
    },
    successText: {
        color: "#287A46",
        fontSize: 13,
        marginBottom: 15,
        textAlign: "center",
    },
    subtitle: {
        color: "#6E625C",
        fontSize: 14,
        textAlign: "center",
        marginBottom: 18,
    },
    content: {
        flex: 1,
        paddingHorizontal: 24,
        justifyContent: "center",
        marginBottom: 55,
    },
    logo: {
        width: 300,
        height: 200,
        // alignSelf: "center",
        left: 9,
        marginBottom: -10
    },
    title: {
        fontSize: 24,
        fontWeight: "700",
        textAlign: "center",
        marginBottom: 80,
    },
    leftIcon: {
        marginRight: 8,
    },
    inputContainer: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "#F5F5F5",
        borderRadius: 12,
        marginBottom: 30,
        paddingHorizontal: 12,
        height: 50,
    },
    input: {
        height: 50,
        fontSize: 14,
        color: "#8B0000",
    },
    forgotText: {
        color: "#8B0000",
        textAlign: "center",
        marginBottom: 20,
        fontSize: 13,
    },
    loginButton: {
        backgroundColor: "#8B0000",
        height: 50,
        borderRadius: 14,
        justifyContent: "center",
        alignItems: "center",
        marginBottom: 20,
    },
    loginButtonText: {
        color: "#fff",
        fontSize: 16,
        fontWeight: "600",
    },
    logContainer: {
        flexDirection: "row",
        justifyContent: "center",
    },
    logText: {
        fontSize: 13,
        color: "#555",
    },
    logLink: {
        fontSize: 13,
        color: "#8B0000",
        fontWeight: "600",
    },
});