import React, { useState, useRef, useEffect } from "react";
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    TextInput,
    Animated,
    Dimensions,
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useRouter, useLocalSearchParams } from "expo-router";
import AuthPrimaryButton from "./components/AuthPrimaryButton";
import { useCountdown } from "./hooks/useCountdown";
import { getAuthApiBase } from "../../config/api";
import { storeToken, storeUserData, UserData } from "../../utils/auth";

const { width } = Dimensions.get("window");

export default function OTPVerificationScreen() {
    const router = useRouter();
    const params = useLocalSearchParams();

    // Parse passed data
    const email = params.email as string;
    const phoneNumber = params.phoneNumber as string;
    const initialUsername = params.username as string;
    const initialBusiness = params.business as string;

    const [otp, setOtp] = useState<string[]>(new Array(6).fill(""));
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string>("");
    const [isResending, setIsResending] = useState(false);

    const { seconds, isActive, start: startCountdown, formatted } = useCountdown(0);
    const inputRefs = useRef<TextInput[]>([]);
    const shakeAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        // Start countdown on mount
        startCountdown(120);
        // Auto-focus first input
        setTimeout(() => inputRefs.current[0]?.focus(), 500);
    }, []);

    const handleOtpChange = (text: string, index: number) => {
        const numericText = text.replace(/[^0-9]/g, "");

        if (numericText.length > 1) {
            // Handle paste
            const pastedOtp = numericText.slice(0, 6);
            const newOtp = [...otp];
            pastedOtp.split("").forEach((char, i) => {
                if (index + i < 6) newOtp[index + i] = char;
            });
            setOtp(newOtp);
            const nextIndex = Math.min(index + pastedOtp.length, 5);
            inputRefs.current[nextIndex]?.focus();
        } else {
            const newOtp = [...otp];
            newOtp[index] = numericText;
            setOtp(newOtp);
            setError("");
            if (numericText && index < 5) {
                inputRefs.current[index + 1]?.focus();
            }
        }

        // Auto-verify
        const updatedOtp = numericText.length > 1
            ? numericText.slice(0, 6).split("")
            : [...otp.slice(0, index), numericText, ...otp.slice(index + 1)];

        if (updatedOtp.every((digit) => digit !== "") && updatedOtp.length === 6) {
            handleVerify(updatedOtp.join(""));
        }
    };

    const handleKeyPress = (key: string, index: number) => {
        if (key === "Backspace" && !otp[index] && index > 0) {
            inputRefs.current[index - 1]?.focus();
        }
    };

    const shakeAnimation = () => {
        shakeAnim.setValue(0);
        Animated.sequence([
            Animated.timing(shakeAnim, { toValue: 10, duration: 50, useNativeDriver: true }),
            Animated.timing(shakeAnim, { toValue: -10, duration: 50, useNativeDriver: true }),
            Animated.timing(shakeAnim, { toValue: 10, duration: 50, useNativeDriver: true }),
            Animated.timing(shakeAnim, { toValue: 0, duration: 50, useNativeDriver: true }),
        ]).start();
    };

    const handleVerify = async (otpValue?: string) => {
        const otpString = otpValue || otp.join("");

        if (otpString.length !== 6) {
            setError("Please enter all 6 digits");
            shakeAnimation();
            return;
        }

        setIsLoading(true);
        setError("");

        try {
            const API_BASE = getAuthApiBase();
            const response = await fetch(`${API_BASE}/validate-otp`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    email: email.trim(),
                    otp: otpString.trim()
                }),
            });

            if (!response.ok) {
                const errorText = await response.text();
                throw new Error(errorText || "Invalid OTP");
            }

            const data = await response.json();

            if (data?.token) {
                await storeToken(data.token);

                const userData: UserData = {
                    id: data.id || 0,
                    username: data.username || initialUsername,
                    email: data.email || email,
                    phoneNumber: data.phoneNumber || phoneNumber,
                    businessName: data.businessName || initialBusiness,
                    role: data.role || "MERCHANT",
                    gstin: data.gstin || "",
                    phoneNumber2: data.phoneNumber2 || "",
                    businessAddress: data.businessAddress || "",
                    pincode: data.pincode || "",
                    businessDescription: data.businessDescription || "",
                    state: data.state || "",
                    businessType: data.businessType || "",
                    businessCategory: data.businessCategory || "",
                    signatureBase64: data.signatureBase64 || "",
                    signatureUrl: data.signatureUrl || ""
                };

                await storeUserData(userData);
                // Successful verification -> Go to KYC
                router.replace("/Authentication/onboarding-topup");
            } else {
                throw new Error("Authentication failed. No token received.");
            }

        } catch (err: any) {
            setError(err?.message || "Invalid OTP. Please try again.");
            shakeAnimation();
            setOtp(new Array(6).fill(""));
            inputRefs.current[0]?.focus();
        } finally {
            setIsLoading(false);
        }
    };

    const handleResend = async () => {
        if (isActive || isResending) return;

        setIsResending(true);
        setError("");
        setOtp(new Array(6).fill(""));
        startCountdown(120);

        try {
            const API_BASE = getAuthApiBase();
            const response = await fetch(`${API_BASE}/resend-otp`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email: email.trim().toLowerCase() }),
            });

            if (!response.ok) {
                const errorText = await response.text();
                throw new Error(errorText || "Failed to resend OTP");
            }
            inputRefs.current[0]?.focus();
        } catch (err: any) {
            setError(err?.message || "Failed to resend OTP. Please try again.");
        } finally {
            setIsResending(false);
        }
    };

    return (
        <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
            <KeyboardAvoidingView
                behavior={Platform.OS === "ios" ? "padding" : "height"}
                style={{ flex: 1 }}
            >
                <ScrollView contentContainerStyle={styles.scrollContent} bounces={false}>

                    <View style={styles.header}>
                        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                            <Ionicons name="arrow-back" size={24} color="#333" />
                        </TouchableOpacity>
                    </View>

                    <View style={styles.iconContainer}>
                        <LinearGradient
                            colors={['#c6040a', '#ff6b6b']}
                            style={styles.iconCircle}
                        >
                            <Ionicons name="shield-checkmark" size={48} color="#fff" />
                        </LinearGradient>
                    </View>

                    <Text style={styles.title}>Verify OTP</Text>
                    <Text style={styles.subtitle}>
                        Enter the 6-digit code sent to your email
                    </Text>
                    <Text style={styles.emailText}>{email}</Text>

                    <Animated.View style={[styles.formContainer, { transform: [{ translateX: shakeAnim }] }]}>
                        <View style={styles.otpContainer}>
                            {otp.map((digit, index) => (
                                <View
                                    key={index}
                                    style={[
                                        styles.otpInputWrapper,
                                        digit ? styles.otpInputFilled : null,
                                        error ? styles.otpInputError : null,
                                    ]}
                                >
                                    <TextInput
                                        ref={(ref) => { if (ref) inputRefs.current[index] = ref; }}
                                        style={styles.otpInput}
                                        value={digit}
                                        onChangeText={(text) => handleOtpChange(text, index)}
                                        onKeyPress={({ nativeEvent }) => handleKeyPress(nativeEvent.key, index)}
                                        keyboardType="number-pad"
                                        maxLength={1}
                                        selectTextOnFocus
                                        editable={!isLoading}
                                    />
                                </View>
                            ))}
                        </View>

                        {error ? (
                            <View style={styles.errorContainer}>
                                <Ionicons name="alert-circle" size={16} color="#c6040a" />
                                <Text style={styles.errorText}>{error}</Text>
                            </View>
                        ) : null}

                        <AuthPrimaryButton
                            label="Verify OTP"
                            onPress={() => handleVerify()}
                            loading={isLoading}
                            disabled={isLoading || otp.some((digit) => !digit)}
                        />

                        <View style={styles.resendContainer}>
                            <Text style={styles.resendText}>Didn't receive the code? </Text>
                            {isActive ? (
                                <Text style={styles.resendCountdown}>Resend in {formatted}</Text>
                            ) : (
                                <TouchableOpacity
                                    onPress={handleResend}
                                    disabled={isResending}
                                    activeOpacity={0.7}
                                >
                                    {isResending ? (
                                        <ActivityIndicator size="small" color="#c6040a" />
                                    ) : (
                                        <Text style={styles.resendButton}>Resend OTP</Text>
                                    )}
                                </TouchableOpacity>
                            )}
                        </View>
                    </Animated.View>

                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#fff",
    },
    scrollContent: {
        padding: 24,
        flexGrow: 1,
        alignItems: 'center',
    },
    header: {
        width: '100%',
        alignItems: 'flex-start',
        marginBottom: 20,
    },
    backButton: {
        padding: 8,
        marginLeft: -8,
    },
    iconContainer: {
        marginBottom: 24,
        alignItems: 'center',
    },
    iconCircle: {
        width: 80,
        height: 80,
        borderRadius: 40,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 16,
        shadowColor: "#c6040a",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 6,
    },
    title: {
        fontSize: 28,
        fontWeight: "bold",
        color: "#333",
        marginBottom: 8,
        textAlign: "center",
    },
    subtitle: {
        fontSize: 16,
        color: "#666",
        textAlign: "center",
        maxWidth: '80%',
    },
    emailText: {
        fontSize: 16,
        color: "#c6040a",
        fontWeight: "600",
        textAlign: "center",
        marginBottom: 32,
    },
    formContainer: {
        width: '100%',
    },
    otpContainer: {
        flexDirection: "row",
        justifyContent: "space-between",
        marginBottom: 24,
        gap: 8,
    },
    otpInputWrapper: {
        flex: 1,
        aspectRatio: 0.85,
        maxWidth: 50,
        borderRadius: 12,
        borderWidth: 2,
        borderColor: "#e0e0e0",
        backgroundColor: "#f8f8f8",
        justifyContent: "center",
        alignItems: "center",
    },
    otpInputFilled: {
        borderColor: "#c6040a",
        backgroundColor: "#fff",
    },
    otpInputError: {
        borderColor: "#c6040a",
        backgroundColor: "#fff5f5",
    },
    otpInput: {
        fontSize: 24,
        fontWeight: "bold",
        color: "#333",
        textAlign: "center",
        width: "100%",
        height: "100%",
    },
    errorContainer: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        marginBottom: 20,
        paddingHorizontal: 12,
        paddingVertical: 8,
        backgroundColor: "#fff5f5",
        borderRadius: 8,
    },
    errorText: {
        color: "#c6040a",
        fontSize: 14,
        marginLeft: 6,
        fontWeight: "500",
    },
    resendContainer: {
        flexDirection: "row",
        justifyContent: "center",
        alignItems: "center",
        marginTop: 24,
    },
    resendText: {
        color: "#666",
        fontSize: 14,
    },
    resendCountdown: {
        color: "#999",
        fontSize: 14,
        fontWeight: "500",
    },
    resendButton: {
        color: "#c6040a",
        fontSize: 14,
        fontWeight: "600",
    },
});
