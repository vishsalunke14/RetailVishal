import React from "react";
import { Modal, View, Text, TouchableOpacity, StyleSheet, Platform } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAppAlert } from "@/components/App_Components/AppAlertProvider";

type Props = {
  visible: boolean;
  onClose: () => void;
  onUpgrade?: () => void;
};

const PremiumUpgradeModal: React.FC<Props> = ({ visible, onClose, onUpgrade }) => {
  const { showAlert } = useAppAlert();
  const handleUpgrade = () => {
    onClose();
    if (onUpgrade) {
      onUpgrade();
      return;
    }
    if (Platform.OS === "web") {
      alert("Upgrade functionality coming soon!");
    } else {
      showAlert({
        type: 'info',
        title: 'Upgrade',
        message: 'Upgrade functionality coming soon!',
      });
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.content}>
          <View style={styles.header}>
            <Ionicons name="diamond" size={32} color="#FFD700" />
            <Text style={styles.title}>Upgrade to Premium</Text>
          </View>
          <Text style={styles.message}>
            Balance Sheet is a premium feature. Upgrade to access this functionality and unlock more advanced features.
          </Text>
          <View style={styles.actions}>
            <TouchableOpacity style={[styles.button, styles.buttonCancel]} onPress={onClose}>
              <Text style={styles.buttonTextCancel}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.button, styles.buttonUpgrade]} onPress={handleUpgrade}>
              <Text style={styles.buttonTextUpgrade}>Upgrade</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  content: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 24,
    width: "85%",
    maxWidth: 400,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
    gap: 8,
  },
  title: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#333",
  },
  message: {
    fontSize: 14,
    color: "#666",
    textAlign: "center",
    marginBottom: 24,
    lineHeight: 20,
  },
  actions: {
    flexDirection: "row",
    gap: 12,
  },
  button: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    alignItems: "center",
  },
  buttonCancel: {
    backgroundColor: "#f5f5f5",
  },
  buttonUpgrade: {
    backgroundColor: "#c6040a",
  },
  buttonTextCancel: {
    fontSize: 14,
    fontWeight: "600",
    color: "#333",
  },
  buttonTextUpgrade: {
    fontSize: 14,
    fontWeight: "600",
    color: "#fff",
  },
});

export default PremiumUpgradeModal;

