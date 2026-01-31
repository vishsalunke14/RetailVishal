import React, { useEffect, useRef, useState } from "react";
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
import { validatePassword, passwordRules } from "./utils/passwordRules";
import AuthPrimaryButton from "./components/AuthPrimaryButton";
import { useAppAlert } from "@/components/App_Components/AppAlertProvider";

interface ConfirmPasswordProps {
  visible: boolean;
  onClose: () => void;
  onConfirm: (newPassword: string) => void;
}

const ConfirmPassword: React.FC<ConfirmPasswordProps> = ({ visible, onClose, onConfirm }) => {
  const { showAlert } = useAppAlert();
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showRules, setShowRules] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [newPassFocused, setNewPassFocused] = useState(false);
  const [confirmPassFocused, setConfirmPassFocused] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const newPassRef = useRef<TextInput | null>(null);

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
      setNewPassword("");
      setConfirmPassword("");
      setShowRules(false);
    }
  }, [visible]);

  useEffect(() => {
    if (visible && newPassRef.current) {
      const id = setTimeout(() => newPassRef.current?.focus?.(), 100);
      return () => clearTimeout(id);
    }
  }, [visible]);

  const handleConfirm = async () => {
    if (!newPassword || !confirmPassword) {
      showAlert({
        type: 'error',
        title: 'Error',
        message: 'Please fill both password fields',
      });
      return;
    }
    
    if (newPassword !== confirmPassword) {
      showAlert({
        type: 'error',
        title: 'Error',
        message: 'Passwords do not match. Please make sure both passwords are the same.',
      });
      return;
    }
    
    if (!validatePassword(newPassword)) {
      setShowRules(true);
      showAlert({
        type: 'error',
        title: 'Password Requirements',
        message: 'Please ensure your password meets all the requirements listed below.',
      });
      return;
    }
    
    setIsSubmitting(true);
    
    // Simulate a brief delay for better UX
    await new Promise(resolve => setTimeout(resolve, 300));
    
    const passwordToConfirm = newPassword;
    
    setNewPassword("");
    setConfirmPassword("");
    setShowRules(false);
    
    onConfirm(passwordToConfirm);
    setIsSubmitting(false);
  };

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
                <Ionicons name="key" size={48} color="#fff" />
              </View>
              <Text style={styles.title}>Set New Password</Text>
              <Text style={styles.subtitle}>
                Create a strong password to secure your account
              </Text>
            </LinearGradient>
          </View>

          <View style={styles.formContainer}>
            {/* New Password */}
            <View style={styles.inputWrapper}>
              <Text style={styles.label}>New Password</Text>
              <View style={[
                styles.inputContainer,
                newPassFocused && styles.inputContainerFocused,
              ]}>
                <Ionicons
                  name="lock-closed-outline"
                  size={20}
                  color={newPassFocused ? "#c6040a" : "#999"}
                  style={styles.inputIcon}
                />
                <TextInput
                  ref={newPassRef}
                  style={styles.input}
                  placeholder="Enter new password"
                  placeholderTextColor="#999"
                  value={newPassword}
                  onChangeText={(text) => {
                    setNewPassword(text);
                    if (text.length > 0) {
                      setShowRules(true);
                    }
                  }}
                  secureTextEntry={!showNewPassword}
                  onFocus={() => setNewPassFocused(true)}
                  onBlur={() => setNewPassFocused(false)}
                  autoCapitalize="none"
                  autoCorrect={false}
                  returnKeyType="next"
                  blurOnSubmit={false}
                />
                <TouchableOpacity
                  onPress={() => setShowNewPassword(!showNewPassword)}
                  style={styles.eyeIcon}
                >
                  <Ionicons
                    name={showNewPassword ? "eye-off" : "eye"}
                    size={20}
                    color={newPassFocused ? "#c6040a" : "#999"}
                  />
                </TouchableOpacity>
              </View>
            </View>

            {/* Confirm Password */}
            <View style={styles.inputWrapper}>
              <Text style={styles.label}>Confirm Password</Text>
              <View style={[
                styles.inputContainer,
                confirmPassFocused && styles.inputContainerFocused,
                newPassword !== confirmPassword && confirmPassword.length > 0 && styles.inputContainerError,
              ]}>
                <Ionicons
                  name="lock-closed-outline"
                  size={20}
                  color={confirmPassFocused ? "#c6040a" : "#999"}
                  style={styles.inputIcon}
                />
                  <TextInput
                    style={styles.input}
                    placeholder="Confirm new password"
                    placeholderTextColor="#999"
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                    secureTextEntry={!showConfirmPassword}
                    onFocus={() => setConfirmPassFocused(true)}
                    onBlur={() => setConfirmPassFocused(false)}
                    autoCapitalize="none"
                    autoCorrect={false}
                    returnKeyType="done"
                    onSubmitEditing={handleConfirm}
                  />
                <TouchableOpacity
                  onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                  style={styles.eyeIcon}
                >
                  <Ionicons
                    name={showConfirmPassword ? "eye-off" : "eye"}
                    size={20}
                    color={confirmPassFocused ? "#c6040a" : "#999"}
                  />
                </TouchableOpacity>
              </View>
              {newPassword !== confirmPassword && confirmPassword.length > 0 && (
                <Text style={styles.errorText}>Passwords do not match</Text>
              )}
            </View>

            {/* Password Rules */}
            {showRules && (
              <View style={styles.rulesBox}>
                <Text style={styles.rulesTitle}>Password Requirements:</Text>
                {passwordRules.map((rule, idx) => (
                  <View key={idx} style={styles.ruleItem}>
                    <Ionicons
                      name={rule.test(newPassword) ? "checkmark-circle" : "ellipse-outline"}
                      size={18}
                      color={rule.test(newPassword) ? "#4CAF50" : "#999"}
                      style={styles.ruleIcon}
                    />
                    <Text style={[
                      styles.ruleText,
                      rule.test(newPassword) && styles.ruleSatisfied
                    ]}>
                      {rule.rule}
                    </Text>
                  </View>
                ))}
              </View>
            )}

            <AuthPrimaryButton
              label="Confirm Password"
              onPress={handleConfirm}
              loading={isSubmitting}
              disabled={isSubmitting}
            />

            <TouchableOpacity onPress={onClose} style={styles.backBtn}>
              <Ionicons name="arrow-back" size={16} color="#c6040a" />
              <Text style={styles.backText}>Back</Text>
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
    maxHeight: "90%",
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
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: "#333",
    marginBottom: 8,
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
  inputContainerError: {
    borderColor: "#ff4444",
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
  eyeIcon: {
    padding: 4,
    marginLeft: 8,
  },
  errorText: {
    color: "#ff4444",
    fontSize: 12,
    marginTop: 4,
    marginLeft: 4,
  },
  rulesBox: {
    backgroundColor: "#F8F9FA",
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "#E0E0E0",
  },
  rulesTitle: {
    fontWeight: "700",
    marginBottom: 12,
    color: "#1a1a1a",
    fontSize: 15,
  },
  ruleItem: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  ruleIcon: {
    marginRight: 10,
  },
  ruleText: {
    fontSize: 13,
    color: "#666",
    flex: 1,
  },
  ruleSatisfied: {
    color: "#4CAF50",
    fontWeight: "600",
  },
  backBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 8,
  },
  backText: {
    color: "#c6040a",
    fontWeight: "600",
    fontSize: 14,
    marginLeft: 6,
  },
});

export default ConfirmPassword;
