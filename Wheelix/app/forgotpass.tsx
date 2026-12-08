import { Ionicons } from "@expo/vector-icons";
import { Link, useRouter } from "expo-router";
import React, { useState } from "react";
import {
    Image,
    Keyboard,
    KeyboardAvoidingView,
    Platform,
    SafeAreaView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    TouchableWithoutFeedback,
    View
} from "react-native";

const ForgotPass = () => {
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    // New state for errors
    const [usernameError, setUsernameError] = useState("");
    const [passwordError, setPasswordError] = useState("");

    const router = useRouter();


    // const handleLogin = () => {
    //     let isValid = true;
    //     // Reset errors
    //     setUsernameError("");
    //     setPasswordError("");
    //     if (username.trim() === "") {
    //         setUsernameError("Username is required");
    //         isValid = false;
    //     }
    //     if (password.trim() === "") {
    //         setPasswordError("Password is required");
    //         isValid = false;
    //     }

    //     if (!isValid) return;
    //     console.log("Username:", username);
    //     console.log("Password:", password);
    //     router.replace("/onboarding");

    // };

    const handleForgotPass = () => {
        let isValid = true;

        setUsernameError("");
        setPasswordError("");

        if (username.trim() === "") {
            setUsernameError("Username is required");
            isValid = false;
        }

        if (password.trim() === "") {
            setPasswordError("Password is required");
            isValid = false;
        }

        if (!isValid) return;

        router.replace("/onboarding"); // ✅ CORRECT
    };
    return (
        <SafeAreaView style={styles.container}>
            <KeyboardAvoidingView
                style={{ flex: 1 }}
                behavior={Platform.OS === "android" ? "padding" : "height"}
                keyboardVerticalOffset={Platform.OS === "android" ? 0 : 20}
            >
                <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
                    <View style={styles.content}>
                        {/* Logo */}
                        <Image
                            source={require("../assets/logos/FullWheel.png")} // change path if needed
                            resizeMode="contain"
                            style={styles.logo}
                        />

                        {/* Title */}
                        <Text style={styles.title}>Forgot Password</Text>


                        {/* Username */}
                        <View style={styles.inputContainer}>
                            <Ionicons name="person-outline" size={20}
                                // color="#999"
                                color="#8B0000"
                                style={styles.leftIcon} />
                            <TextInput
                                placeholder="Username"
                                placeholderTextColor="#999"
                                value={username}
                                // onChangeText={setUsername}
                                onChangeText={(text) => {
                                    setUsername(text);
                                    if (text.trim() !== "") setUsernameError(""); // clear error
                                }}
                                style={styles.input}
                            />
                        </View>
                        {usernameError !== "" && (
                            <Text style={styles.errorText}>{usernameError}</Text>
                        )}


                        {/* Login Button */}
                        <TouchableOpacity style={styles.loginButton} onPress={handleForgotPass}>
                            <Text style={styles.loginButtonText}>Forgot Password</Text>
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
                </TouchableWithoutFeedback>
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