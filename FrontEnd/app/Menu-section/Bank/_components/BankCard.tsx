import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { BankAccount } from '../../../../hooks/Bank/useBankAccounts';
import { formatAmount } from '../_utils/bankUtils';

interface BankCardProps {
  account: BankAccount;
}

const BankCard: React.FC<BankCardProps> = ({ account }) => {
  return (
    <View style={styles.bankCard}>
      <Text style={styles.bankName}>{account.bankName}</Text>
      <Text style={styles.bankBalance}>₹ {formatAmount(account.openingBalance)}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  bankCard: {
    backgroundColor: "#fff",
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  bankName: {
    fontSize: 16,
    fontWeight: "500",
    color: "#000",
  },
  bankBalance: {
    fontSize: 16,
    fontWeight: "600",
    color: "#4CAF50",
  },
});

export default BankCard;

