import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { formatAmount } from '../_utils/cashUtils';

interface Props {
  balance: number;
}

const CashBalanceCard: React.FC<Props> = ({ balance }) => {
  return (
    <View style={styles.balanceContainer}>
      <View style={styles.balanceContent}>
        <Text style={styles.balanceLabel}>Current Cash Balance</Text>
        <View style={styles.balanceRow}>
          <Text style={styles.balanceAmount}>₹ {formatAmount(balance)}</Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  balanceContainer: {
    backgroundColor: '#E8F5E9',
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 12,
    padding: 16,
  },
  balanceContent: {
    flex: 1,
  },
  balanceLabel: {
    fontSize: 14,
    color: '#333',
    marginBottom: 8,
  },
  balanceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  balanceAmount: {
    fontSize: 28,
    fontWeight: '700',
    color: '#4CAF50',
  },
});

export default CashBalanceCard;

