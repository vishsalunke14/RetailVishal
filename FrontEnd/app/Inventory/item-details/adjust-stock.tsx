import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { Appbar, RadioButton, TextInput, Button } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useLocalSearchParams, router } from 'expo-router';
import { useStockAdjustment } from '../hooks/useStockAdjustment';
import { formatNumberAsYouType, parseFormattedNumber } from '../../../utils/numberFormatter';
import { useAppAlert } from '../../../components/App_Components/AppAlertProvider';

type AdjustmentType = 'Add' | 'Reduce';

const AdjustStockScreen: React.FC = () => {
  const params = useLocalSearchParams<{ id?: string; itemId?: string }>();
  const targetItemId = params.itemId || params.id;
  const [adjustmentType, setAdjustmentType] = useState<AdjustmentType>('Add');
  const [date, setDate] = useState('30/09/2025');
  const [quantity, setQuantity] = useState('');
  const [price, setPrice] = useState('');
  const [details, setDetails] = useState('');

  const { adjustStock, loading } = useStockAdjustment();
  const { showAlert } = useAppAlert();

  const isAddStock = adjustmentType === 'Add';
  const buttonText = isAddStock ? 'Add Stock' : 'Reduce Stock';
  const buttonColor = '#c6040a';

  const handleSubmit = async () => {
    if (!targetItemId) {
      showAlert({
        type: 'error',
        title: 'Error',
        message: 'Missing item reference to adjust stock.',
      });
      return;
    }
    const qty = parseFormattedNumber(quantity);
    if (!qty || qty <= 0) {
      showAlert({
        type: 'error',
        title: 'Invalid Quantity',
        message: 'Please enter a valid quantity greater than 0.',
      });
      return;
    }

    const result = await adjustStock(targetItemId, qty, adjustmentType);
    if (result.success) {
      showAlert({
        type: 'success',
        title: 'Success',
        message: 'Stock adjusted successfully.',
        primaryLabel: 'OK',
        onPrimaryPress: () => router.back(),
      });
    } else {
      showAlert({
        type: 'error',
        title: 'Error',
        message: result.error || 'Failed to adjust stock.',
      });
    }
  };

  const handleDateCalendarPress = () => {
    // In a real app, this would open a DatePicker modal/component
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <Appbar.Header style={styles.header}>
        <Appbar.BackAction onPress={() => router.back()} />
        <Appbar.Content title="Adjust Stock" />
      </Appbar.Header>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* --- Stock Adjustment Type Selector --- */}
        <View style={styles.radioGroup}>
          <TouchableOpacity
            style={styles.radioOption}
            onPress={() => setAdjustmentType('Add')}
          >
            <RadioButton.Android
              value="Add"
              status={isAddStock ? 'checked' : 'unchecked'}
              onPress={() => setAdjustmentType('Add')}
              color={buttonColor}
            />
            <Text style={styles.radioLabel}>Add Stock</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.radioOption}
            onPress={() => setAdjustmentType('Reduce')}
          >
            <RadioButton.Android
              value="Reduce"
              status={!isAddStock ? 'checked' : 'unchecked'}
              onPress={() => setAdjustmentType('Reduce')}
              color={buttonColor}
            />
            <Text style={styles.radioLabel}>Reduce Stock</Text>
          </TouchableOpacity>
        </View>

        {/* --- Form Inputs --- */}

        {/* 1. Adjustment Date Input */}
        <View style={styles.dateInputContainer}>
          <TextInput
            mode="outlined"
            label="Enter Adjustment Date"
            value={date}
            onChangeText={setDate}
            style={styles.input}
            theme={{ colors: { primary: buttonColor } }}
            editable={false} // Date is usually set via picker
          />
          <TouchableOpacity
            style={styles.calendarIcon}
            onPress={handleDateCalendarPress}
          >
            <Icon name="calendar-month-outline" size={24} color="#666" />
          </TouchableOpacity>
        </View>

        {/* 2. Quantity Input */}
        <TextInput
          mode="outlined"
          label="Quantity"
          value={quantity}
          onChangeText={(text) => {
            const formatted = formatNumberAsYouType(text, false);
            setQuantity(formatted);
          }}
          keyboardType="numeric"
          style={styles.input}
          theme={{ colors: { primary: buttonColor } }}
        />

        {/* 3. Price Input */}
        <TextInput
          mode="outlined"
          label="Enter Price"
          value={price}
          onChangeText={(text) => {
            const formatted = formatNumberAsYouType(text, true);
            setPrice(formatted);
          }}
          keyboardType="numeric"
          style={styles.input}
          theme={{ colors: { primary: buttonColor } }}
        />

        {/* 4. Adjustment Details Input */}
        <TextInput
          mode="outlined"
          label="Adjustment Details"
          value={details}
          onChangeText={setDetails}
          style={styles.input}
          multiline
          numberOfLines={4}
          theme={{ colors: { primary: buttonColor } }}
        />
      </ScrollView>

      {/* --- Submit Button (Fixed at Bottom) --- */}
      <View style={styles.bottomButtonContainer}>
        <Button
          mode="contained"
          onPress={handleSubmit}
          style={[styles.submitButton, { backgroundColor: buttonColor }]}
          labelStyle={styles.submitButtonLabel}
          contentStyle={styles.submitButtonContent}
          disabled={!quantity || loading}
        >
          {buttonText}
        </Button>
      </View>
    </View>
  );
};

// --- Stylesheet ---
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    backgroundColor: '#fff',
    elevation: 0,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 100, // Space for the fixed button
  },
  
  // Radio Group Styles
  radioGroup: {
    flexDirection: 'row',
    marginBottom: 20,
    justifyContent: 'flex-start',
  },
  radioOption: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 20,
  },
  radioLabel: {
    fontSize: 16,
    color: '#333',
  },
  
  // Input Styles
  input: {
    marginBottom: 16,
    backgroundColor: '#fff',
  },
  dateInputContainer: {
    marginBottom: 16,
  },
  calendarIcon: {
    position: 'absolute',
    right: 15,
    top: 25, // Adjusted to align with the text input field
    zIndex: 1,
    padding: 5,
  },

  // Bottom Button Styles
  bottomButtonContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 16,
    backgroundColor: 'white',
    // Subtle shadow for lift
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 5,
  },
  submitButton: {
    borderRadius: 8,
  },
  submitButtonContent: {
    height: 50,
  },
  submitButtonLabel: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
  },
});

export default AdjustStockScreen;