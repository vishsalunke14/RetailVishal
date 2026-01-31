import React, { useState, useRef, useEffect, useCallback, useMemo } from "react";
import {
    Text,
    StyleSheet,
    View,
    TextInput,
    TouchableOpacity,
    KeyboardAvoidingView,
    ScrollView,
    Platform,
    Modal,
    Pressable,
    StatusBar,
    Animated,
    Dimensions,
    ActivityIndicator,
    Image,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { storeToken, storeUserData, isAuthenticated, UserData } from "../../utils/auth";
import { Icon } from "react-native-elements";
import Ionicons from "@expo/vector-icons/Ionicons";
import { getAuthApiBase } from "../../config/api";
import OTPModal from "../Authentication/OTPmodel";
import AuthPrimaryButton from "./components/AuthPrimaryButton";
import { validatePassword, passwordRules } from "./utils/passwordRules";

const { width, height } = Dimensions.get("window");

const SignUp = () => {
    const router = useRouter();
    const [username, setUsername] = useState("");
    const [email, setEmail] = useState("");
    const [phone, setPhone] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [business, setBusinessname] = useState("");
    const [showPasswordRules, setShowPasswordRules] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [loading, setLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [focusedField, setFocusedField] = useState<string | null>(null);
    const [alertModal, setAlertModal] = useState({ visible: false, title: "", message: "" });
    const [showOTPModal, setShowOTPModal] = useState(false);
    const [pendingSignupData, setPendingSignupData] = useState<{
        username: string;
        email: string;
        phone: string;
        password: string;
        business: string;
    } | null>(null);
    const passwordInputRef = useRef<TextInput>(null);
    const confirmPasswordInputRef = useRef<TextInput>(null);
    const hasShownPasswordRules = useRef(false);

    const fadeAnim = useRef(new Animated.Value(0)).current;
    const slideAnim = useRef(new Animated.Value(30)).current;
    const scaleAnim = useRef(new Animated.Value(0.95)).current;

    const API_BASE = getAuthApiBase();

    useEffect(() => {
        checkAuthStatus();
        // Entrance animations
        Animated.parallel([
            Animated.timing(fadeAnim, {
                toValue: 1,
                duration: 800,
                useNativeDriver: true,
            }),
            Animated.spring(slideAnim, {
                toValue: 0,
                tension: 50,
                friction: 7,
                useNativeDriver: true,
            }),
            Animated.spring(scaleAnim, {
                toValue: 1,
                tension: 50,
                friction: 7,
                useNativeDriver: true,
            }),
        ]).start();
    }, []);

    const showAlert = useCallback((title: string, message: string) => {
        setAlertModal({ visible: true, title, message });
    }, []);

    const getIconForField = useCallback((field: string) => {
        switch (field) {
            case 'username':
                return 'person-outline';
            case 'email':
                return 'mail-outline';
            case 'phone':
                return 'call-outline';
            case 'password':
                return 'lock-closed-outline';
            case 'confirmPassword':
                return 'lock-closed-outline';
            case 'business':
                return 'business-outline';
            default:
                return 'ellipse-outline';
        }
    }, []);

    const isFormValid = useMemo(() => {
        return !!(username && email && phone && password && confirmPassword && business);
    }, [username, email, phone, password, confirmPassword, business]);

    const checkAuthStatus = async () => {
        try {
            const authenticated = await isAuthenticated();
            if (authenticated) {
                router.replace("/User-pages/HomePage");
                return;
            }
        } catch {
            // Handle auth check errors silently
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <SafeAreaView style={styles.container}>
                <View style={[styles.container, {
                    justifyContent: 'center',
                    alignItems: 'center',
                    backgroundColor: '#c6040a'
                }]}>
                    <ActivityIndicator size="large" color="#fff" />
                </View>
            </SafeAreaView>
        );
    }

    const sendOTP = async (email: string) => {
        try {
            const response = await fetch(`${API_BASE}/send-otp`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email: email.trim().toLowerCase() }),
            });

            if (!response.ok) {
                const errorText = await response.text();
                throw new Error(errorText || "Failed to send OTP");
            }

            return true;
        } catch (error: any) {
            throw new Error(error?.message || "Failed to send OTP. Please try again.");
        }
    };

    const handleSignUp = async () => {
        if (!username || !email || !phone || !password || !confirmPassword || !business) {
            showAlert("Missing Fields", "Please fill all fields");
            return;
        }

        // Validate phone number: must be exactly 10 digits and numeric
        if (!/^[0-9]{10}$/.test(phone)) {
            showAlert("Invalid Phone Number", "Phone number must be exactly 10 digits and contain only numbers.");
            return;
        }

        if (!validatePassword(password)) {
            showAlert("Invalid Password", "Password does not meet requirements. Please check the password rules.");
            setShowPasswordRules(true);
            passwordInputRef.current?.focus();
            return;
        }

        if (password.length < 8 || password.length > 16) {
            showAlert("Invalid Password Length", "Password must be between 8 and 16 characters");
            passwordInputRef.current?.focus();
            return;
        }

        if (password !== confirmPassword) {
            showAlert("Password Mismatch", "The password and confirm password fields do not match. Please enter the same password in both fields.");
            confirmPasswordInputRef.current?.focus();
            return;
        }

        setIsSubmitting(true);
        try {
            // Store signup data for after OTP verification
            const signupData = {
                username: username.trim(),
                email: email.trim(),
                phone: phone.trim(),
                password: password.trim(),
                business: business.trim(),
            };
            setPendingSignupData(signupData);

            // Register the user first (this creates the user and sends OTP automatically)
            const response = await fetch(`${API_BASE}/register`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    username: signupData.username,
                    email: signupData.email,
                    phoneNumber: signupData.phone,
                    password: signupData.password,
                    businessName: signupData.business,
                }),
            });

            if (!response.ok) {
                const responseText = await response.text();
                let errorMessage = "Registration failed. Please try again.";

                try {
                    let errorData = null;
                    try {
                        errorData = responseText ? JSON.parse(responseText) : null;
                    } catch {
                        errorData = { message: responseText };
                    }

                    const errorMsg = errorData?.message || errorData?.error || "";
                    const errorMsgLower = errorMsg.toLowerCase();

                    if (errorMsgLower.includes("email") && (errorMsgLower.includes("exist") || errorMsgLower.includes("already") || errorMsgLower.includes("duplicate") || errorMsgLower.includes("registered"))) {
                        errorMessage = "This email is already registered. Please use a different email or try logging in.";
                    } else if (errorMsgLower.includes("username") && (errorMsgLower.includes("exist") || errorMsgLower.includes("already") || errorMsgLower.includes("duplicate") || errorMsgLower.includes("taken"))) {
                        errorMessage = "This username is already taken. Please choose a different username.";
                    } else if (errorMsgLower.includes("phone") && (errorMsgLower.includes("exist") || errorMsgLower.includes("already") || errorMsgLower.includes("duplicate") || errorMsgLower.includes("registered"))) {
                        errorMessage = "This phone number is already registered. Please use a different phone number.";
                    } else if (response.status === 403) {
                        errorMessage = "This email is already registered. Please use a different email or try logging in.";
                    } else if (errorMsg && errorMsg.trim().length > 0 && errorMsg.length < 200) {
                        errorMessage = errorMsg;
                    }
                } catch {
                    if (response.status === 403) {
                        errorMessage = "This email is already registered. Please use a different email or try logging in.";
                    }
                }

                showAlert("Registration Failed", errorMessage);
                setIsSubmitting(false);
                setPendingSignupData(null);
                return;
            }

            // Registration successful, OTP has been sent automatically
            setIsSubmitting(false);

            // Navigate to OTP Screen
            router.push({
                pathname: "/Authentication/otp-verification",
                params: {
                    email: signupData.email,
                    phoneNumber: signupData.phone,
                    username: signupData.username,
                    business: signupData.business
                }
            });

        } catch (error: any) {
            let errorMessage = "Registration failed. Please check your connection and try again.";
            if (error?.message?.includes("Network request failed") || error?.message?.includes("fetch")) {
                errorMessage = "Network error. Please check your internet connection and try again.";
            }
            showAlert("Registration Error", errorMessage);
            setIsSubmitting(false);
            setPendingSignupData(null);
        }
    };

    return (
        <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
            <KeyboardAvoidingView
                style={styles.keyboardAvoidView}
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
            >
                {/* Header with Gradient */}
                <LinearGradient
                    colors={["#c6040a", "#e63946", "#c6040a"]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.header}
                >
                    <TouchableOpacity
                        style={styles.backButton}
                        onPress={() => router.back()}
                    >
                        <Icon name="arrow-back" size={24} color="#fff" />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>Create Account</Text>
                </LinearGradient>

                <ScrollView
                    style={styles.scrollView}
                    contentContainerStyle={styles.scrollContent}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                    bounces={false}
                    keyboardDismissMode="on-drag"
                >
                    <Animated.View
                        style={[
                            styles.formContainer,
                            {
                                opacity: fadeAnim,
                                transform: [{ translateY: slideAnim }, { scale: scaleAnim }],
                            },
                        ]}
                    >
                        <View style={styles.iconContainer}>
                            <Image
                                source={require("../../assets/Retail_Billing.jpg")}
                                style={styles.headerImage}
                                resizeMode="contain"
                            />
                        </View>

                        {/* Username */}
                        <View style={styles.inputWrapper}>
                            <View style={[
                                styles.inputContainer,
                                focusedField === 'username' && styles.inputContainerFocused,
                            ]}>
                                <Ionicons
                                    name={getIconForField('username')}
                                    size={20}
                                    color={focusedField === 'username' ? "#c6040a" : "#999"}
                                    style={styles.inputIcon}
                                />
                                <TextInput
                                    style={styles.input}
                                    placeholder="Username"
                                    placeholderTextColor="#999"
                                    value={username}
                                    onChangeText={setUsername}
                                    onFocus={() => setFocusedField('username')}
                                    onBlur={() => setFocusedField(null)}
                                    autoCapitalize="none"
                                    autoCorrect={false}
                                    returnKeyType="next"
                                    blurOnSubmit={false}
                                />
                            </View>
                        </View>

                        {/* Email */}
                        <View style={styles.inputWrapper}>
                            <View style={[
                                styles.inputContainer,
                                focusedField === 'email' && styles.inputContainerFocused,
                            ]}>
                                <Ionicons
                                    name={getIconForField('email')}
                                    size={20}
                                    color={focusedField === 'email' ? "#c6040a" : "#999"}
                                    style={styles.inputIcon}
                                />
                                <TextInput
                                    style={styles.input}
                                    placeholder="Email"
                                    placeholderTextColor="#999"
                                    value={email}
                                    onChangeText={setEmail}
                                    keyboardType="email-address"
                                    onFocus={() => setFocusedField('email')}
                                    onBlur={() => setFocusedField(null)}
                                    autoCapitalize="none"
                                    autoCorrect={false}
                                    returnKeyType="next"
                                    blurOnSubmit={false}
                                />
                            </View>
                        </View>

                        {/* Phone */}
                        <View style={styles.inputWrapper}>
                            <View style={[
                                styles.inputContainer,
                                focusedField === 'phone' && styles.inputContainerFocused,
                                phone.length > 0 && phone.length !== 10 && styles.inputContainerError,
                            ]}>
                                <Ionicons
                                    name={getIconForField('phone')}
                                    size={20}
                                    color={focusedField === 'phone' ? "#c6040a" : "#999"}
                                    style={styles.inputIcon}
                                />
                                <TextInput
                                    style={styles.input}
                                    placeholder="Phone Number"
                                    placeholderTextColor="#999"
                                    value={phone}
                                    onChangeText={(text) => {
                                        // Only allow numeric characters and limit to 10 digits
                                        const numericText = text.replace(/[^0-9]/g, '');
                                        if (numericText.length <= 10) {
                                            setPhone(numericText);
                                        }
                                    }}
                                    keyboardType="phone-pad"
                                    maxLength={10}
                                    onFocus={() => setFocusedField('phone')}
                                    onBlur={() => setFocusedField(null)}
                                    returnKeyType="next"
                                    blurOnSubmit={false}
                                />
                            </View>
                            {phone.length > 0 && phone.length !== 10 && (
                                <Text style={styles.errorText}>Phone number must be exactly 10 digits</Text>
                            )}
                        </View>

                        {/* Password */}
                        <View style={styles.inputWrapper}>
                            <View style={[
                                styles.inputContainer,
                                focusedField === 'password' && styles.inputContainerFocused,
                            ]}>
                                <Ionicons
                                    name={getIconForField('password')}
                                    size={20}
                                    color={focusedField === 'password' ? "#c6040a" : "#999"}
                                    style={styles.inputIcon}
                                />
                                <TextInput
                                    ref={passwordInputRef}
                                    style={styles.input}
                                    placeholder="Password"
                                    placeholderTextColor="#999"
                                    value={password}
                                    onChangeText={(text) => {
                                        if (text.length <= 16) {
                                            setPassword(text);
                                        }
                                    }}
                                    maxLength={16}
                                    secureTextEntry={!showPassword}
                                    onFocus={() => {
                                        setFocusedField('password');
                                        // Only show modal once when first focusing on password field
                                        if (!hasShownPasswordRules.current && password.length === 0) {
                                            setShowPasswordRules(true);
                                            hasShownPasswordRules.current = true;
                                        }
                                    }}
                                    onBlur={() => {
                                        setFocusedField(null);
                                        // Show modal if password is invalid when user leaves the field
                                        if (password.length > 0 && !validatePassword(password)) {
                                            setShowPasswordRules(true);
                                        }
                                    }}
                                    autoCapitalize="none"
                                    autoCorrect={false}
                                    returnKeyType="next"
                                    blurOnSubmit={false}
                                />
                                <TouchableOpacity
                                    onPress={() => setShowPassword(!showPassword)}
                                    style={styles.eyeIcon}
                                    activeOpacity={0.7}
                                >
                                    <Ionicons
                                        name={showPassword ? "eye-outline" : "eye-off-outline"}
                                        size={20}
                                        color="#c6040a"
                                    />
                                </TouchableOpacity>
                            </View>

                            {/* Inline Password Requirements */}
                            {(focusedField === 'password' || password.length > 0) && (
                                <View style={styles.passwordRequirementsContainer}>
                                    {passwordRules.map((rule, index) => {
                                        const isSatisfied = rule.test(password);
                                        return (
                                            <View key={index} style={styles.requirementItem}>
                                                <Ionicons
                                                    name={isSatisfied ? "checkmark-circle" : "ellipse-outline"}
                                                    size={16}
                                                    color={isSatisfied ? "#4CAF50" : "#999"}
                                                    style={styles.requirementIcon}
                                                />
                                                <Text style={[
                                                    styles.requirementText,
                                                    isSatisfied ? styles.requirementSatisfied : styles.requirementNotSatisfied
                                                ]}>
                                                    {rule.rule}
                                                </Text>
                                            </View>
                                        );
                                    })}
                                </View>
                            )}
                        </View>

                        {/* Confirm Password */}
                        <View style={styles.inputWrapper}>
                            <View style={[
                                styles.inputContainer,
                                focusedField === 'confirmPassword' && styles.inputContainerFocused,
                                password !== confirmPassword && confirmPassword.length > 0 && styles.inputContainerError,
                            ]}>
                                <Ionicons
                                    name={getIconForField('confirmPassword')}
                                    size={20}
                                    color={focusedField === 'confirmPassword' ? "#c6040a" : "#999"}
                                    style={styles.inputIcon}
                                />
                                <TextInput
                                    ref={confirmPasswordInputRef}
                                    style={styles.input}
                                    placeholder="Confirm Password"
                                    placeholderTextColor="#999"
                                    value={confirmPassword}
                                    onChangeText={(text) => {
                                        if (text.length <= 16) {
                                            setConfirmPassword(text);
                                        }
                                    }}
                                    maxLength={16}
                                    secureTextEntry={!showConfirmPassword}
                                    onFocus={() => setFocusedField('confirmPassword')}
                                    onBlur={() => setFocusedField(null)}
                                    autoCapitalize="none"
                                    autoCorrect={false}
                                    returnKeyType="next"
                                    blurOnSubmit={false}
                                />
                                <TouchableOpacity
                                    onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                                    style={styles.eyeIcon}
                                    activeOpacity={0.7}
                                >
                                    <Ionicons
                                        name={showConfirmPassword ? "eye-outline" : "eye-off-outline"}
                                        size={20}
                                        color="#c6040a"
                                    />
                                </TouchableOpacity>
                            </View>
                            {password !== confirmPassword && confirmPassword.length > 0 && (
                                <Text style={styles.errorText}>Passwords do not match</Text>
                            )}
                        </View>

                        {/* Business Name */}
                        <View style={styles.inputWrapper}>
                            <View style={[
                                styles.inputContainer,
                                focusedField === 'business' && styles.inputContainerFocused,
                            ]}>
                                <Ionicons
                                    name={getIconForField('business')}
                                    size={20}
                                    color={focusedField === 'business' ? "#c6040a" : "#999"}
                                    style={styles.inputIcon}
                                />
                                <TextInput
                                    style={styles.input}
                                    placeholder="Business Name"
                                    placeholderTextColor="#999"
                                    value={business}
                                    onChangeText={setBusinessname}
                                    onFocus={() => setFocusedField('business')}
                                    onBlur={() => setFocusedField(null)}
                                    returnKeyType="done"
                                />
                            </View>
                        </View>

                        {/* Sign Up Button */}
                        <AuthPrimaryButton
                            label="Create Account"
                            onPress={handleSignUp}
                            loading={isSubmitting}
                            disabled={!isFormValid || isSubmitting}
                        />

                        {/* Login Link */}
                        <View style={styles.loginContainer}>
                            <Text style={styles.loginText}>Already have an account? </Text>
                            <TouchableOpacity onPress={() => router.push("/Authentication/LogIn")}>
                                <Text style={styles.loginLink}>Login</Text>
                            </TouchableOpacity>
                        </View>
                    </Animated.View>
                </ScrollView>
            </KeyboardAvoidingView>
            <StatusBar barStyle="light-content" backgroundColor="#c6040a" />

            {/* Custom Alert Modal */}
            <Modal
                animationType="fade"
                transparent={true}
                visible={alertModal.visible}
                onRequestClose={() => setAlertModal({ visible: false, title: "", message: "" })}
            >
                <Pressable
                    style={styles.alertOverlay}
                    onPress={() => setAlertModal({ visible: false, title: "", message: "" })}
                >
                    <Pressable
                        style={styles.alertContent}
                        onPress={(e) => {
                            if (Platform.OS === 'web') {
                                e.stopPropagation();
                            }
                        }}
                        onStartShouldSetResponder={() => true}
                    >
                        <View style={styles.alertHeader}>
                            <Ionicons name="alert-circle" size={28} color="#c6040a" />
                            <Text style={styles.alertTitle}>{alertModal.title}</Text>
                        </View>
                        <Text style={styles.alertMessage}>{alertModal.message}</Text>
                        <TouchableOpacity
                            style={styles.alertButton}
                            onPress={() => setAlertModal({ visible: false, title: "", message: "" })}
                        >
                            <Text style={styles.alertButtonText}>OK</Text>
                        </TouchableOpacity>
                    </Pressable>
                </Pressable>
            </Modal>

            {/* Password Rules Modal */}
            <Modal
                animationType="slide"
                transparent={true}
                visible={showPasswordRules}
                onRequestClose={() => setShowPasswordRules(false)}
            >
                <Pressable
                    style={styles.modalOverlay}
                    onPress={() => setShowPasswordRules(false)}
                >
                    <Pressable
                        style={styles.modalContent}
                        onPress={(e) => {
                            if (Platform.OS === 'web') {
                                e.stopPropagation();
                            }
                        }}
                        onStartShouldSetResponder={() => true}
                    >
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Password Requirements</Text>
                            <TouchableOpacity
                                onPress={() => setShowPasswordRules(false)}
                                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                            >
                                <Ionicons name="close" size={24} color="#666" />
                            </TouchableOpacity>
                        </View>
                        {passwordRules.map((rule, index) => (
                            <View key={index} style={styles.ruleItem}>
                                <Ionicons
                                    name={rule.test(password) ? "checkmark-circle" : "ellipse-outline"}
                                    size={20}
                                    color={rule.test(password) ? "#4CAF50" : "#999"}
                                    style={styles.ruleIcon}
                                />
                                <Text style={[
                                    styles.ruleText,
                                    rule.test(password) ? styles.ruleSatisfied : styles.ruleNotSatisfied
                                ]}>
                                    {rule.rule}
                                </Text>
                            </View>
                        ))}
                        <TouchableOpacity
                            style={styles.okButton}
                            onPress={() => setShowPasswordRules(false)}
                        >
                            <Text style={styles.okButtonText}>OK</Text>
                        </TouchableOpacity>
                    </Pressable>
                </Pressable>
            </Modal>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F5F5F5',
    },
    keyboardAvoidView: {
        flex: 1,
    },
    scrollView: {
        flex: 1,
    },
    scrollContent: {
        flexGrow: 1,
        paddingBottom: Platform.OS === 'android' ? 40 : 24,
        minHeight: height * 0.7,
    },
    header: {
        height: 60,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 15,
        position: 'relative',
    },
    backButton: {
        position: 'absolute',
        left: 15,
        padding: 10,
        alignItems: 'center',
        justifyContent: 'center',
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: '#fff',
    },
    formContainer: {
        flex: 1,
        padding: 24,
        paddingTop: 32,
        maxWidth: 500,
        width: '100%',
        alignSelf: 'center',
    },
    iconContainer: {
        alignItems: 'center',
        marginBottom: 24,
    },
    headerImage: {
        width: 100,
        height: 100,
        borderRadius: 50,
    },
    inputWrapper: {
        marginBottom: 12,
        zIndex: 1,
    },
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        height: 56,
        borderWidth: 2,
        borderColor: '#E0E0E0',
        borderRadius: 12,
        paddingHorizontal: 16,
        backgroundColor: '#FAFAFA',
        zIndex: 10,
    },
    inputContainerFocused: {
        borderColor: '#c6040a',
        backgroundColor: '#fff',
        shadowColor: '#c6040a',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.2,
        shadowRadius: 8,
        elevation: 4,
    },
    inputIcon: {
        marginRight: 12,
    },
    input: {
        flex: 1,
        fontSize: 16,
        color: '#1a1a1a',
        paddingVertical: 0,
        paddingHorizontal: 0,
        height: '100%',
    },
    eyeIcon: {
        padding: 4,
        marginLeft: 8,
    },
    errorText: {
        color: '#c6040a',
        fontSize: 12,
        marginTop: 4,
        marginLeft: 4,
        fontWeight: '500',
    },
    inputContainerError: {
        borderColor: '#c6040a',
    },
    passwordRequirementsContainer: {
        marginTop: 8,
        paddingHorizontal: 4,
        paddingVertical: 12,
        backgroundColor: '#F9F9F9',
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#E0E0E0',
    },
    requirementItem: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 6,
    },
    requirementIcon: {
        marginRight: 8,
    },
    requirementText: {
        fontSize: 13,
        flex: 1,
    },
    requirementSatisfied: {
        color: '#4CAF50',
        fontWeight: '600',
    },
    requirementNotSatisfied: {
        color: '#666',
    },
    loginContainer: {
        flexDirection: 'row',
        justifyContent: 'center',
        marginTop: 24,
    },
    loginText: {
        color: '#666',
        fontSize: 14,
    },
    loginLink: {
        color: '#c6040a',
        fontSize: 14,
        fontWeight: '700',
        marginLeft: 5,
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    modalContent: {
        backgroundColor: 'white',
        borderRadius: 16,
        padding: 24,
        width: '90%',
        maxWidth: 400,
        marginHorizontal: 20,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
    },
    modalTitle: {
        fontSize: 20,
        fontWeight: '800',
        color: '#1a1a1a',
    },
    ruleItem: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
    },
    ruleIcon: {
        marginRight: 12,
    },
    ruleText: {
        fontSize: 15,
        flex: 1,
    },
    ruleSatisfied: {
        color: '#4CAF50',
        fontWeight: '600',
    },
    ruleNotSatisfied: {
        color: '#666',
    },
    okButton: {
        marginTop: 20,
        backgroundColor: '#c6040a',
        borderRadius: 12,
        padding: 14,
        alignItems: 'center',
        width: '100%',
    },
    okButtonText: {
        color: 'white',
        fontWeight: '700',
        fontSize: 16,
    },
    alertOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    alertContent: {
        backgroundColor: 'white',
        borderRadius: 16,
        padding: 24,
        width: '85%',
        maxWidth: 400,
        marginHorizontal: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 8,
    },
    alertHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 16,
    },
    alertTitle: {
        fontSize: 20,
        fontWeight: '800',
        color: '#c6040a',
        marginLeft: 12,
        flex: 1,
    },
    alertMessage: {
        fontSize: 15,
        color: '#666',
        lineHeight: 22,
        marginBottom: 20,
    },
    alertButton: {
        backgroundColor: '#c6040a',
        borderRadius: 12,
        padding: 14,
        alignItems: 'center',
        width: '100%',
    },
    alertButtonText: {
        color: 'white',
        fontWeight: '700',
        fontSize: 16,
    },
});

export default SignUp;