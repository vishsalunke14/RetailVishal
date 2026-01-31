import React, { useState, useEffect, useRef } from "react";
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  Animated,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import Ionicons from "@expo/vector-icons/Ionicons";
import { getApiBase } from "../../config/api";
import { useCountdown } from "./hooks/useCountdown";
import { useAppAlert } from "@/components/App_Components/AppAlertProvider";

interface ForgetPassProps {
  visible: boolean;
  onClose: () => void;
}

const ForgetPass: React.FC<ForgetPassProps> = ({ visible, onClose }) => {
  const { showAlert } = useAppAlert();
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [emailFocused, setEmailFocused] = useState(false);
  const emailInputRef = useRef<TextInput | null>(null);
  const { seconds, isActive, start: startCountdown, formatted } = useCountdown(60);
  
  const slideAnim = useRef(new Animated.Value(300)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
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
      ]).start();
    } else {
      slideAnim.setValue(300);
      fadeAnim.setValue(0);
    }
  }, [visible]);

  useEffect(() => {
    if (visible && emailInputRef.current) {
      const id = setTimeout(() => emailInputRef.current?.focus?.(), 100);
      return () => clearTimeout(id);
    }
  }, [visible]);

  const validateEmail = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const handleSendResetLink = async () => {
    if (!email.trim()) {
      showAlert({
        type: 'error',
        title: 'Error',
        message: 'Please enter your email address',
      });
      return;
    }

    if (!validateEmail(email.trim())) {
      showAlert({
        type: 'error',
        title: 'Error',
        message: 'Please enter a valid email address',
      });
      return;
    }

    setIsLoading(true);
    
    try {
      const API_BASE = getApiBase();
      const response = await fetch(`${API_BASE}/api/v1/auth/forgot-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      });
      
      if (response.ok) {
        showAlert({
          type: 'success',
          title: 'Success',
          message: `Password reset link has been sent to ${email.trim().toLowerCase()}. Please check your email.`,
          primaryLabel: 'OK',
          onPrimaryPress: () => onClose(),
        });
        startCountdown(60);
      } else {
        const errorText = await response.text();
        if (response.status === 404) {
          showAlert({
            type: 'error',
            title: 'Error',
            message: 'No account found with this email address. Please check your email or create a new account.',
          });
        } else {
          showAlert({
            type: 'error',
            title: 'Error',
            message: errorText || `Failed to send reset link. Status: ${response.status}`,
          });
        }
      }
    } catch (err) {
      showAlert({
        type: 'error',
        title: 'Connection Error',
        message: 'Unable to connect to the server. Please check your internet connection and try again.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (!visible) return null;

  return (
    <Modal visible={visible} transparent animationType="fade">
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
              transform: [{ translateY: slideAnim }],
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
                <Ionicons name="lock-closed" size={48} color="#fff" />
              </View>
              <Text style={styles.title}>Forgot Password?</Text>
              <Text style={styles.subtitle}>
                No worries! Enter your email and we'll send you a reset link.
              </Text>
            </LinearGradient>
          </View>

          <View style={styles.formContainer}>
            <View style={styles.inputWrapper}>
              <View style={[
                styles.inputContainer,
                emailFocused && styles.inputContainerFocused,
              ]}>
                <Ionicons
                  name="mail-outline"
                  size={20}
                  color={emailFocused ? "#c6040a" : "#999"}
                  style={styles.inputIcon}
                />
                <TextInput
                  ref={emailInputRef}
                  style={styles.input}
                  placeholder="Enter your email"
                  placeholderTextColor="#999"
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="email"
                  onFocus={() => setEmailFocused(true)}
                  onBlur={() => setEmailFocused(false)}
                  returnKeyType="done"
                  onSubmitEditing={handleSendResetLink}
                />
              </View>
            </View>

            <TouchableOpacity
              style={[
                styles.sendButton,
                (isActive || isLoading) && styles.sendButtonDisabled,
              ]}
              onPress={handleSendResetLink}
              disabled={isActive || isLoading}
              activeOpacity={0.8}
            >
              {isLoading ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <Text style={styles.sendButtonText}>
                  {isActive
                    ? `Resend in ${formatted}`
                    : "Send Reset Link"}
                </Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity onPress={onClose} style={styles.backToLoginBtn}>
              <Ionicons name="arrow-back" size={16} color="#c6040a" />
              <Text style={styles.backToLog}>Back to login</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
  },
  modalContent: {
    backgroundColor: "#fff",
    borderRadius: 24,
    width: "90%",
    maxWidth: 400,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 20,
  },
  header: {
    overflow: 'hidden',
  },
  headerGradient: {
    padding: 24,
    alignItems: "center",
    paddingBottom: 32,
  },
  closeButton: {
    position: 'absolute',
    top: 16,
    right: 16,
    padding: 8,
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
    marginTop: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: "800",
    color: "#fff",
    marginBottom: 8,
    textAlign: "center",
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
    backgroundColor: "#FAFAFA",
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
    height: '100%',
  },
  sendButton: {
    backgroundColor: "#c6040a",
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 20,
    marginBottom: 16,
    alignItems: "center",
    shadowColor: "#c6040a",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  sendButtonDisabled: {
    backgroundColor: "#ccc",
    shadowOpacity: 0,
    elevation: 0,
  },
  sendButtonText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 16,
    letterSpacing: 0.5,
  },
  backToLoginBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 8,
  },
  backToLog: {
    color: "#c6040a",
    fontWeight: "600",
    fontSize: 14,
    marginLeft: 6,
  },
});

export default ForgetPass;
