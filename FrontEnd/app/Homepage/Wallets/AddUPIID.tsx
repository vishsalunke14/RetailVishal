import React, { useState } from "react";
import { StyleSheet, View, Text, TouchableOpacity, ScrollView, TextInput } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import WalletHeader from "./components/WalletHeader";
import WalletFooterButton from "./components/WalletFooterButton";
import { useAppAlert } from "@/components/App_Components/AppAlertProvider";

const AddUPIID: React.FC = () => {
  const { showAlert } = useAppAlert();
  const params = useLocalSearchParams();
  const loanAmount = params.amount ? parseFloat(params.amount as string) : 1450;
  const [totalAmount, setTotalAmount] = useState(loanAmount);
  const [upiId, setUpiId] = useState("");
  const [isVerified, setIsVerified] = useState(false);

  const handleVerify = () => {
    if (!upiId.trim()) {
      showAlert({
        type: 'error',
        title: 'Error',
        message: 'Please enter your UPI ID',
      });
      return;
    }
    // Basic UPI ID validation (format: name@paytm, name@phonepe, etc.)
    const upiPattern = /^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}$/;
    if (upiPattern.test(upiId.trim())) {
      setIsVerified(true);
      showAlert({
        type: 'success',
        title: 'Success',
        message: 'UPI ID verified successfully',
      });
    } else {
      showAlert({
        type: 'error',
        title: 'Invalid UPI ID',
        message: 'Please enter a valid UPI ID (e.g., name@paytm)',
      });
    }
  };

  const handlePayment = () => {
    if (!isVerified) {
      showAlert({
        type: 'error',
        title: 'Error',
        message: 'Please verify your UPI ID first',
      });
      return;
    }
    // Handle payment logic here
    console.log("Processing payment with UPI ID:", upiId);
    showAlert({
      type: 'info',
      title: 'Payment',
      message: `Payment of ₹${totalAmount.toLocaleString("en-IN")} will be processed`,
    });
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <WalletHeader
        title="Add UPI ID"
        onBack={() => {
          if (router.canGoBack()) {
            router.back();
          }
        }}
      />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Radio Button Section */}
        <View style={styles.radioSection}>
          <View style={styles.radioButtonContainer}>
            <View style={[styles.radioButton, styles.radioButtonSelected]}>
              <View style={styles.radioButtonInner} />
            </View>
            <Text style={styles.radioButtonText}>Add new UPI ID</Text>
          </View>
          <TouchableOpacity onPress={() => showAlert({
            type: 'info',
            title: 'Help',
            message: 'Your UPI ID is usually in the format: name@paytm, name@phonepe, etc.',
          })}>
            <Text style={styles.howToFindLink}>How to find?</Text>
          </TouchableOpacity>
        </View>

        {/* UPI ID Input Section */}
        <View style={styles.inputSection}>
          <Text style={styles.inputLabel}>UPI ID</Text>
          <View style={styles.inputRow}>
            <TextInput
              style={styles.inputField}
              placeholder="Enter your UPI ID"
              placeholderTextColor="#999"
              value={upiId}
              onChangeText={(text) => {
                setUpiId(text);
                setIsVerified(false);
              }}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
            />
            <TouchableOpacity
              style={[styles.verifyButton, isVerified && styles.verifyButtonVerified]}
              onPress={handleVerify}
              activeOpacity={0.7}
            >
              <Text style={styles.verifyButtonText}>
                {isVerified ? "Verified" : "Verify"}
              </Text>
            </TouchableOpacity>
          </View>
          {isVerified && (
            <View style={styles.verifiedBadge}>
              <Ionicons name="checkmark-circle" size={16} color="#4CAF50" />
              <Text style={styles.verifiedText}>UPI ID verified</Text>
            </View>
          )}
        </View>
      </ScrollView>

      {/* Pay Button */}
      <View style={styles.footer}>
        <WalletFooterButton
          label={`Pay ₹${totalAmount.toLocaleString("en-IN")}`}
          disabled={!isVerified}
          onPress={handlePayment}
        />
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#d3e4f4",
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 100,
  },
  radioSection: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 24,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#F0F0F0",
  },
  radioButtonContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  radioButton: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: "#c6040a",
    justifyContent: "center",
    alignItems: "center",
  },
  radioButtonSelected: {
    borderColor: "#c6040a",
  },
  radioButtonInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#c6040a",
  },
  radioButtonText: {
    fontSize: 16,
    color: "#000",
  },
  howToFindLink: {
    fontSize: 14,
    color: "#c6040a",
    fontWeight: "500",
  },
  inputSection: {
    marginTop: 8,
  },
  inputLabel: {
    fontSize: 14,
    color: "#333",
    fontWeight: "500",
    marginBottom: 8,
  },
  inputRow: {
    flexDirection: "row",
    gap: 12,
    alignItems: "center",
  },
  inputField: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#E0E0E0",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 16,
    color: "#000",
    backgroundColor: "#fff",
  },
  verifyButton: {
    backgroundColor: "#c6040a",
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  verifyButtonVerified: {
    backgroundColor: "#4CAF50",
  },
  verifyButtonText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "600",
  },
  verifiedBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 8,
  },
  verifiedText: {
    fontSize: 12,
    color: "#4CAF50",
    fontWeight: "500",
  },
  footer: {
    padding: 16,
    backgroundColor: "#fff",
    borderTopWidth: 1,
    borderTopColor: "#E0E0E0",
  },
});

export default AddUPIID;

