import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, StatusBar, ScrollView, TextInput, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useRouter } from 'expo-router';
import { useBankTransfer } from '../../../hooks/CashInHand/useBankTransfer';
import TransferTypeSelector from './_components/TransferTypeSelector';
import BankDropdown from './_components/BankDropdown';

const BankTransfer = () => {
  const router = useRouter();
  const {
    state: {
      transferType,
      transferDate,
      showDatePicker,
      selectedBankId,
      amount,
      description,
      bankAccounts,
      showBankDropdown,
      formattedDate,
    },
    actions: {
      setTransferType,
      setShowDatePicker,
      setSelectedBankId,
      setAmount,
      setDescription,
      setShowBankDropdown,
      onChangeDate,
      submit,
    },
  } = useBankTransfer();

  return (
    <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back() as any}
          style={styles.backButton}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={24} color="#000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Bank Transfer</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Radio Buttons */}
        <TransferTypeSelector value={transferType} onChange={setTransferType} />

        {/* Transfer Date */}
        <View style={styles.formField}>
          <Text style={styles.fieldLabel}>Transfer Date</Text>
          <TouchableOpacity
            style={styles.dateInput}
            onPress={() => setShowDatePicker(true)}
          >
            <Text style={styles.dateText}>{formattedDate}</Text>
            <Ionicons name="calendar-outline" size={20} color="#666" />
          </TouchableOpacity>
        </View>

        {/* Conditional Fields for Deposit */}
        {transferType === 'deposit' && (
          <>
            <BankDropdown
              label="Deposit To"
              selectedBankId={selectedBankId}
              bankAccounts={bankAccounts}
              showDropdown={showBankDropdown}
              onToggle={() => setShowBankDropdown(!showBankDropdown)}
              onSelectBank={(id) => {
                setSelectedBankId(id);
                setShowBankDropdown(false);
              }}
            />

            <View style={styles.formField}>
              <Text style={styles.fieldLabel}>Withdraw From Cash</Text>
              <View style={styles.fixedField}>
                <Text style={styles.fixedFieldText}>Cash</Text>
              </View>
            </View>
          </>
        )}

        {/* Conditional Fields for Withdraw */}
        {transferType === 'withdraw' && (
          <>
            <View style={styles.formField}>
              <Text style={styles.fieldLabel}>Deposit To</Text>
              <View style={styles.fixedField}>
                <Text style={styles.fixedFieldText}>Cash</Text>
              </View>
            </View>

            <BankDropdown
              label="Withdraw From"
              selectedBankId={selectedBankId}
              bankAccounts={bankAccounts}
              showDropdown={showBankDropdown}
              onToggle={() => setShowBankDropdown(!showBankDropdown)}
              onSelectBank={(id) => {
                setSelectedBankId(id);
                setShowBankDropdown(false);
              }}
            />
          </>
        )}

        {/* Amount */}
        <View style={styles.formField}>
          <Text style={styles.fieldLabel}>Amount</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter amount"
            placeholderTextColor="#999"
            value={amount}
            onChangeText={setAmount}
            keyboardType="numeric"
          />
        </View>

        {/* Description */}
        <View style={styles.formField}>
          <Text style={styles.fieldLabel}>Description</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Enter description"
            placeholderTextColor="#999"
            value={description}
            onChangeText={setDescription}
            multiline
            numberOfLines={3}
          />
        </View>
      </ScrollView>

      {/* Bottom Submit Button */}
      <SafeAreaView style={styles.bottomButtonContainer} edges={["bottom"]}>
        <TouchableOpacity
          style={styles.submitButton}
          onPress={submit}
          activeOpacity={0.7}
        >
          <Text style={styles.submitButtonText}>Submit</Text>
        </TouchableOpacity>
      </SafeAreaView>

      {/* Date Picker */}
      {showDatePicker && (
        <DateTimePicker
          value={transferDate}
          mode="date"
          display={(Platform.OS === 'ios' ? 'spinner' : 'default') as any}
          onChange={onChangeDate}
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  backButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#000',
  },
  placeholder: {
    width: 32,
  },
  scrollView: {
    flex: 1,
    paddingHorizontal: 16,
  },
  scrollContent: {
    paddingBottom: 120,
  },
  formField: {
    marginBottom: 20,
  },
  fieldLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  dateInput: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    backgroundColor: '#fff',
  },
  dateText: {
    fontSize: 15,
    color: '#000',
  },
  fixedField: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    backgroundColor: '#F5F5F5',
  },
  fixedFieldText: {
    fontSize: 15,
    color: '#666',
  },
  input: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 15,
    color: '#000',
    backgroundColor: '#fff',
  },
  textArea: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  bottomButtonContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 16,
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 5,
  },
  submitButton: {
    backgroundColor: '#c6040a',
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
});

export default BankTransfer;

