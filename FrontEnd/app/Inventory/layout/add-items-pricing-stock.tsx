import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Platform } from 'react-native';
import { Button as RNEButton } from 'react-native-elements';
import { Button, Divider, TextInput, Menu } from 'react-native-paper';
import DateTimePicker from '@react-native-community/datetimepicker';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import SalePriceInputField from '../Components/SalePriceInputField';
import DiscountPercentage from '../Components/DiscountPercentage';


type PricingStockProps = {
  salePrice: string;
  setSalePrice: (val: string) => void;
  discount: string;
  setDiscount: (val: string) => void;
  purchasePrice: string;
  setPurchasePrice: (val: string) => void;
  selectedTax: string;
  setSelectedTax: (val: string) => void;
  selectedTaxType: string;
  setSelectedTaxType: (val: string) => void;
  discountType: 'AMOUNT' | 'PERCENTAGE';
  setDiscountType: (val: 'AMOUNT' | 'PERCENTAGE') => void;

  openingStock: string;
  setOpeningStock: (val: string) => void;
  asOfDateStock: Date;
  setAsOfDateStock: (val: Date) => void;

  pricePerUnit: string;
  setPricePerUnit: (val: string) => void;
  minStockQty: string;
  setMinStockQty: (val: string) => void;
  itemLocation: string;
  setItemLocation: (val: string) => void;

};




const AddItemPricingStock: React.FC<PricingStockProps> = ({
  salePrice,
  setSalePrice,
  discount,
  setDiscount,
  purchasePrice,
  setPurchasePrice,
  selectedTax,
  setSelectedTax,
  selectedTaxType,
  setSelectedTaxType,
  discountType,
  setDiscountType,
  openingStock,
  setOpeningStock,
  asOfDateStock,
  setAsOfDateStock,
  pricePerUnit,
  setPricePerUnit,
  minStockQty,
  setMinStockQty,
  itemLocation,
  setItemLocation,
}) => {
  // Local UI state
  const [activeTab, setActiveTab] = useState<'pricing' | 'stock'>('pricing');
  const [taxMenuVisible, setTaxMenuVisible] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [datePickerMode, setDatePickerMode] = useState<'date' | 'time'>('date');

  const openDatePicker = () => {
    if (Platform.OS === 'android') {
      setShowDatePicker(true);
      setDatePickerMode('date');
    } else {
      setShowDatePicker(true);
    }
  };

  const openTaxMenu = () => setTaxMenuVisible(true);
  const closeTaxMenu = () => setTaxMenuVisible(false);

  const handleTaxSelect = (tax: string) => {
    setSelectedTax(tax);
    closeTaxMenu();
  };

  const handleDateChange = (event: any, selectedDate?: Date) => {
    if (Platform.OS === 'android') {
      setShowDatePicker(false);
    }
    if (selectedDate) {
      setAsOfDateStock(selectedDate);
    }
  };




  const renderPricingTab = () => (
    <View style={styles.tabContent}>
      <Text style={styles.sectionTitle}>Sale Price</Text>
      <SalePriceInputField
        salePrice={salePrice}
        onChangePrice={setSalePrice}
        selectedTaxType={selectedTaxType}
        onSelectTaxType={setSelectedTaxType}
      />

      {selectedTaxType === 'Without Tax' && (
        <DiscountPercentage
          discountValue={discount}                 // pass discount value
          onChangeDiscount={setDiscount}           // update handler
          discountType={discountType as 'AMOUNT' | 'PERCENTAGE'} // pass discount type
          onChangeDiscountType={setDiscountType}   // handler to change type
        />
      )}

      <Button
        icon="plus-circle-outline"
        mode="text"
        onPress={() => { }}
        style={styles.addButton}
        labelStyle={styles.addButtonLabel}
      >
        Add Wholesale Price
      </Button>

      <Divider style={styles.divider} />

      <Text style={styles.sectionTitle}>Purchase Price</Text>
      <TextInput
        label="Purchase Price"
        value={purchasePrice}
        onChangeText={setPurchasePrice}
        mode="outlined"
        style={styles.textInput}
        keyboardType="numeric"
      />

      <Divider style={styles.divider} />

      <Text style={styles.sectionTitle}>Taxes</Text>
      <Menu
        visible={taxMenuVisible}
        onDismiss={closeTaxMenu}
        anchor={
          <TouchableOpacity
            onPress={openTaxMenu}
            style={[styles.textInput, styles.taxInput]}
          >
            <Text>{selectedTax}</Text>
          </TouchableOpacity>
        }
      >
        <Menu.Item onPress={() => handleTaxSelect('None')} title="None" />
        <Menu.Item onPress={() => handleTaxSelect('GST 18%')} title="GST 18%" />
        <Menu.Item onPress={() => handleTaxSelect('VAT 5%')} title="VAT 5%" />
      </Menu>
    </View>
  );



  const renderStockTab = () => (
    <View style={styles.tabContent}>
      <TextInput
        label="Opening Stock"
        value={openingStock}
        onChangeText={setOpeningStock}
        mode="outlined"
        style={styles.textInput}
        keyboardType="numeric"
      />

      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>As of Date</Text>
        <TouchableOpacity
          style={[styles.textInput, styles.dateInput]}
          onPress={openDatePicker}
        >
          <Text style={styles.dateText}>{asOfDateStock.toLocaleDateString()}</Text>
          <Icon name="calendar-month" size={20} color="#666" style={styles.calendarIcon} />
        </TouchableOpacity>
        {(showDatePicker || Platform.OS === 'ios') && (
          <DateTimePicker
            value={asOfDateStock}
            mode={datePickerMode}
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            onChange={handleDateChange}
            minimumDate={new Date(2000, 0, 1)}
            maximumDate={new Date(2100, 0, 1)}
            themeVariant="light"
          />
        )}
      </View>

      <TextInput
        label="Price/Unit"
        value={pricePerUnit}
        onChangeText={setPricePerUnit}
        mode="outlined"
        style={styles.textInput}
        keyboardType="numeric"
      />

      <TextInput
        label="Min Stock Quantity"
        value={minStockQty}
        onChangeText={setMinStockQty}
        mode="outlined"
        style={styles.textInput}
        keyboardType="numeric"
      />

      <TextInput
        label="Item Location"
        value={itemLocation}
        onChangeText={setItemLocation}
        mode="outlined"
        style={styles.textInput}
        placeholder="e.g., Warehouse A, Shelf 3"
      />
    </View>
  );

  return (
    <View style={styles.container}>


      {/* pricing and stock  */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[
            styles.tabButton,
            activeTab === 'pricing' ? styles.activeTab : styles.inactiveTab,
          ]}
          onPress={() => setActiveTab('pricing')}
        >
          <Text
            style={[
              styles.tabButtonText,
              activeTab === 'pricing' ? styles.activeTabText : styles.inactiveTabText,
            ]}
          >
            Pricing
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.tabButton,
            activeTab === 'stock' ? styles.activeTab : styles.inactiveTab,
          ]}
          onPress={() => setActiveTab('stock')}
        >
          <Text
            style={[
              styles.tabButtonText,
              activeTab === 'stock' ? styles.activeTabText : styles.inactiveTabText,
            ]}
          >
            Stock
          </Text>
        </TouchableOpacity>
      </View>


      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollViewContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.contentContainer}>
          {activeTab === 'pricing' ? renderPricingTab() : renderStockTab()}
        </View>
      </ScrollView>
    </View>
  );
}

