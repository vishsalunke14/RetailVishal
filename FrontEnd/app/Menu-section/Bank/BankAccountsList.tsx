import React from "react";
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useBankAccounts } from "../../../hooks/Bank/useBankAccounts";
import BankCard from "./_components/BankCard";

const BankAccountsList: React.FC = () => {
  const { bankAccounts, isLoading } = useBankAccounts();

  return (
    <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.push('/Menu-section/menu')}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={24} color="#000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Bank Accounts List</Text>
        <View style={styles.placeholder} />
      </View>

      {/* Bank Accounts List */}
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {isLoading ? (
          <ActivityIndicator size="large" color="#c6040a" style={styles.loader} />
        ) : (
          bankAccounts.map((account) => (
            <BankCard key={account.id} account={account} />
          ))
        )}
      </ScrollView>

      {/* Bottom Action Buttons */}
      <SafeAreaView style={styles.bottomButtons} edges={["bottom"]}>
        <TouchableOpacity
          style={styles.addBankButton}
          onPress={() => router.push('/Menu-section/Bank/AddBankAccount')}
          activeOpacity={0.7}
        >
          <Text style={styles.addBankButtonText}>Add Bank</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.depositWithdrawButton}
          onPress={() => router.push('/Menu-section/CashInHand/BankTransfer' as any)}
          activeOpacity={0.7}
        >
          <Text style={styles.depositWithdrawButtonText}>Deposit / Withdraw</Text>
        </TouchableOpacity>
      </SafeAreaView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#fff",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 2,
    borderBottomColor: "#E0E0E0",
  },
  backButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#000",
  },
  placeholder: {
    width: 32,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 120,
  },
  loader: {
    marginTop: 40,
  },
  bottomButtons: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    backgroundColor: "#fff",
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 16,
    borderTopWidth: 1,
    borderTopColor: "#E0E0E0",
    gap: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 5,
  },
  addBankButton: {
    flex: 1,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#c6040a",
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  addBankButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#c6040a",
  },
  depositWithdrawButton: {
    flex: 1,
    backgroundColor: "#c6040a",
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  depositWithdrawButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#fff",
  },
});

export default BankAccountsList;

