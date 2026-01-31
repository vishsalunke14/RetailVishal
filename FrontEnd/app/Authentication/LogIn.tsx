import ForgetPass from "../Authentication/ForgetPass";
import OTPModal from "../Authentication/OTPmodel";
import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { useRouter } from "expo-router";
import {
  Text,
  StyleSheet,
  View,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Animated,
  Dimensions,
  ActivityIndicator,
  ScrollView,
  Keyboard,
  Modal,
  Pressable,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import Ionicons from "@expo/vector-icons/Ionicons";
import AuthPrimaryButton from "./components/AuthPrimaryButton";
import {
  storeToken,
  storeUserData,
  isAuthenticated,
  UserData,
} from "../../utils/auth";
import { getAuthApiBase } from "../../config/api";

const { width, height } = Dimensions.get("window");

const LogIn = () => {
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [usernameFocused, setUsernameFocused] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);
  const [alertModal, setAlertModal] = useState({ visible: false, title: "", message: "" });
  const [showOTPModal, setShowOTPModal] = useState(false);
  const [userEmail, setUserEmail] = useState("");
  const [pendingCredentials, setPendingCredentials] = useState<{ username: string; password: string } | null>(null);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const scaleAnim = useRef(new Animated.Value(0.9)).current;
  const logoScale = useRef(new Animated.Value(1)).current;

  const scrollViewRef = useRef<ScrollView>(null);
  const usernameInputRef = useRef<TextInput>(null);
  const passwordInputRef = useRef<TextInput>(null);

  const API_BASE = getAuthApiBase();
  const router = useRouter();

  useEffect(() => {
    checkAuthStatus();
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

    Animated.loop(
      Animated.sequence([
        Animated.timing(logoScale, {
          toValue: 1.05,
          duration: 2000,
          useNativeDriver: true,
        }),
        Animated.timing(logoScale, {
          toValue: 1,
          duration: 2000,
          useNativeDriver: true,
        }),
      ])
    ).start();

  }, []);

  const checkAuthStatus = async () => {
    try {
      const authenticated = await isAuthenticated();
      if (authenticated) {
        router.push("/User-pages/HomePage");
        return;
      }
    } catch {
      // Handle auth check errors silently
    } finally {
      setLoading(false);
    }
  };

  const showAlert = useCallback((title: string, message: string) => {
    setAlertModal({ visible: true, title, message });
  }, []);

  const isLoginDisabled = useMemo(() => {
    return !username || !password || isLoading;
  }, [username, password, isLoading]);

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={[styles.container, { justifyContent: "center", alignItems: "center", backgroundColor: "#c6040a" }]}>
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

  const verifyOTP = async (otp: string, email: string) => {
    try {
      const response = await fetch(`${API_BASE}/validate-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          otp: otp.trim()
        }),
      });

      console.log(response)
      if (response.status == 200) {
        let data = null;
        const responseText = await response.text();
        try {
          data = responseText ? JSON.parse(responseText) : null
        } catch (e) {
          const tokenMatch = responseText.match(/token[:=]\s*['"]([^'"]+)['"]/);
          if (tokenMatch && tokenMatch[1]) data = { token: tokenMatch[1] };
        }

        if (data?.token) {
          await storeToken(data.token);

          const userData: UserData = {
            id: data.id || data.userId || 0,
            username: data.username || username.trim(),
            email: data.email || "",
            phoneNumber: data.phoneNumber || "",
            businessName: data.businessName || "",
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
            signatureUrl: data.signatureUrl || "",
          };

          await storeUserData(userData);
          console.log(userData)
          router.replace("/User-pages/HomePage");
          setUserEmail(email);
          setIsLoading(false);
          return;
        }

      } else {
        const errorText = await response.text();
        throw new Error(errorText || "Invalid OTP");
      }
    } catch (error: any) {
      throw new Error(error?.message || "Invalid OTP. Please try again.");
    }
  };

  const handleLogin = async () => {
    if (!username || !password) {
      showAlert("Missing Fields", "Please enter both username and password");
      return;
    }


    setIsLoading(true);
    try {
      // First, validate credentials and get user email
      const response = await fetch(`${API_BASE}/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: username.trim(),
          password: password.trim(),
        }),
      });

      // const responseText = await response.text();

      if (response.ok) {
        setPendingCredentials({ username: username.trim(), password: password.trim() });
        setUserEmail(username)
        setIsLoading(false);
        setShowOTPModal(true);
      } else {
        let errorMessage = "Login failed. Please check your credentials and try again.";
        if (response.status === 401 || response.status === 403) {
          errorMessage = "Incorrect username or password.";
        }
        showAlert("Login Failed", errorMessage);
        setIsLoading(false);
      }
    } catch (err: any) {
      let errorMessage = "Unable to connect to the server. Please check your connection.";
      if (err?.message?.includes("Network request failed")) {
        errorMessage = "Network error. Please check your internet connection.";
      }
      showAlert("Connection Error", errorMessage);
      setIsLoading(false);
    }
  };

  const handleOTPVerify = async (otp: string) => {
    if (!pendingCredentials || !username) {
      console.log(pendingCredentials);
      console.log(userEmail);
      throw new Error("Session expired. Please try logging in again.");
    }

    setIsLoading(true);
    try {
      // Verify OTP
      await verifyOTP(otp, userEmail);

      // After OTP verification, complete the login
      // const response = await fetch(`${API_BASE}/login`, {
      //   method: "POST",
      //   headers: { "Content-Type": "application/json" },
      //   body: JSON.stringify({
      //     username: pendingCredentials.username,
      //     password: pendingCredentials.password,
      //   }),
      // });
      //
      // const responseText = await response.text();
      //
      // if (response.ok) {
      //   let data = null;
      //   try {
      //       data = responseText ? JSON.parse(responseText) : null;
      //   } catch (e) {
      //       const tokenMatch = responseText.match(/token[:=]\s*['"]([^'"]+)['"]/);
      //       if (tokenMatch && tokenMatch[1]) data = { token: tokenMatch[1] };
      //   }
      //
      //   if (data?.token) {
      //     await storeToken(data.token);
      //
      //     const userData: UserData = {
      //       id: data.id || 0,
      //       username: data.username || pendingCredentials.username,
      //       email: data.email || userEmail,
      //       phoneNumber: data.phoneNumber || "",
      //       businessName: data.businessName || "",
      //       role: data.role || "MERCHANT",
      //       gstin: data.gstin || "",
      //       phoneNumber2: data.phoneNumber2 || "",
      //       businessAddress: data.businessAddress || "",
      //       pincode: data.pincode || "",
      //       businessDescription: data.businessDescription || "",
      //       state: data.state || "",
      //       businessType: data.businessType || "",
      //       businessCategory: data.businessCategory || "",
      //       signatureBase64: data.signatureBase64 || "",
      //       signatureUrl: data.signatureUrl || "",
      //     };
      //
      //     await storeUserData(userData);
      //     setShowOTPModal(false);
      //     setPendingCredentials(null);
      //     setUserEmail("");
      //     router.replace("/User-pages/HomePage");
      //   } else {
      //     throw new Error("Authentication failed. Please try again.");
      //   }
      // } else {
      //   throw new Error("Authentication failed. Please try again.");
      // }
    } catch (err: any) {
      throw new Error("Authentication failed. Please try again.");
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const handleOTPResend = async () => {
    if (!userEmail) {
      throw new Error("Email not found. Please try logging in again.");
    }
    try {
      const response = await fetch(`${API_BASE}/resend-otp`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: userEmail.trim().toLowerCase() }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || "Failed to resend OTP");
      }
    } catch (error: any) {
      throw new Error(error?.message || "Failed to resend OTP. Please try again.");
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
      >
        <ScrollView
          ref={scrollViewRef}
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          <LinearGradient
            colors={["#c6040a", "#e63946", "#c6040a"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.backgroundGradient}
          >
            <Animated.View style={[styles.decorativeCircle1, { transform: [{ scale: logoScale }] }]} />
            <Animated.View style={[styles.decorativeCircle2, { transform: [{ scale: logoScale }] }]} />

            <Animated.View
              style={[
                styles.logoContainer,
                {
                  opacity: fadeAnim,
                  transform: [{ translateY: slideAnim }],
                },
              ]}
            >
              <Animated.Image
                source={require("../../assets/Retail_Billing.jpg")}
                style={[
                  styles.logo,
                  { transform: [{ scale: logoScale }] },
                ]}
                resizeMode="contain"
              />
              <Text style={styles.appTitle}>Retail Billing</Text>
              <Text style={styles.appSubtitle}>Your Complete Business Solution</Text>
            </Animated.View>
          </LinearGradient>

          <Animated.View
            style={[
              styles.loginCard,
              {
                opacity: fadeAnim,
                transform: [{ translateY: slideAnim }, { scale: scaleAnim }],
              },
            ]}
          >
            <View style={styles.formContent}>
              <Text style={styles.loginTitle}>Welcome Back!</Text>
              <Text style={styles.loginSubtitle}>Log in to continue</Text>

              <View style={styles.inputWrapper}>
                <View style={[
                  styles.inputContainer,
                  usernameFocused && styles.inputContainerFocused,
                ]}>
                  <Ionicons
                    name="person-outline"
                    size={20}
                    color={usernameFocused ? "#c6040a" : "#999"}
                    style={styles.inputIcon}
                  />
                  <TextInput
                    ref={usernameInputRef}
                    style={styles.input}
                    placeholder="Username"
                    placeholderTextColor="#999"
                    value={username}
                    onChangeText={setUsername}
                    onFocus={() => {
                      setUsernameFocused(true);
                      setTimeout(() => {
                        scrollViewRef.current?.scrollTo({ y: height * 0.25, animated: true });
                      }, 100);
                    }}
                    onBlur={() => setUsernameFocused(false)}
                    autoCapitalize="none"
                    returnKeyType="next"
                    onSubmitEditing={() => passwordInputRef.current?.focus()}
                  />
                </View>
              </View>

              <View style={styles.inputWrapper}>
                <View style={[
                  styles.inputContainer,
                  passwordFocused && styles.inputContainerFocused,
                ]}>
                  <Ionicons
                    name="lock-closed-outline"
                    size={20}
                    color={passwordFocused ? "#c6040a" : "#999"}
                    style={styles.inputIcon}
                  />
                  <TextInput
                    ref={passwordInputRef}
                    style={styles.passwordInput}
                    placeholder="Password"
                    placeholderTextColor="#999"
                    value={password}
                    onChangeText={setPassword}
                    onFocus={() => {
                      setPasswordFocused(true);
                      setTimeout(() => {
                        scrollViewRef.current?.scrollToEnd({ animated: true });
                      }, 100);
                    }}
                    onBlur={() => setPasswordFocused(false)}
                    secureTextEntry={!showPassword}
                    returnKeyType="done"
                    onSubmitEditing={handleLogin}
                  />
                  <TouchableOpacity
                    onPress={() => setShowPassword(!showPassword)}
                    style={styles.eyeIcon}
                  >
                    <Ionicons
                      name={showPassword ? "eye-off" : "eye"}
                      size={20}
                      color={passwordFocused ? "#c6040a" : "#999"}
                    />
                  </TouchableOpacity>
                </View>
              </View>

              <AuthPrimaryButton
                label="LOGIN"
                onPress={handleLogin}
                loading={isLoading}
                disabled={isLoginDisabled}
              />

              <View style={styles.bottomLinksContainer}>
                <TouchableOpacity
                  onPress={() => setShowForgotModal(true)}
                  style={styles.forgotPasswordContainer}
                >
                  <Text style={styles.forgotPassword}>Forgot Password?</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => router.push("/Authentication/SignUp")}
                  style={styles.signUpLink}
                >
                  <Text style={styles.signUpText}>Sign Up</Text>
                </TouchableOpacity>
              </View>
            </View>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>

      <ForgetPass
        visible={showForgotModal}
        onClose={() => setShowForgotModal(false)}
      />

      <OTPModal
        visible={showOTPModal}
        onClose={() => {
          setShowOTPModal(false);
          setPendingCredentials(null);
          setUserEmail("");
        }}
        onVerify={handleOTPVerify}
        onResend={handleOTPResend}
        email={userEmail}
      />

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
          <Pressable style={styles.alertContent}>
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
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1, // Crucial: Enables the content to fill the screen
  },
  backgroundGradient: {
    height: height * 0.45, // Fixed height for header
    width: "100%",
    justifyContent: "center",
    alignItems: "center",
    position: "relative",
    overflow: "hidden",
  },
  decorativeCircle1: {
    position: "absolute",
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    top: -50,
    right: -50,
  },
  decorativeCircle2: {
    position: "absolute",
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    bottom: -30,
    left: -30,
  },
  logoContainer: {
    alignItems: "center",
    justifyContent: "center",
    zIndex: 1,
  },
  logo: {
    width: 150,
    height: 150,
    marginBottom: 16,
    borderRadius: 60,
    backgroundColor: "#fff",
    padding: 10,
  },
  appTitle: {
    fontSize: 28,
    fontWeight: "800",
    color: "#fff",
    marginBottom: 4,
    textShadowColor: "rgba(0, 0, 0, 0.2)",
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  appSubtitle: {
    fontSize: 14,
    color: "rgba(255, 255, 255, 0.9)",
    fontWeight: "400",
  },
  loginCard: {
    backgroundColor: "#fff",
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    marginTop: -20, // Negative margin to create overlap effect
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 20,
    flex: 1,
    minHeight: 400,
  },
  formContent: {
    padding: 24,
    paddingTop: 32,
    paddingBottom: 20,
  },
  loginTitle: {
    fontSize: 28,
    fontWeight: "800",
    marginBottom: 8,
    textAlign: "center",
    color: "#1a1a1a",
  },
  loginSubtitle: {
    fontSize: 14,
    color: "#666",
    textAlign: "center",
    marginBottom: 32,
  },
  inputWrapper: {
    marginBottom: 20,
    zIndex: 1,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    height: 56,
    borderWidth: 2,
    borderColor: "#E0E0E0",
    borderRadius: 12,
    paddingHorizontal: 16,
    backgroundColor: "#fff",
    zIndex: 10,
  },
  inputContainerFocused: {
    borderColor: "#c6040a",
    backgroundColor: "#fff",
    shadowColor: "#c6040a",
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
    color: "#1a1a1a",
    paddingVertical: 0,
    paddingHorizontal: 0,
    height: "100%",
  },
  passwordInput: {
    flex: 1,
    fontSize: 16,
    color: "#1a1a1a",
    paddingVertical: 0,
    paddingHorizontal: 0,
    height: "100%",
  },
  eyeIcon: {
    padding: 4,
  },
  bottomLinksContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 16,
    marginBottom: 8,
    paddingHorizontal: 4,
  },
  forgotPasswordContainer: {
    flex: 1,
    alignItems: "flex-start",
  },
  forgotPassword: {
    color: "#c6040a",
    fontSize: 14,
    fontWeight: "600",
  },
  signUpLink: {
    flex: 1,
    alignItems: "flex-end",
  },
  signUpText: {
    fontSize: 14,
    color: "#c6040a",
    fontWeight: "700",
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

export default LogIn;