import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { router } from 'expo-router';
import { type ExpenseDTO } from '../../../../services/expenseService';
import { formatDate } from '../_utils/expenseUtils';

interface Props {
  item: ExpenseDTO;
}

const ExpenseCard: React.FC<Props> = ({ item }) => {
  return (
    <TouchableOpacity
      style={styles.expenseCard}
      onPress={() =>
        router.push({
          pathname: '/Menu-section/expenses/add-expenses',
          params: { expenseId: item.expenseNo, mode: 'view' },
        })
      }
      activeOpacity={0.7}
    >
      <View style={styles.cardHeader}>
        <View style={styles.cardHeaderLeft}>
          <View style={styles.expenseIconContainer}>
            <Icon name="receipt" size={16} color="#c6040a" />
          </View>
          <View style={styles.expenseInfo}>
            <Text style={styles.expenseNumber}>{item.expenseNo}</Text>
            <Text style={styles.expenseDate}>{formatDate(item.expenseDate)}</Text>
          </View>
        </View>
        <View style={styles.amountContainer}>
          <Text style={styles.expenseAmount}>₹ {item.amount?.toFixed(2) || '0.00'}</Text>
        </View>
      </View>

      <View style={styles.cardBody}>
        <View style={styles.cardRow}>
          <Text style={styles.cardLabel}>Category:</Text>
          <Text style={styles.cardValue}>{item.category || 'N/A'}</Text>
        </View>

        {item.description && (
          <View style={styles.cardRow}>
            <Text style={styles.cardLabel}>Desc:</Text>
            <Text style={[styles.cardValue, styles.descriptionText]} numberOfLines={1}>
              {item.description}
            </Text>
          </View>
        )}

        <View style={styles.cardRow}>
          <Text style={styles.cardLabel}>Qty:</Text>
          <Text style={styles.cardValue}>{item.quantity || 0}</Text>
          <Text style={[styles.cardLabel, { marginLeft: 8 }]}>Rate:</Text>
          <Text style={styles.cardValue}>₹ {item.rate?.toFixed(2) || '0.00'}</Text>
        </View>

        {(item.cash || item.cheque) && (
          <View style={styles.cardRow}>
            <Text style={styles.cardLabel}>Payment:</Text>
            <Text style={styles.cardValue}>
              {item.cash ? `Cash ₹${item.cash.toFixed(2)}` : ''}
              {item.cash && item.cheque ? ' | ' : ''}
              {item.cheque ? `Cheque ₹${item.cheque.toFixed(2)}` : ''}
            </Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  expenseCard: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 10,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#e8e8e8',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  cardHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  expenseIconContainer: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#fff5f5',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  expenseInfo: {
    flex: 1,
  },
  expenseNumber: {
    fontSize: 13,
    fontWeight: '700',
    color: '#000',
    marginBottom: 2,
  },
  expenseDate: {
    fontSize: 11,
    color: '#666',
    fontWeight: '500',
  },
  amountContainer: {
    alignItems: 'flex-end',
  },
  expenseAmount: {
    fontSize: 16,
    fontWeight: '700',
    color: '#c6040a',
    letterSpacing: 0.2,
  },
  cardBody: {
    gap: 4,
    paddingTop: 4,
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  cardLabel: {
    fontSize: 11,
    color: '#666',
    fontWeight: '500',
    minWidth: 60,
  },
  cardValue: {
    fontSize: 11,
    color: '#000',
    fontWeight: '600',
    flex: 1,
  },
  descriptionText: {
    flex: 1,
  },
});

export default ExpenseCard;

