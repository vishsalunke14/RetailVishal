import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { TransferType } from '../hooks/useBankTransfer';

interface Props {
  value: TransferType;
  onChange: (type: TransferType) => void;
}

const TransferTypeSelector: React.FC<Props> = ({ value, onChange }) => {
  return (
    <View style={styles.radioContainer}>
      <TouchableOpacity style={styles.radioOption} onPress={() => onChange('deposit')}>
        <View style={styles.radioButton}>
          {value === 'deposit' && <View style={styles.radioButtonInner} />}
        </View>
        <Text style={styles.radioLabel}>Deposit</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.radioOption} onPress={() => onChange('withdraw')}>
        <View style={styles.radioButton}>
          {value === 'withdraw' && <View style={styles.radioButtonInner} />}
        </View>
        <Text style={styles.radioLabel}>Withdraw</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  radioContainer: {
    flexDirection: 'row',
    paddingVertical: 20,
    gap: '30%',
  },
  radioOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  radioButton: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#c6040a',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioButtonInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#c6040a',
  },
  radioLabel: {
    fontSize: 16,
    color: '#000',
    fontWeight: '500',
  },
});

export default TransferTypeSelector;

