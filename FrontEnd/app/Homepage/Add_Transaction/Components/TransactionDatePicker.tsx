import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useTransactionDate } from '../Hooks/useTransactionDate';

interface TransactionDatePickerProps {
  value: string;
  onChange: (date: string) => void;
  label?: string;
  initialDate?: Date | string;
}

export const TransactionDatePicker: React.FC<TransactionDatePickerProps> = ({
  value,
  onChange,
  label,
  initialDate,
}) => {
  const {
    date,
    setDate,
    selectedDateObj,
    showPicker,
    setShowPicker,
    handleDateChange,
    openPicker,
  } = useTransactionDate({ initialDate });

  /**
   * ✅ ONE-WAY SYNC ONLY
   * Parent → Child
   */
  React.useEffect(() => {
    if (value && value !== date) {
      setDate(value);
    }
  }, [value]);

  /**
   * ✅ User-driven change ONLY
   */
  const handleChange = (event: any, picked?: Date) => {
    setShowPicker(false);

    if (!picked || event.type === 'dismissed') {
      return;
    }

    handleDateChange(event, picked);

    const dd = picked.getDate().toString().padStart(2, '0');
    const mm = (picked.getMonth() + 1).toString().padStart(2, '0');
    const yyyy = picked.getFullYear();
    const formattedDate = `${dd}/${mm}/${yyyy}`;

    onChange(formattedDate); // ✅ notify parent ONLY here
  };

  return (
    <>
      <View style={styles.container}>
        {label && <Text style={styles.label}>{label}</Text>}
        <TouchableOpacity style={styles.button} onPress={openPicker}>
          <Text style={styles.dateText}>{date}</Text>
          <Ionicons name="chevron-down" size={16} color="#4a90a4" />
        </TouchableOpacity>
      </View>

      {showPicker && (
        <DateTimePicker
          value={selectedDateObj}
          mode="date"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={handleChange}
        />
      )}
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 12,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#fff',
  },
  dateText: {
    fontSize: 14,
    color: '#333',
    marginRight: 8,
  },
});
