import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  Animated,
  Dimensions,
  ActivityIndicator,
  Keyboard,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import Ionicons from "@expo/vector-icons/Ionicons";
import AuthPrimaryButton from "./components/AuthPrimaryButton";
import { useCountdown } from "./hooks/useCountdown";

const { width } = Dimensions.get("window");

interface OTPModalProps {
  visible: boolean;
  onClose: () => void;
  onVerify: (otp: string) => Promise<void>;
  onResend?: () => Promise<void>;
  phoneNumber?: string;
  email?: string;
  otpLength?: number;
}

const OTPModal: React.FC<OTPModalProps> = ({
  visible,
  onClose,
  onVerify,
  onResend,
  phoneNumber,
  email,
  otpLength = 6,
}) => {
  const [otp, setOtp] = useState<string[]>(new Array(otpLength).fill(""));
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string>("");
  const [isResending, setIsResending] = useState(false);

  // Use improved hook
  const { seconds, isActive, start: startCountdown, formatted } = useCountdown(0);

  // Animation refs
  const slideAnim = useRef(new Animated.Value(300)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.8)).current;
  const shakeAnim = useRef(new Animated.Value(0)).current;
  const inputRefs = useRef<TextInput[]>([]);

  // Animation on visibility change
  useEffect(() => {
    if (visible) {
      setOtp(new Array(otpLength).fill(""));
      setError("");
      startCountdown(120); // 2 minutes countdown explicitly
      // Wait for layout/animation before focus
      setTimeout(() => inputRefs.current[0]?.focus(), 100);

      Animated.parallel([
        Animated.spring(slideAnim, {
          toValue: 0,
          tension: 50,
          friction: 8,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          tension: 50,
          friction: 7,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      slideAnim.setValue(300);
      fadeAnim.setValue(0);
      scaleAnim.setValue(0.8);
      shakeAnim.setValue(0);
      Keyboard.dismiss();
    }
  }, [visible]);

  const handleOtpChange = (text: string, index: number) => {
    // Only allow digits
    const numericText = text.replace(/[^0-9]/g, "");

    if (numericText.length > 1) {
      // Handle paste scenario
      const pastedOtp = numericText.slice(0, otpLength);
      const newOtp = [...otp];
      pastedOtp.split("").forEach((char, i) => {
        if (index + i < otpLength) {
          newOtp[index + i] = char;
        }
      });
      setOtp(newOtp);

      // Focus on the last filled input or next empty
      const nextIndex = Math.min(index + pastedOtp.length, otpLength - 1);
      inputRefs.current[nextIndex]?.focus();
    } else {
      const newOtp = [...otp];
      newOtp[index] = numericText;
      setOtp(newOtp);
      setError("");

      // Auto-focus next input
      if (numericText && index < otpLength - 1) {
        inputRefs.current[index + 1]?.focus();
      }
    }

    // Auto-verify when all fields are filled
    const updatedOtp = numericText.length > 1
      ? numericText.slice(0, otpLength).split("")
      : [...otp.slice(0, index), numericText, ...otp.slice(index + 1)];

    if (updatedOtp.every((digit) => digit !== "") && updatedOtp.length === otpLength) {
      handleVerify(updatedOtp.join(""));
    }
  };

  const handleKeyPress = (key: string, index: number) => {
    if (key === "Backspace" && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleVerify = async (otpValue?: string) => {
    const otpString = otpValue || otp.join("");

    if (otpString.length !== otpLength) {
      setError(`Please enter all ${otpLength} digits`);
      shakeAnimation();
      return;
    }

    setIsLoading(true);
    setError("");

    try {
      await onVerify(otpString);
      // Success - modal will be closed by parent
    } catch (err: any) {
      setError(err?.message || "Invalid OTP. Please try again.");
      shakeAnimation();
      // Clear OTP on error
      setOtp(new Array(otpLength).fill(""));
      inputRefs.current[0]?.focus();
    } finally {
      setIsLoading(false);
    }
  };

  const handleResend = async () => {
    if (isActive || isResending) return;

    setIsResending(true);
    setError("");
    setOtp(new Array(otpLength).fill(""));
    startCountdown(120);

    try {
      if (onResend) {
        await onResend();
      }
      inputRefs.current[0]?.focus();
    } catch (err: any) {
      setError(err?.message || "Failed to resend OTP. Please try again.");
    } finally {
      setIsResending(false);
    }
  };

  const shakeAnimation = () => {
    shakeAnim.setValue(0);
    Animated.sequence([
      Animated.timing(shakeAnim, {
        toValue: 10,
        duration: 50,
        useNativeDriver: true,
      }),
      Animated.timing(shakeAnim, {
        toValue: -10,
        duration: 50,
        useNativeDriver: true,
      }),
      Animated.timing(shakeAnim, {
        toValue: 10,
        duration: 50,
        useNativeDriver: true,
      }),
      Animated.timing(shakeAnim, {
        toValue: 0,
        duration: 50,
        useNativeDriver: true,
      }),
    ]).start();
  };

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <SafeAreaView style={styles.overlay}>
        <Animated.View
          style={[
            styles.modalBackdrop,
            {
              opacity: fadeAnim,
            },
          ]}
        >
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            activeOpacity={1}
            onPress={onClose}
          />
        </Animated.View>

        <Animated.View
          style={[
            styles.modalContent,
            {
              transform: [
                { translateY: slideAnim },
                { scale: scaleAnim },
                { translateX: shakeAnim },
              ],
            },
          ]}
        >
          <View style={styles.header}>
            <LinearGradient
              colors={["#c6040a", "#e63946"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.headerGradient}
            >
              <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                <Ionicons name="close" size={24} color="#fff" />
              </TouchableOpacity>

              <View style={styles.iconContainer}>
                <Ionicons name="shield-checkmark" size={48} color="#fff" />
              </View>

              <Text style={styles.title}>Verify OTP</Text>
              <Text style={styles.subtitle}>
                {phoneNumber
                  ? `Enter the OTP sent to ${phoneNumber}`
                  : email
                    ? `Enter the OTP sent to ${email}`
                    : "Enter the OTP sent to your registered contact"}
              </Text>
            </LinearGradient>
          </View>

          <View style={styles.formContainer}>
            <View style={styles.otpContainer}>
              {otp.map((digit, index) => (
                <Animated.View
                  key={index}
                  style={[
                    styles.otpInputWrapper,
                    digit && styles.otpInputFilled,
                    error && styles.otpInputError,
                  ]}
                >
                  <TextInput
                    ref={(ref) => {
                      if (ref) inputRefs.current[index] = ref;
                    }}
                    style={styles.otpInput}
                    value={digit}
                    onChangeText={(text) => handleOtpChange(text, index)}
                    onKeyPress={({ nativeEvent }) =>
                      handleKeyPress(nativeEvent.key, index)
                    }
                    keyboardType="number-pad"
                    maxLength={1}
                    selectTextOnFocus
                    editable={!isLoading}
                  />
                </Animated.View>
              ))}
            </View>

            {error ? (
              <Animated.View style={styles.errorContainer}>
                <Ionicons name="alert-circle" size={16} color="#c6040a" />
                <Text style={styles.errorText}>{error}</Text>
              </Animated.View>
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
          </View>
        </Animated.View>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0, 0, 0, 0.6)",
  },
  modalContent: {
    width: width * 0.9,
    maxWidth: 400,
    backgroundColor: "#fff",
    borderRadius: 20,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 10,
    },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
  header: {
    overflow: "hidden",
  },
  headerGradient: {
    padding: 24,
    paddingTop: 16,
    alignItems: "center",
  },
  closeButton: {
    position: "absolute",
    top: 16,
    right: 16,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 1,
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
    marginTop: 8,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#fff",
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: "rgba(255, 255, 255, 0.9)",
    textAlign: "center",
    paddingHorizontal: 20,
    lineHeight: 20,
  },
  formContainer: {
    padding: 24,
  },
  otpContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 20,
    paddingHorizontal: 8,
  },
  otpInputWrapper: {
    width: (width * 0.9 - 80) / 6,
    maxWidth: 50,
    height: 56,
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
    borderWidth: 2,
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
    marginBottom: 16,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: "#fff5f5",
    borderRadius: 8,
  },
  errorText: {
    color: "#c6040a",
    fontSize: 13,
    marginLeft: 6,
    fontWeight: "500",
  },
  verifyButton: {
    backgroundColor: "#c6040a",
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
    shadowColor: "#c6040a",
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  verifyButtonDisabled: {
    opacity: 0.6,
  },
  verifyButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
  },
  resendContainer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    flexWrap: "wrap",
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

export default OTPModal;

