import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Transaction } from '../../../../hooks/CashInHand/useTransactions';
import { formatAmount } from '../_utils/cashUtils';

interface Props {
  transactions: Transaction[];
}

const TransactionList: React.FC<Props> = ({ transactions }) => {
  return (
    <>
      <View style={styles.transactionHeader}>
        <Text style={styles.transactionHeaderText}>Transaction Details</Text>
        <Text style={styles.transactionHeaderText}>Amount</Text>
      </View>
      <View style={styles.transactionList}>
        {transactions.map((tx) => (
          <View key={tx.id} style={styles.transactionItem}>
            <View style={styles.transactionLeft}>
              <Text style={styles.transactionDescription}>{tx.description}</Text>
              <Text style={styles.transactionDate}>{tx.date}</Text>
            </View>
            <Text
              style={[
                styles.transactionAmount,
                tx.type === 'credit' ? styles.amountCredit : styles.amountDebit,
              ]}
            >
              ₹ {formatAmount(tx.amount)}
            </Text>
          </View>
        ))}
      </View>
    </>
  );
};

const styles = StyleSheet.create({
  transactionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginTop: 16,
  },
  transactionHeaderText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
  },
  transactionList: {
    paddingHorizontal: 16,
  },
  transactionItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  transactionLeft: {
    flex: 1,
  },
  transactionDescription: {
    fontSize: 15,
    color: '#333',
    marginBottom: 4,
  },
  transactionDate: {
    fontSize: 13,
    color: '#999',
  },
  transactionAmount: {
    fontSize: 15,
    fontWeight: '600',
  },
  amountCredit: {
    color: '#4CAF50',
  },
  amountDebit: {
    color: '#F44336',
  },
});

export default TransactionList;

