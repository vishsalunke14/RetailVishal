import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, StatusBar, ScrollView, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import LoanHeader from './_components/LoanHeader';
import BankDropdown from './_components/BankDropdown';
import { useBankAccounts } from '../../../hooks/Bank/useBankAccounts';
import { useLoanForm } from '../../../hooks/LoanAccounts/useLoanForm';

const AddLoanAccount = () => {
  const router = useRouter();
  const { bankAccounts } = useBankAccounts();
  const {
    state: {
      accountName,
      accountNo,
      lender,
      selectedBankId,
      description,
      openingBalance,
      openingDate,
      showDatePicker,
      cash,
      interest,
      duration,
      processingFee,
      formattedDate,
    },
    actions: {
      setAccountName,
      setAccountNo,
      setLender,
      setSelectedBankId,
      setDescription,
      setOpeningBalance,
      setShowDatePicker,
      setCash,
      setInterest,
      setDuration,
      setProcessingFee,
      onChangeDate,
      validate,
      buildPayload,
    },
  } = useLoanForm();
  const [showBankDropdown, setShowBankDropdown] = React.useState(false);

  const handleSubmit = () => {
    if (!validate()) return;
    const payload = buildPayload();
    console.log('Loan payload:', payload);
    router.back();
  };

  return (
    <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />

      <LoanHeader title="Add Loan Account" />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* First Row: Account Name and Account No */}
        <View style={styles.row}>
          <View style={[styles.formField, styles.halfField]}>
            <Text style={styles.fieldLabel}>Account Name</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter account name"
              placeholderTextColor="#999"
              value={accountName}
              onChangeText={setAccountName}
            />
          </View>
          <View style={[styles.formField, styles.halfField]}>
            <Text style={styles.fieldLabel}>Account No</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter account no"
              placeholderTextColor="#999"
              value={accountNo}
              onChangeText={setAccountNo}
            />
          </View>
        </View>

        {/* Second Row: Lender and Bank */}
        <View style={styles.row}>
          <View style={[styles.formField, styles.halfField]}>
            <Text style={styles.fieldLabel}>Lender</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter lender"
              placeholderTextColor="#999"
              value={lender}
              onChangeText={setLender}
            />
          </View>
          <View style={[styles.formField, styles.halfField]}>
            <BankDropdown
              label="Bank"
              selectedBankId={selectedBankId}
              bankAccounts={bankAccounts}
              showDropdown={showBankDropdown}
              onToggle={() => setShowBankDropdown(!showBankDropdown)}
              onSelectBank={(id) => {
                setSelectedBankId(id);
                setShowBankDropdown(false);
              }}
            />
          </View>
        </View>

        {/* Description */}
        <View style={styles.formField}>
          <Text style={styles.fieldLabel}>Description</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter description"
            placeholderTextColor="#999"
            value={description}
            onChangeText={setDescription}
          />
        </View>

        {/* Second Row: Opening Balance and Date */}
        <View style={styles.row}>
          <View style={[styles.formField, styles.halfField]}>
            <Text style={styles.fieldLabel}>Opening Balance</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter amount"
              placeholderTextColor="#999"
              value={openingBalance}
              onChangeText={setOpeningBalance}
              keyboardType="numeric"
            />
          </View>
          <View style={[styles.formField, styles.halfField]}>
            <Text style={styles.fieldLabel}>Date</Text>
            <TouchableOpacity
              style={styles.dateInput}
              onPress={() => setShowDatePicker(true)}
            >
              <Text style={styles.dateText}>{formattedDate}</Text>
              <Ionicons name="calendar-outline" size={20} color="#666" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Third Row: Cash */}
        <View style={styles.formField}>
          <Text style={styles.fieldLabel}>Cash</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter cash amount"
            placeholderTextColor="#999"
            value={cash}
            onChangeText={setCash}
            keyboardType="numeric"
          />
        </View>

        {/* Fourth Row: Interest and Duration */}
        <View style={styles.row}>
          <View style={[styles.formField, styles.halfField]}>
            <Text style={styles.fieldLabel}>Interest (%)</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter interest"
              placeholderTextColor="#999"
              value={interest}
              onChangeText={setInterest}
              keyboardType="numeric"
            />
          </View>
          <View style={[styles.formField, styles.halfField]}>
            <Text style={styles.fieldLabel}>Duration (Months)</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter duration"
              placeholderTextColor="#999"
              value={duration}
              onChangeText={setDuration}
              keyboardType="numeric"
            />
          </View>
        </View>

        {/* Fifth Row: Processing Fee */}
        <View style={styles.formField}>
          <Text style={styles.fieldLabel}>Processing Fee</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter processing fee"
            placeholderTextColor="#999"
            value={processingFee}
            onChangeText={setProcessingFee}
            keyboardType="numeric"
          />
        </View>
      </ScrollView>

      {/* Bottom Submit Button */}
      <SafeAreaView style={styles.bottomButtonContainer} edges={["bottom"]}>
        <TouchableOpacity
          style={styles.submitButton}
          onPress={handleSubmit}
          activeOpacity={0.7}
        >
          <Text style={styles.submitButtonText}>Submit</Text>
        </TouchableOpacity>
      </SafeAreaView>

      {/* Date Picker */}
      {showDatePicker && (
        <DateTimePicker
          value={openingDate}
          mode="date"
          display="default"
          onChange={onChangeDate}
          maximumDate={new Date()}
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
  scrollView: {
    flex: 1,
    paddingHorizontal: 16,
  },
  scrollContent: {
    paddingBottom: 120,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  formField: {
    marginBottom: 16,
  },
  halfField: {
    flex: 1,
  },
  fieldLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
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

export default AddLoanAccount;

