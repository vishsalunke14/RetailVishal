import React, { useEffect, useRef } from "react";
import { View, Text, StyleSheet, Modal, TouchableOpacity, Animated, Easing } from "react-native";
import { Ionicons } from "@expo/vector-icons";

interface ComingSoonModalProps {
  visible: boolean;
  onClose: () => void;
  message?: string;
}

const ComingSoonModal: React.FC<ComingSoonModalProps> = ({
  visible,
  onClose,
  message = "This feature will be available shortly.",
}) => {
  const animScale = useRef(new Animated.Value(0.9)).current;
  const animOpacity = useRef(new Animated.Value(0)).current;
  const tick = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      animScale.setValue(0.9);
      animOpacity.setValue(0);
      Animated.parallel([
        Animated.timing(animOpacity, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
          easing: Easing.out(Easing.cubic),
        }),
        Animated.spring(animScale, { toValue: 1, useNativeDriver: true }),
      ]).start();

      tick.setValue(0);
      pulse.setValue(0);
      Animated.loop(
        Animated.sequence([
          Animated.timing(tick, {
            toValue: 1,
            duration: 350,
            easing: Easing.inOut(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(tick, {
            toValue: 0,
            duration: 350,
            easing: Easing.inOut(Easing.quad),
            useNativeDriver: true,
          }),
        ])
      ).start();
      Animated.loop(
        Animated.timing(pulse, {
          toValue: 1,
          duration: 1200,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        })
      ).start();
    }
  }, [visible]);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Animated.View
          style={[
            styles.modalCard,
            { opacity: animOpacity, transform: [{ scale: animScale }] },
          ]}
        >
          <View style={styles.badge}>
            <Animated.View
              style={[
                styles.pulseRing,
                {
                  opacity: pulse.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.5, 0],
                  }),
                  transform: [
                    {
                      scale: pulse.interpolate({
                        inputRange: [0, 1],
                        outputRange: [1, 1.8],
                      }),
                    },
                  ],
                },
              ]}
            />
            <Animated.View
              style={{
                transform: [
                  {
                    rotate: tick.interpolate({
                      inputRange: [0, 1],
                      outputRange: ["-15deg", "15deg"],
                    }),
                  },
                ],
              }}
            >
              <Ionicons name="time" size={22} color="#fff" />
            </Animated.View>
          </View>
          <Text style={styles.modalTitle}>Coming Soon</Text>
          <Text style={styles.modalMessage}>{message}</Text>
          <TouchableOpacity style={styles.primaryBtn} onPress={onClose}>
            <Text style={styles.primaryBtnText}>OK</Text>
          </TouchableOpacity>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.35)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalCard: {
    width: "78%",
    backgroundColor: "#fff",
    borderRadius: 14,
    paddingVertical: 18,
    paddingHorizontal: 16,
    alignItems: "center",
  },
  badge: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: "#c6040a",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  pulseRing: {
    position: "absolute",
    width: 46,
    height: 46,
    borderRadius: 23,
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.8)",
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#000",
    marginTop: 4,
  },
  modalMessage: {
    fontSize: 13,
    color: "#444",
    textAlign: "center",
    marginTop: 6,
  },
  primaryBtn: {
    marginTop: 14,
    backgroundColor: "#1e88e5",
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 20,
  },
  primaryBtnText: {
    color: "#fff",
    fontWeight: "700",
  },
});

export default ComingSoonModal;

