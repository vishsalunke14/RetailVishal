import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { formatAmount } from '../_utils/loanUtils';

export interface LoanAccount {
  id: number;
  accountName: string;
  accountNo: string;
  lender: string;
  openingBalance: number;
}

const LoanCard: React.FC<{ account: LoanAccount }> = ({ account }) => (
  <View style={styles.loanCard}>
    <View style={styles.loanCardLeft}>
      <Text style={styles.loanAccountName}>{account.accountName}</Text>
      <Text style={styles.loanAccountNo}>{account.accountNo}</Text>
      <Text style={styles.lenderName}>{account.lender}</Text>
    </View>
    <Text style={styles.loanBalance}>₹ {formatAmount(account.openingBalance)}</Text>
  </View>
);

const styles = StyleSheet.create({
  loanCard: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E0E0E0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  loanCardLeft: {
    flex: 1,
  },
  loanAccountName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
    marginBottom: 4,
  },
  loanAccountNo: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  lenderName: {
    fontSize: 14,
    color: '#999',
  },
  loanBalance: {
    fontSize: 16,
    fontWeight: '600',
    color: '#F44336',
  },
});

export default LoanCard;