export default AddItemPricingStock;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  scrollView: {
    flex: 1,
  },
  scrollViewContent: {
    padding: 16,
    paddingBottom: 20,
  },
  contentContainer: {
    flex: 1,
  },
  tabContent: {
    flex: 1,
    paddingTop: 12,
  },
  inputGroup: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  tabContainer: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
    backgroundColor: '#fff',
  },
  tabButton: {
    flex: 1,
    paddingVertical: 14,
    backgroundColor: 'transparent',
    borderRadius: 0,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabButtonText: {
    fontSize: 15,
    fontWeight: '500',
    textAlign: 'center',
  },
  activeTab: {
    borderBottomColor: '#c6040a',
  },
  activeTabText: {
    color: '#c6040a',
    fontWeight: '600',
  },
  inactiveTabText: {
    color: '#666',
  },
  inactiveTab: {
    borderBottomColor: 'transparent',
    borderBottomWidth: 2,
  },

  sectionTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1a1a1a',
    marginTop: 8,
    marginBottom: 12,
  },
  textInput: {
    backgroundColor: '#fff',
    marginBottom: 16,
    color: '#111827', // Darker text for readability
  },
  dateInput: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    height: 48,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 4,
  },
  dateText: {
    fontSize: 16,
    color: '#1a1a1a',
  },
  calendarIcon: {
    marginLeft: 8,
  },
  taxInput: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 4,
    padding: 12,
    marginBottom: 16,
  },
  addButton: {
    alignSelf: 'flex-start',
    marginBottom: 16,
  },
  addButtonLabel: {
    fontSize: 14,
    color: '#1a73e8',
    fontWeight: '500',
  },
  divider: {
    height: 1,
    backgroundColor: '#4a90a4',
    marginVertical: 16,
  },
});