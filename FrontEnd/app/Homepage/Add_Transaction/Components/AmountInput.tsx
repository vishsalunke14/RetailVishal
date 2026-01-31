import React from 'react';
import { View, Text, TextInput, StyleSheet } from 'react-native';
import { useAmountSanitizer } from '../Hooks/useAmountSanitizer';

interface AmountInputProps {
  value: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  label?: string;
  allowDecimals?: boolean;
}

export const AmountInput: React.FC<AmountInputProps> = ({
  value,
  onChange = () => { },
  placeholder = '0',
  label,
  allowDecimals = true,
}) => {
  const { sanitizeDecimal, sanitizeInteger } = useAmountSanitizer();

  const handleChange = (text: string) => {
    const sanitized = allowDecimals ? sanitizeDecimal(text) : sanitizeInteger(text);
    onChange?.(sanitized);
  };

  return (
    <View style={styles.container}>
      {label && <Text style={styles.label}>{label}</Text>}
      <TextInput
        style={styles.input}
        value={value}
        onChangeText={handleChange}
        placeholder={placeholder}
        keyboardType="numeric"
        placeholderTextColor="#999"
      />
    </View>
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
  input: {
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    color: '#333',
    backgroundColor: '#fff',
  },
});

