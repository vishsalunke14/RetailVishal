import React from "react";
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  TextInput,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useBankAccountForm } from "../../../hooks/Bank/useBankAccountForm";
import { useBankAccountCreation } from "../../../hooks/Bank/useBankAccountCreation";
import { formatNumberWithCommas } from "./_utils/bankUtils";
import DatePickerInput from "./_components/DatePickerInput";
import IFSCInput from "./_components/IFSCInput";

const AddBankAccount: React.FC = () => {
  const params = useLocalSearchParams();
  const bankName = params.bankName as string || "";

  const {
    formData,
    showDatePicker,
    setShowDatePicker,
    updateField,
    validateForm,
  } = useBankAccountForm(bankName);

  const { createBankAccount, isSaving } = useBankAccountCreation();

  const handleSave = async () => {
    if (!validateForm()) {
      return;
    }

    await createBankAccount(formData);
  };

  const handleBack = () => {
    router.back();
  };

  return (
    <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={handleBack}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={24} color="#000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Add Bank Account</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Bank Name/Account Display Name */}
        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Bank Name/Account Display Name</Text>
          <TextInput
            style={styles.textInput}
            placeholder="Bank Name/ Account Display Name"
            placeholderTextColor="#999"
            value={formData.bankDisplayName}
            onChangeText={(value) => updateField("bankDisplayName", value)}
          />
        </View>

        {/* Opening Balance and As On Date Row */}
        <View style={styles.row}>
          <View style={[styles.inputGroup, styles.flex1, styles.marginRight]}>
            <Text style={styles.inputLabel}>Opening Balance</Text>
            <TextInput
              style={styles.textInput}
              placeholder="Opening Balance"
              placeholderTextColor="#999"
              value={formData.openingBalance}
              onChangeText={(text) => {
                const formatted = formatNumberWithCommas(text);
                updateField("openingBalance", formatted);
              }}
              keyboardType="numeric"
            />
          </View>
          <DatePickerInput
            label="As On"
            value={formData.asOnDate}
            onChange={(date) => updateField("asOnDate", date)}
            showPicker={showDatePicker}
            onShowPicker={setShowDatePicker}
            maximumDate={new Date()}
          />
        </View>

        {/* Account Holder Name */}
        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Account Holder Name</Text>
          <TextInput
            style={styles.textInput}
            placeholder="Account Holder Name"
            placeholderTextColor="#999"
            value={formData.accountHolderName}
            onChangeText={(value) => updateField("accountHolderName", value)}
          />
        </View>

        {/* Account Number */}
        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Account Number *</Text>
          <TextInput
            style={styles.textInput}
            placeholder="Account Number *"
            placeholderTextColor="#999"
            value={formData.accountNumber}
            onChangeText={(value) => updateField("accountNumber", value)}
            keyboardType="numeric"
          />
        </View>

        {/* IFSC Code */}
        <IFSCInput
          label="IFSC Code"
          value={formData.ifscCode}
          onChange={(value) => updateField("ifscCode", value)}
        />

        {/* Branch Name */}
        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Branch Name</Text>
          <TextInput
            style={styles.textInput}
            placeholder="Branch Name"
            placeholderTextColor="#999"
            value={formData.branchName}
            onChangeText={(value) => updateField("branchName", value)}
          />
        </View>
      </ScrollView>

      {/* Save Button */}
      <SafeAreaView style={styles.saveButtonContainer} edges={["bottom"]}>
        <TouchableOpacity
          style={[
            styles.saveButton,
            isSaving && styles.saveButtonDisabled,
          ]}
          onPress={handleSave}
          activeOpacity={0.7}
          disabled={isSaving}
        >
          {isSaving ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Text style={styles.saveButtonText}>Save</Text>
          )}
        </TouchableOpacity>
      </SafeAreaView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F5F5",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#fff",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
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
  inputGroup: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 14,
    color: "#666",
    marginBottom: 8,
    fontWeight: "500",
  },
  textInput: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#1A73E8",
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: "#000",
  },
  row: {
    flexDirection: "row",
    marginBottom: 20,
  },
  flex1: {
    flex: 1,
  },
  marginRight: {
    marginRight: 8,
  },
  saveButtonContainer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "#fff",
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 16,
    borderTopWidth: 1,
    borderTopColor: "#E0E0E0",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 5,
  },
  saveButton: {
    backgroundColor: "#c6040a",
    borderRadius: 8,
    paddingVertical: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  saveButtonDisabled: {
    opacity: 0.6,
  },
  saveButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
});

export default AddBankAccount;

