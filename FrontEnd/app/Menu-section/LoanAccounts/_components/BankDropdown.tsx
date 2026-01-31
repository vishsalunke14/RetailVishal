import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BankAccount } from '../../../hooks/Bank/useBankAccounts';

interface Props {
  label: string;
  selectedBankId: number | null;
  bankAccounts: BankAccount[];
  showDropdown: boolean;
  onToggle: () => void;
  onSelectBank: (id: number) => void;
}

const BankDropdown: React.FC<Props> = ({
  label,
  selectedBankId,
  bankAccounts,
  showDropdown,
  onToggle,
  onSelectBank,
}) => {
  const selectedLabel =
    selectedBankId !== null
      ? bankAccounts.find((b) => b.id === selectedBankId)?.bankName || 'Select Bank'
      : 'Select Bank';

  return (
    <View style={styles.formField}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TouchableOpacity style={styles.dropdown} onPress={onToggle}>
        <Text style={[styles.dropdownText, !selectedBankId && styles.placeholderText]}>
          {selectedLabel}
        </Text>
        <Ionicons name={showDropdown ? 'chevron-up' : 'chevron-down'} size={20} color="#666" />
      </TouchableOpacity>
      {showDropdown && (
        <View style={styles.dropdownList}>
          <ScrollView style={{ maxHeight: 200 }}>
            {bankAccounts.map((bank) => (
              <TouchableOpacity
                key={bank.id}
                style={styles.dropdownItem}
                onPress={() => onSelectBank(bank.id)}
              >
                <Text style={styles.dropdownItemText}>{bank.bankName}</Text>
                {selectedBankId === bank.id && <Ionicons name="checkmark" size={20} color="#c6040a" />}
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  formField: {
    marginBottom: 16,
  },
  fieldLabel: {
    fontSize: 14,
    color: '#333',
    marginBottom: 8,
    fontWeight: '600',
  },
  dropdown: {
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
  dropdownText: {
    fontSize: 15,
    color: '#000',
    flex: 1,
  },
  placeholderText: {
    color: '#999',
  },
  dropdownList: {
    marginTop: 8,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    backgroundColor: '#fff',
    maxHeight: 200,
  },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  dropdownItemText: {
    fontSize: 15,
    color: '#000',
    flex: 1,
  },
});

export default BankDropdown;

