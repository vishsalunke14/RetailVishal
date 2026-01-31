// components/SalePriceInput.tsx
import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, TextInput } from 'react-native';
import { Menu } from 'react-native-paper';
import { Icon } from 'react-native-elements';

interface SalePriceInputProps {
  salePrice: string;
  onChangePrice: (value: string) => void;
  selectedTaxType: string;
  onSelectTaxType: (value: string) => void;
}

const SalePriceInput: React.FC<SalePriceInputProps> = ({
  salePrice,
  onChangePrice,
  selectedTaxType,
  onSelectTaxType,
}) => {
  const [menuVisible, setMenuVisible] = useState(false);

  const taxOptions = ['Without Tax', 'With Tax'];

  return (
    <View style={styles.container}>
      <TextInput
        style={styles.input}
        value={salePrice}
        onChangeText={onChangePrice}
        placeholder="Sale Price"
        keyboardType="numeric"
      />

      <Menu
        visible={menuVisible}
        onDismiss={() => setMenuVisible(false)}
        anchor={
          <TouchableOpacity
            style={styles.dropdown}
            onPress={() => setMenuVisible(true)}
          >
            <Text style={styles.dropdownText}>{selectedTaxType}</Text>
            <Icon name="keyboard-arrow-down" size={22} color="#555" />
          </TouchableOpacity>
        }
      >
        {taxOptions.map((option) => (
          <Menu.Item
            key={option}
            title={option}
            onPress={() => {
              onSelectTaxType(option);
              setMenuVisible(false);
            }}
          />
        ))}
      </Menu>
    </View>
  );
};

export default SalePriceInput;

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    backgroundColor: '#f8f9fa',
    height: 50,
    alignItems: 'center',
    paddingHorizontal: 10,
    marginBottom: 16,
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: '#000',
  },
  dropdown: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  dropdownText: {
    fontSize: 14,
    marginRight: 4,
    color: '#333',
  },
});
