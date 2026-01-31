import React, { useState, useEffect } from "react";
import { StyleSheet, View, Text, TouchableOpacity, ScrollView, TextInput } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import WalletHeader from "./components/WalletHeader";
import WalletFooterButton from "./components/WalletFooterButton";
import { useAppAlert } from "@/components/App_Components/AppAlertProvider";

const Payment: React.FC = () => {
  const { showAlert } = useAppAlert();
  const params = useLocalSearchParams();
  const loanAmount = params.amount ? parseFloat(params.amount as string) : 1450;
  const [totalAmount, setTotalAmount] = useState(loanAmount);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState("phonepe");
  const [expandedSections, setExpandedSections] = useState({
    totalAmount: false,
    upi: true,
    card: false,
    emi: false,
    netBanking: false,
  });
  const [cardNumber, setCardNumber] = useState("");
  const [validThru, setValidThru] = useState("");
  const [cvv, setCvv] = useState("");

  // Update total amount when params change
  useEffect(() => {
    if (params.amount) {
      const amount = parseFloat(params.amount as string);
      if (!isNaN(amount)) {
        setTotalAmount(amount);
      }
    }
  }, [params.amount]);

  const toggleSection = (section: keyof typeof expandedSections) => {
    setExpandedSections((prev) => ({
      ...prev,
      [section]: !prev[section],
    }));
  };

  const handlePayment = () => {
    // Handle payment logic here
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <WalletHeader
        title="Payments"
        subtitle="Step 3 of 3"
        onBack={() => {
          if (router.canGoBack()) {
            router.back();
          }
        }}
        rightSlot={
          <View style={styles.secureBadge}>
            <Ionicons name="lock-closed" size={16} color="#c6040a" />
            <Text style={styles.secureText}>100% Secure</Text>
          </View>
        }
      />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Total Amount Section */}
        <TouchableOpacity
          style={styles.totalAmountCard}
          onPress={() => toggleSection("totalAmount")}
          activeOpacity={0.8}
        >
          <View style={styles.totalAmountContent}>
            <Text style={styles.totalAmountLabel}>Total Amount</Text>
            <Ionicons
              name={expandedSections.totalAmount ? "chevron-up" : "chevron-down"}
              size={20}
              color="#666"
            />
          </View>
          <Text style={styles.totalAmountValue}>₹{totalAmount.toLocaleString("en-IN")}</Text>
        </TouchableOpacity>

        {/* Payment Offers Section */}
        <TouchableOpacity style={styles.offersCard} activeOpacity={0.8}>
          <Text style={styles.offersText}>Claim now with payment offers</Text>
          <View style={styles.offersIcons}>
            <Ionicons name="business" size={16} color="#c6040a" />
            <View style={styles.diamondIcon}>
              <Ionicons name="diamond" size={12} color="#c6040a" />
            </View>
            <Text style={styles.offersCount}>+3</Text>
          </View>
        </TouchableOpacity>

        {/* UPI Section */}
        <View style={styles.paymentSection}>
          <TouchableOpacity
            style={styles.sectionHeader}
            onPress={() => toggleSection("upi")}
            activeOpacity={0.8}
          >
            <View style={styles.sectionHeaderLeft}>
              <Ionicons name="phone-portrait" size={24} color="#c6040a" />
              <Text style={styles.sectionTitle}>UPI</Text>
            </View>
            <Ionicons
              name={expandedSections.upi ? "chevron-up" : "chevron-down"}
              size={20}
              color="#666"
            />
          </TouchableOpacity>

          {expandedSections.upi && (
            <View style={styles.upiContent}>
              {/* PhonePe Option */}
              <TouchableOpacity
                style={styles.paymentOption}
                onPress={() => setSelectedPaymentMethod("phonepe")}
                activeOpacity={0.7}
              >
                <View style={styles.radioButtonContainer}>
                  <View
                    style={[
                      styles.radioButton,
                      selectedPaymentMethod === "phonepe" && styles.radioButtonSelected,
                    ]}
                  >
                    {selectedPaymentMethod === "phonepe" && (
                      <View style={styles.radioButtonInner} />
                    )}
                  </View>
                  <Text style={styles.paymentOptionText}>PhonePe</Text>
                </View>
                <View style={styles.phonepeLogo}>
                  <View style={styles.phonepeIcon} />
                </View>
              </TouchableOpacity>

              {/* Pay Button */}
              <TouchableOpacity
                style={styles.payButton}
                onPress={handlePayment}
                activeOpacity={0.8}
              >
                <Text style={styles.payButtonText}>Pay ₹{totalAmount.toLocaleString("en-IN")}</Text>
              </TouchableOpacity>

              {/* Add New UPI ID Option */}
              <TouchableOpacity
                style={styles.paymentOption}
                onPress={() => {
                  router.push(`/User_Dashboard/Wallets/AddUPIID?amount=${totalAmount}` as any);
                }}
                activeOpacity={0.7}
              >
                <View style={styles.radioButtonContainer}>
                  <View style={styles.radioButton}>
                    <View style={styles.radioButtonInner} />
                  </View>
                  <Text style={styles.paymentOptionText}>Add new UPI ID</Text>
                </View>
                <Text style={styles.howToFindLink}>How to find?</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* Credit / Debit / ATM Card Section */}
        <TouchableOpacity
          style={styles.paymentSection}
          onPress={() => toggleSection("card")}
          activeOpacity={0.8}
        >
          <View style={styles.sectionHeader}>
            <View style={styles.sectionHeaderLeft}>
              <Ionicons name="card" size={24} color="#c6040a" />
              <View>
                <Text style={styles.sectionTitle}>Credit / Debit / ATM Card</Text>
                <Text style={styles.sectionSubtitle}>
                  Add and secure cards as per RBI guidelines
                </Text>
              </View>
            </View>
            <Ionicons
              name={expandedSections.card ? "chevron-up" : "chevron-down"}
              size={20}
              color="#666"
            />
          </View>
          {expandedSections.card && (
            <View style={styles.cardContent}>
              <Text style={styles.cardNote}>
                Note: Please ensure your card can be used for online transactions.{" "}
                <Text style={styles.learnMoreLink}>Learn More</Text>
              </Text>

              {/* Card Number Input */}
              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Card Number</Text>
                <View style={styles.inputWrapper}>
                  <TextInput
                    style={styles.inputField}
                    placeholder="XXXX XXXX XXXX XXXX"
                    placeholderTextColor="#999"
                    value={cardNumber}
                    onChangeText={(text) => {
                      // Format card number with spaces
                      const formatted = text.replace(/\s/g, "").replace(/(.{4})/g, "$1 ").trim();
                      setCardNumber(formatted);
                    }}
                    keyboardType="numeric"
                    maxLength={19}
                  />
                  <Ionicons name="card-outline" size={20} color="#999" style={styles.inputIcon} />
                </View>
              </View>

              {/* Valid Thru and CVV Row */}
              <View style={styles.rowInputContainer}>
                <View style={[styles.inputContainer, styles.halfWidth]}>
                  <Text style={styles.inputLabel}>Valid Thru</Text>
                  <TextInput
                    style={styles.inputField}
                    placeholder="MM / YY"
                    placeholderTextColor="#999"
                    value={validThru}
                    onChangeText={(text) => {
                      // Format as MM / YY
                      const cleaned = text.replace(/\D/g, "");
                      let formatted = "";
                      if (cleaned.length > 0) {
                        formatted = cleaned.slice(0, 2);
                        if (cleaned.length > 2) {
                          formatted += " / " + cleaned.slice(2, 4);
                        }
                      }
                      setValidThru(formatted);
                    }}
                    keyboardType="numeric"
                    maxLength={7}
                  />
                </View>

                <View style={[styles.inputContainer, styles.halfWidth]}>
                  <Text style={styles.inputLabel}>CVV</Text>
                  <View style={styles.inputWrapper}>
                    <TextInput
                      style={styles.inputField}
                      placeholder="CVV"
                      placeholderTextColor="#999"
                      value={cvv}
                      onChangeText={(text) => {
                        const formatted = text.replace(/\D/g, "").slice(0, 4);
                        setCvv(formatted);
                      }}
                      keyboardType="numeric"
                      maxLength={4}
                      secureTextEntry
                    />
                    <TouchableOpacity onPress={() => showAlert({
                      type: 'info',
                      title: 'CVV',
                      message: 'The 3 or 4 digit number on the back of your card',
                    })}>
                      <Ionicons name="help-circle-outline" size={20} color="#999" style={styles.inputIcon} />
                    </TouchableOpacity>
                  </View>
                </View>
              </View>

              {/* Pay Button */}
              <TouchableOpacity
                style={styles.cardPayButton}
                onPress={handlePayment}
                activeOpacity={0.8}
              >
                <Text style={styles.cardPayButtonText}>
                  Pay ₹{totalAmount.toLocaleString("en-IN")}
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </TouchableOpacity>

        {/* EMI Section */}
        <TouchableOpacity
          style={styles.paymentSection}
          onPress={() => toggleSection("emi")}
          activeOpacity={0.8}
        >
          <View style={styles.sectionHeader}>
            <View style={styles.sectionHeaderLeft}>
              <Ionicons name="calculator" size={24} color="#c6040a" />
              <View>
                <Text style={styles.sectionTitle}>EMI</Text>
                <Text style={styles.emiSubtitle}>Credit Card EMI</Text>
              </View>
            </View>
            <Ionicons
              name={expandedSections.emi ? "chevron-up" : "chevron-down"}
              size={20}
              color="#666"
            />
          </View>
        </TouchableOpacity>

        {/* Net Banking Section */}
        <TouchableOpacity
          style={styles.paymentSection}
          onPress={() => {
            router.push(`/User_Dashboard/Wallets/NetBanking?amount=${totalAmount}` as any);
          }}
          activeOpacity={0.8}
        >
          <View style={styles.sectionHeader}>
            <View style={styles.sectionHeaderLeft}>
              <Ionicons name="business" size={24} color="#c6040a" />
              <Text style={styles.sectionTitle}>Net Banking</Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={20}
              color="#666"
            />
          </View>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#d3e4f4",
  },
  secureBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  secureText: {
    fontSize: 12,
    color: "#c6040a",
    fontWeight: "500",
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 20,
  },
  totalAmountCard: {
    backgroundColor: "#fff",
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 8,
    padding: 16,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  totalAmountContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  totalAmountLabel: {
    fontSize: 16,
    color: "#333",
    fontWeight: "500",
  },
  totalAmountValue: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#000",
  },
  offersCard: {
    backgroundColor: "#fff",
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 8,
    padding: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  offersText: {
    fontSize: 14,
    color: "#c6040a",
    fontWeight: "500",
  },
  offersIcons: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  diamondIcon: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: "#FFE5E5",
    justifyContent: "center",
    alignItems: "center",
  },
  offersCount: {
    fontSize: 12,
    color: "#c6040a",
    fontWeight: "600",
  },
  paymentSection: {
    backgroundColor: "#fff",
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 8,
    padding: 24,
    minHeight: 100,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    minHeight: 60,
  },
  sectionHeaderLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flex: 1,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#000",
  },
  sectionTitleContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  sectionSubtitle: {
    fontSize: 12,
    color: "#666",
    marginTop: 4,
  },
  flipkartLogo: {
    flexDirection: "row",
    gap: 2,
  },
  logoSquare: {
    width: 24,
    height: 24,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: "#c6040a",
  },
  logoSquareBlue: {
    backgroundColor: "#fff",
  },
  logoSquareYellow: {
    backgroundColor: "#fff",
  },
  newBadge: {
    backgroundColor: "#FF4081",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
    marginLeft: 4,
  },
  newBadgeText: {
    fontSize: 10,
    color: "#fff",
    fontWeight: "600",
  },
  addBankButton: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#c6040a",
    borderRadius: 8,
    paddingVertical: 14,
    paddingHorizontal: 16,
    alignItems: "center",
    marginTop: 12,
  },
  addBankButtonText: {
    color: "#c6040a",
    fontSize: 16,
    fontWeight: "600",
  },
  upiContent: {
    marginTop: 16,
  },
  paymentOption: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#E0E0E0",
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
  paymentOptionText: {
    fontSize: 16,
    color: "#000",
  },
  phonepeLogo: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#5F259F",
    justifyContent: "center",
    alignItems: "center",
  },
  phonepeIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "#fff",
  },
  payButton: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#c6040a",
    borderRadius: 8,
    paddingVertical: 16,
    paddingHorizontal: 16,
    alignItems: "center",
    marginTop: 12,
    marginBottom: 12,
  },
  payButtonText: {
    color: "#c6040a",
    fontSize: 16,
    fontWeight: "600",
  },
  howToFindLink: {
    fontSize: 14,
    color: "#c6040a",
    fontWeight: "500",
  },
  cardContent: {
    marginTop: 16,
  },
  cardNote: {
    fontSize: 12,
    color: "#666",
    marginBottom: 20,
    lineHeight: 18,
  },
  learnMoreLink: {
    color: "#c6040a",
    fontWeight: "500",
  },
  inputContainer: {
    marginBottom: 16,
  },
  rowInputContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
  },
  halfWidth: {
    flex: 1,
  },
  inputLabel: {
    fontSize: 14,
    color: "#333",
    fontWeight: "500",
    marginBottom: 8,
  },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E0E0E0",
    borderRadius: 8,
    backgroundColor: "#fff",
    paddingHorizontal: 12,
  },
  inputField: {
    flex: 1,
    fontSize: 16,
    color: "#000",
    paddingVertical: 12,
  },
  inputIcon: {
    marginLeft: 8,
  },
  cardPayButton: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#c6040a",
    borderRadius: 8,
    paddingVertical: 16,
    paddingHorizontal: 16,
    alignItems: "center",
    marginTop: 8,
  },
  cardPayButtonText: {
    color: "#c6040a",
    fontSize: 16,
    fontWeight: "600",
  },
  offerText: {
    fontSize: 14,
    color: "#c6040a",
    fontWeight: "500",
  },
  offerCount: {
    fontSize: 14,
    color: "#c6040a",
    marginTop: 4,
  },
  emiSubtitle: {
    fontSize: 14,
    color: "#c6040a",
    marginTop: 4,
  },
});

export default Payment;

