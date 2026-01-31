import React, { useState } from "react";
import { StyleSheet, View, Text, TouchableOpacity, ScrollView, Image } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import WalletHeader from "./components/WalletHeader";
import WalletFooterButton from "./components/WalletFooterButton";

const NetBanking: React.FC = () => {
  const params = useLocalSearchParams();
  const loanAmount = params.amount ? parseFloat(params.amount as string) : 1450;
  const [totalAmount, setTotalAmount] = useState(loanAmount);
  const [selectedBank, setSelectedBank] = useState<string | null>(null);
  const [imageErrors, setImageErrors] = useState<{ [key: string]: boolean }>({});

  // Bank data with logos - using PNG versions for better compatibility
  const banks = [
    {
      name: "State Bank of India",
      logo: "https://logos-world.net/wp-content/uploads/2021/02/SBI-Logo.png",
    },
    {
      name: "HDFC Bank",
      logo: "https://logos-world.net/wp-content/uploads/2021/02/HDFC-Bank-Logo.png",
    },
    {
      name: "ICICI Bank",
      logo: "https://logos-world.net/wp-content/uploads/2021/02/ICICI-Bank-Logo.png",
    },
    {
      name: "Kotak Mahindra Bank",
      logo: "https://logos-world.net/wp-content/uploads/2021/02/Kotak-Mahindra-Bank-Logo.png",
    },
    {
      name: "Axis Bank",
      logo: "https://logos-world.net/wp-content/uploads/2021/02/Axis-Bank-Logo.png",
    },
    {
      name: "Federal Bank",
      logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/8/8e/Federal_Bank_logo.svg/200px-Federal_Bank_logo.svg.png",
    },
    {
      name: "Indian Overseas Bank",
      logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/8/8f/Indian_Bank_logo.svg/200px-Indian_Bank_logo.svg.png",
    },
    {
      name: "Punjab National Bank",
      logo: "https://logos-world.net/wp-content/uploads/2021/02/Punjab-National-Bank-PNB-Logo.png",
    },
    {
      name: "Bank of Baroda",
      logo: "https://logos-world.net/wp-content/uploads/2021/02/Bank-of-Baroda-Logo.png",
    },
    {
      name: "Canara Bank",
      logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/d/dd/Canara_Bank_logo.svg/200px-Canara_Bank_logo.svg.png",
    },
  ];

  const handlePayment = () => {
    if (!selectedBank) {
      return;
    }
    // Handle payment logic here
    console.log("Processing payment with bank:", selectedBank);
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <WalletHeader
        title="Net Banking"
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
        {/* Bank List */}
        {banks.map((bank, index) => (
          <TouchableOpacity
            key={index}
            style={styles.bankItem}
            onPress={() => setSelectedBank(bank.name)}
            activeOpacity={0.7}
          >
            <View style={styles.bankItemLeft}>
              <View
                style={[
                  styles.radioButton,
                  selectedBank === bank.name && styles.radioButtonSelected,
                ]}
              >
                {selectedBank === bank.name && (
                  <View style={styles.radioButtonInner} />
                )}
              </View>
              <Text style={styles.bankName}>{bank.name}</Text>
            </View>
            <View style={styles.bankLogoContainer}>
              {bank.logo && !imageErrors[bank.name] ? (
                <Image
                  source={{ uri: bank.logo }}
                  style={styles.bankLogo}
                  resizeMode="contain"
                  onError={() => {
                    setImageErrors((prev) => ({ ...prev, [bank.name]: true }));
                  }}
                />
              ) : (
                <Ionicons name="business" size={32} color="#999" />
              )}
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Pay Button */}
      <View style={styles.footer}>
        <WalletFooterButton
          label={`Pay ₹${totalAmount.toLocaleString("en-IN")}`}
          disabled={!selectedBank}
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
  bankItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 16,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#F0F0F0",
  },
  bankItemLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flex: 1,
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
  bankName: {
    fontSize: 16,
    color: "#000",
    fontWeight: "500",
  },
  bankLogoContainer: {
    width: 50,
    height: 50,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#F5F5F5",
    borderRadius: 8,
  },
  bankLogo: {
    width: 40,
    height: 40,
  },
  footer: {
    padding: 16,
    backgroundColor: "#fff",
    borderTopWidth: 1,
    borderTopColor: "#E0E0E0",
  },
});

export default NetBanking;

