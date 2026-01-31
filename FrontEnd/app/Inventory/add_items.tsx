import React, { useState, useEffect } from 'react';
import CategorySelectorModal from './Models/categories';
import { View, Text, StyleSheet, TouchableOpacity, Switch, ScrollView, Platform, StatusBar, Modal, FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Item } from '../../services/inventoryService';
import { Icon, Button as RNEButton } from 'react-native-elements';
import { Button, Menu, Divider, TextInput, ActivityIndicator } from 'react-native-paper';
import { useNavigation } from '@react-navigation/native';
import { router, useLocalSearchParams } from 'expo-router';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../(tabs)/index';
import PricingStock from './layout/add-items-pricing-stock';
import ServicesForm from './layout/add-services';
import Mic from '../../components/App_Components/mic';
import DateTimePicker from '@react-native-community/datetimepicker';
import inventoryService, { HsnMaster } from '../../services/inventoryService';
import { getUserData } from '../../utils/auth';
import AddItemPricingStock from './layout/add-items-pricing-stock';
import { useAppAlert } from '../../components/App_Components/AppAlertProvider';



type AddItemScreenNavigationProp = NativeStackNavigationProp<RootStackParamList>;

const AddItemScreen = () => {
  const navigation = useNavigation<AddItemScreenNavigationProp>();
  const params = useLocalSearchParams<{ editMode?: string; item?: string }>();
  const isEditMode = params.editMode === 'true';

  const [isProduct, setIsProduct] = useState(true);
  const [itemName, setItemName] = useState('');
  const [itemCode, setItemCode] = useState('');
  const [itemCategory, setItemCategory] = useState('');
  const [isCategoryModalVisible, setIsCategoryModalVisible] = useState(false);
  const [hsnSacCode, setHsnSacCode] = useState('');
  const [categoryMenuVisible, setCategoryMenuVisible] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('Select Category');
  const [asOfDate, setAsOfDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showAdditionalFields, setShowAdditionalFields] = useState(false);

  const [categories, setCategories] = useState<Array<{ id: number, name: string }>>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isGeneratingCode, setIsGeneratingCode] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { showAlert } = useAppAlert();

  // Add these in AddItemScreen
  const [salePrice, setSalePrice] = useState('');
  const [discount, setDiscount] = useState('');
  const [purchasePrice, setPurchasePrice] = useState('');
  const [mrp, setMrp] = useState('');
  const [selectedTax, setSelectedTax] = useState('None');
  const [selectedTaxType, setSelectedTaxType] = useState('Without Tax');
  const [discountType, setDiscountType] = useState<'AMOUNT' | 'PERCENTAGE'>('PERCENTAGE');

  // Stock
  const [openingStock, setOpeningStock] = useState('');
  const [asOfDateStock, setAsOfDateStock] = useState(new Date());
  const [pricePerUnit, setPricePerUnit] = useState('');
  const [minStockQty, setMinStockQty] = useState('');
  const [itemLocation, setItemLocation] = useState('');

  // Add these with your other state declarations
  const [primaryUnit, setPrimaryUnit] = useState('PCS'); // Default unit
  const [secondaryUnit, setSecondaryUnit] = useState('');
  const [expiryDate, setExpiryDate] = useState(new Date()); // Also adding expiryDate which is used but not defined

  // HSN master modal state
  const [hsnModalVisible, setHsnModalVisible] = useState(false);
  const [hsnList, setHsnList] = useState<HsnMaster[]>([]);
  const [isHsnLoading, setIsHsnLoading] = useState(false);
  const [hsnSearchQuery, setHsnSearchQuery] = useState('');

  useEffect(() => {
    const loadCategories = async () => {
      try {
        const data = await inventoryService.getCategories();
        setCategories(data);
      } catch (err) {
        setError('Failed to load categories');
        console.error('Error loading categories:', err);
      } finally {
        setIsLoading(false);
      }
    };

    loadCategories();
  }, []);

  // Load item data for edit mode
  useEffect(() => {
    if (isEditMode && params.item) {
      try {
        const itemData = JSON.parse(params.item);

        // Pre-fill form fields with item data
        if (itemData.name) setItemName(itemData.name);
        if (itemData.code || itemData.itemCode) setItemCode(itemData.code || itemData.itemCode);
        if (itemData.category) {
          setItemCategory(typeof itemData.category === 'string' ? itemData.category : itemData.category.name);
          setSelectedCategory(typeof itemData.category === 'string' ? itemData.category : itemData.category.name);
        }
        if (itemData.hsnCode || itemData.hsnSacCode) setHsnSacCode(itemData.hsnCode || itemData.hsnSacCode);
        if (itemData.salePrice) setSalePrice(itemData.salePrice.toString());
        if (itemData.purchasePrice) setPurchasePrice(itemData.purchasePrice.toString());
        if (itemData.mrp || itemData.maximumRetailPrice) setMrp((itemData.mrp || itemData.maximumRetailPrice).toString());
        if (itemData.stock || itemData.currentStock || itemData.quantity) {
          setOpeningStock((itemData.stock || itemData.currentStock || itemData.quantity).toString());
        }
        if (itemData.primaryUnit || itemData.unit) setPrimaryUnit(itemData.primaryUnit || itemData.unit);
        if (itemData.secondaryUnit) setSecondaryUnit(itemData.secondaryUnit);
        if (itemData.taxRate) {
          const taxValue = typeof itemData.taxRate === 'number' ? itemData.taxRate.toString() : itemData.taxRate.replace(/[^0-9]/g, '');
          setSelectedTax(taxValue ? `GST ${taxValue}%` : 'None');
        }
        if (itemData.taxType) {
          setSelectedTaxType(itemData.taxType === 'with tax' ? 'With Tax' : 'Without Tax');
        }
        if (itemData.minStockQuantity != null) {
          setMinStockQty(itemData.minStockQuantity.toString());
        }
        if (itemData.itemLocation) {
          setItemLocation(itemData.itemLocation);
        }

        // Show additional fields when item name exists
        if (itemData.name) setShowAdditionalFields(true);
      } catch (err) {
        console.error('Error parsing item data:', err);
        showAlert({
          type: 'error',
          title: 'Error',
          message: 'Failed to load item data for editing',
        });
      }
    }
  }, [isEditMode, params.item]);

  const openCategoryMenu = () => setCategoryMenuVisible(true);
  const closeCategoryMenu = () => setCategoryMenuVisible(false);

  const handleCategorySelect = (category: { id: number, name: string }) => {
    setItemCategory(category.name);
    setSelectedCategory(category.name);
    closeCategoryMenu();
  };

  const handleItemNameChange = (text: string) => {
    setItemName(text);
    setShowAdditionalFields(text.length > 0);
  };

  // Auto-generate unique item code
  const handleAutoGenerateCode = async () => {
    try {
      setIsGeneratingCode(true);

      // Get user data
      const userData = await getUserData();
      if (!userData || !userData.id) {
        showAlert({
          type: 'error',
          title: 'Error',
          message: 'User not authenticated. Please login again.',
        });
        return;
      }

      // Fetch all items to get existing codes
      const allItems = await inventoryService.getItems();

      // Extract all existing item codes (filter out null/undefined)
      const existingCodes = new Set<string>();
      allItems.forEach((item: any) => {
        if (item.code && item.code.trim()) {
          existingCodes.add(item.code.trim().toUpperCase());
        }
      });

      // Generate a unique code
      let newCode = '';
      let counter = 1;
      const maxAttempts = 100000; // Prevent infinite loop (supports up to ITEM999999)

      // Start with ITEM001, ITEM002, etc.
      while (counter < maxAttempts) {
        // Format: ITEM001, ITEM002, ..., ITEM99999
        const paddedNum = counter < 100000
          ? counter.toString().padStart(5, '0')
          : counter.toString();
        newCode = `ITEM${paddedNum}`;

        // Check if code exists
        if (!existingCodes.has(newCode.toUpperCase())) {
          break;
        }
        counter++;
      }

      if (counter >= maxAttempts) {
        // If we've tried too many codes, use timestamp-based code
        const timestamp = Date.now().toString().slice(-8); // Last 8 digits
        newCode = `ITEM${timestamp}`;

        // Double check timestamp code doesn't exist
        let finalCounter = 1;
        while (existingCodes.has(newCode.toUpperCase()) && finalCounter < 100) {
          newCode = `ITEM${timestamp}${finalCounter}`;
          finalCounter++;
        }
      }

      // Set the generated code
      setItemCode(newCode);
    } catch (err: any) {
      console.error('Error generating item code:', err);
      showAlert({
        type: 'error',
        title: 'Error',
        message: 'Failed to generate item code. Please try again.',
      });
    } finally {
      setIsGeneratingCode(false);
    }
  };

  const handleMrpChange = (text: string) => {
    const oldMrp = mrp;
    setMrp(text);

    // Auto-sync salePrice if it's 0/empty or matches the old MRP
    if (!salePrice || salePrice === '0' || salePrice === oldMrp) {
      setSalePrice(text);
    }
  };

  const openDatePicker = () => {
    setShowDatePicker(true);
  };

  const onDateChange = (event: any, selectedDate?: Date) => {
    const currentDate = selectedDate || asOfDate;
    setShowDatePicker(Platform.OS === 'ios');
    setAsOfDate(currentDate);
  };

  const toggleSwitch = () => setIsProduct(previousState => !previousState);


  const [taxMenuVisible, setTaxMenuVisible] = useState(false);


  const openTaxMenu = () => setTaxMenuVisible(true);
  const closeTaxMenu = () => setTaxMenuVisible(false);

  type Tax = {
    id: string;
    name: string;
    rate: number;
  };


  const handleSave = async () => {
    if (!itemName.trim()) {
      showAlert({
        type: 'error',
        title: 'Error',
        message: 'Please enter an item name',
      });
      return;
    }

    try {
      setIsLoading(true);

      // Get user data to retrieve userId
      const userData = await getUserData();
      if (!userData || !userData.id) {
        showAlert({
          type: 'error',
          title: 'Error',
          message: 'User not authenticated. Please login again.',
        });
        return;
      }

      // Convert dates to ISO string format (YYYY-MM-DD) for backend
      const expiryDateISO = expiryDate.toISOString().split('T')[0];
      const asOfDateStockISO = asOfDateStock.toISOString().split('T')[0];

      if (isEditMode && params.item) {
        // EDIT MODE: Update existing item
        try {
          const itemData = JSON.parse(params.item);
          const itemId = Number(itemData.id);

          if (!itemId) {
            throw new Error('Invalid item ID for editing');
          }

          // Prepare update data with all required fields matching ItemRequestDTO
          const updateData: any = {
            name: itemName,
            code: itemCode || undefined,
            category: itemCategory || undefined,
            hsnSacCode: hsnSacCode || undefined,
            expiryDate: expiryDateISO, // Required field
            purchasePrice: purchasePrice ? Number(purchasePrice) : 0, // Required field
            maximumRetailPrice: mrp ? Number(mrp) : undefined,
            salePrice: salePrice ? Number(salePrice) : 0, // Required field
            salePriceMode: selectedTaxType === "With Tax" ? "WITH_TAX" : "WITHOUT_TAX", // Required field
            taxRate: selectedTax ? Number(selectedTax.replace(/[^0-9]/g, "")) || undefined : undefined,
            taxType: selectedTaxType.toLowerCase(),
            primaryUnit: primaryUnit,
            secondaryUnit: secondaryUnit || undefined,
          };

          // Add discount fields if discount is set
          if (discount) {
            updateData.discountType = discountType;
            if (discountType === "AMOUNT") {
              updateData.discountAmount = Number(discount);
              updateData.discountPercentage = undefined;
            } else {
              updateData.discountPercentage = Number(discount);
              updateData.discountAmount = undefined;
            }
          } else {
            updateData.discountType = undefined;
            updateData.discountAmount = undefined;
            updateData.discountPercentage = undefined;
          }

          // Update item
          await inventoryService.updateItem(itemId, updateData);

          // Also update inventory fields (minStockQuantity, itemLocation, etc.)
          try {
            await inventoryService.updateInventoryFields({
              itemId: itemId,
              minStockQuantity: minStockQty && minStockQty.trim() !== '' ? Number(minStockQty) : null,
              itemLocation: itemLocation && itemLocation.trim() !== '' ? itemLocation : null,
              userId: userData.id,
            });
          } catch (inventoryError: any) {
            // Log but don't fail the entire update if inventory update fails
            console.warn('Warning: Could not update inventory fields:', inventoryError);
          }

          // Handle success
          showAlert({
            type: 'success',
            title: 'Success',
            message: 'Item updated successfully',
            primaryLabel: 'OK',
            onPrimaryPress: () => router.back(),
          });
        } catch (err: any) {
          console.error('❌ Error updating item:', err);
          console.error('❌ Error details:', {
            status: err?.response?.status,
            data: err?.response?.data,
            message: err?.message,
            request: err?.config?.data,
          });
          const errorMessage = err?.response?.data?.message ||
            err?.response?.data?.error ||
            err?.message ||
            'Failed to update item. Please try again.';
          showAlert({
            type: 'error',
            title: 'Error',
            message: `${errorMessage} (Status: ${err?.response?.status || 'Unknown'})`,
          });
        }
      } else {
        // CREATE MODE: Create new item
        // Prepare inventory data with stock details and all item fields
        const inventoryData = {
          itemName: itemName,
          itemCode: itemCode || undefined,
          category: itemCategory || undefined,
          hsnSacCode: hsnSacCode || undefined,
          purchasePrice: purchasePrice ? Number(purchasePrice) : 0,
          maximumRetailPrice: mrp ? Number(mrp) : undefined,
          salePrice: salePrice ? Number(salePrice) : 0,
          salePriceMode: selectedTaxType === "With Tax" ? "WITH_TAX" : "WITHOUT_TAX",
          taxRate: selectedTax ? Number(selectedTax.replace(/[^0-9]/g, "")) || 0 : undefined,
          taxType: selectedTaxType.toLowerCase(),
          discountAmount: discountType === "AMOUNT" ? Number(discount) : undefined,
          discountPercentage: discountType === "PERCENTAGE" ? Number(discount) : undefined,
          discountType: discount ? discountType : undefined,
          primaryUnit: primaryUnit,
          secondaryUnit: secondaryUnit || undefined,
          quantity: Number(openingStock) || 1,
          expiryDate: expiryDateISO,
          openingStock: openingStock ? Number(openingStock) : 0,
          asOfDate: asOfDateStockISO,
          minStockQuantity: minStockQty && minStockQty.trim() !== '' ? Number(minStockQty) : null,
          reorderLevel: null, // Can be added later if needed
          itemLocation: itemLocation && itemLocation.trim() !== '' ? itemLocation : null,
          isActive: true,
          userId: userData.id,
        };

        const createdInventory = await inventoryService.createItemWithInventory(inventoryData as any);

        // Handle success
        showAlert({
          type: 'success',
          title: 'Success',
          message: 'Item and inventory created successfully',
          primaryLabel: 'OK',
          onPrimaryPress: () => router.back(),
        });
        // Reset form
        setItemName('');
        setItemCode('');
        setItemCategory('');
        setHsnSacCode('');
        setSelectedCategory('Select Category');
        setPurchasePrice('');
        setSalePrice('');
        setOpeningStock('');
        setAsOfDateStock(new Date());
        setMinStockQty('');
        setItemLocation('');
        setPricePerUnit('');
        setShowAdditionalFields(false);
      }
    } catch (err: any) {
      console.error('❌ Error creating item with inventory:', err);
      console.error('❌ Error details:', {
        status: err?.response?.status,
        data: err?.response?.data,
        message: err?.message
      });

      const errorMessage = err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.message ||
        'Failed to create item. Please try again.';

      showAlert({
        type: 'error',
        title: 'Error',
        message: `${errorMessage} (Status: ${err?.response?.status || 'Unknown'})`,
      });
    } finally {
      setIsLoading(false);
    }
  };



  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />

      {/* Header */}
      <SafeAreaView style={styles.headerSafeArea} edges={["top"]}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Icon name="arrow-back" size={24} color="#1a1a1a" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{isEditMode ? 'Edit Item' : 'Add Item'}</Text>
          {/* <View style={styles.headerIcons}>
              <TouchableOpacity>
                <Icon name="barcode-scan" type="material-community" size={24} color="#1a1a1a" />
              </TouchableOpacity>
              <TouchableOpacity>
                <Icon name="camera-alt" size={24} color="#1a1a1a" />
              </TouchableOpacity>
            </View> */}
        </View>
      </SafeAreaView>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollViewContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content}>
          {/* Product/Services Tabs */}
          <View style={styles.tabContainer}>
            <TouchableOpacity
              style={[styles.tab, isProduct && styles.activeTab]}
              onPress={() => setIsProduct(true)}
            >
              <Text style={[styles.tabText, isProduct && styles.activeTabText]}>Product</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.tab, styles.lockedTab]}
              disabled={true}
            >
              <View style={styles.lockedTabContent}>
                <Text style={[styles.tabText, styles.lockedTabText]}>Services</Text>
                <Icon name="lock" size={16} color="#999" style={styles.lockIcon} />
              </View>
            </TouchableOpacity>
          </View>

          {/* Form Fields */}
          <View style={styles.formSection}>
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Item Name <Text style={styles.requiredIndicator}>*</Text></Text>
              <View style={styles.inputRow}>
                <TextInput
                  style={styles.textInput}
                  placeholder="Enter item name"
                  value={itemName}
                  onChangeText={handleItemNameChange}
                  underlineColor="#E0E0E0"
                  activeUnderlineColor="#c6040a"
                />
                <Button
                  mode="contained"
                  style={[styles.selectUnitButton, { backgroundColor: styles.selectUnitButton.backgroundColor }]}
                  labelStyle={styles.selectUnitButtonText}
                  onPress={() => router.push('/Inventory/layout/select-unit')}
                >
                  Select Unit
                </Button>
              </View>
            </View>

            {/* Additional Fields that appear when typing */}
            {showAdditionalFields && (
              <>
                <Text style={styles.inputLabel}>Item Code <Text style={styles.requiredIndicator}></Text></Text>
                <View style={styles.inputRow}>
                  <TextInput
                    style={styles.textInput}
                    placeholder="Item Code / Barcode"
                    value={itemCode}
                    onChangeText={setItemCode}
                    underlineColor="#E0E0E0"
                    activeUnderlineColor="#c6040a"
                  />
                  <Button
                    mode="contained"
                    style={[styles.selectAutogenerateButton, { backgroundColor: styles.selectUnitButton.backgroundColor }]}
                    labelStyle={styles.selectUnitButtonText}
                    onPress={handleAutoGenerateCode}
                    disabled={isGeneratingCode}
                    loading={isGeneratingCode}
                  >
                    {isGeneratingCode ? 'Generating...' : 'Autogenerate'}
                  </Button>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Category</Text>
                  <TouchableOpacity
                    style={styles.categoryInput}
                    onPress={() => setIsCategoryModalVisible(true)}
                  >
                    <Text style={[styles.categoryText, !itemCategory && styles.placeholderText]}>
                      {itemCategory || 'Select Category'}
                    </Text>
                    <Icon name="keyboard-arrow-down" size={24} color="#666" />
                  </TouchableOpacity>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>HSN/SAC Code</Text>
                  <View style={styles.inputRow}>
                    <TextInput
                      style={styles.textInput}
                      placeholder="Enter HSN/SAC code"
                      value={hsnSacCode}
                      onChangeText={setHsnSacCode}
                      keyboardType="numeric"
                      underlineColor="#E0E0E0"
                      activeUnderlineColor="#c6040a"
                    />
                    <TouchableOpacity
                      style={styles.hsnSearchButton}
                      onPress={async () => {
                        try {
                          setIsHsnLoading(true);
                          const data = await inventoryService.getHsnMasterList();
                          setHsnList(data);
                          setHsnModalVisible(true);
                        } catch (err) {
                          console.error('Error loading HSN codes:', err);
                          showAlert({
                            type: 'error',
                            title: 'Error',
                            message: 'Failed to load HSN list. Please try again.',
                          });
                        } finally {
                          setIsHsnLoading(false);
                        }
                      }}
                    >
                      <Icon name="search" size={22} color="#ffffff" />
                    </TouchableOpacity>
                  </View>
                  {isHsnLoading && (
                    <View style={{ marginTop: 4 }}>
                      <ActivityIndicator size="small" />
                    </View>
                  )}
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>MRP</Text>
                  <TextInput
                    style={styles.textInput}
                    placeholder="Enter MRP"
                    value={mrp}
                    onChangeText={handleMrpChange}
                    keyboardType="numeric"
                    underlineColor="#E0E0E0"
                    activeUnderlineColor="#c6040a"
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Expiry Date</Text>
                  <TouchableOpacity
                    style={[styles.textInput, styles.dateInput]}
                    onPress={openDatePicker}
                  >
                    <Text style={styles.dateText}>{asOfDate.toLocaleDateString()}</Text>
                    <Icon name="calendar-month" size={20} color="#666" style={styles.calendarIcon} />
                  </TouchableOpacity>
                </View>

                {showDatePicker && (
                  <DateTimePicker
                    testID="dateTimePicker"
                    value={asOfDate}
                    mode="date"
                    display="default"
                    onChange={onDateChange}
                  />
                )}

                {/* Show AddItemPricingStock for products, ServicesForm for services */}
                {isProduct ? (
                  <AddItemPricingStock
                    salePrice={salePrice}
                    setSalePrice={setSalePrice}
                    discount={discount}
                    setDiscount={setDiscount}
                    purchasePrice={purchasePrice}
                    setPurchasePrice={setPurchasePrice}
                    selectedTax={selectedTax}
                    setSelectedTax={setSelectedTax}
                    selectedTaxType={selectedTaxType}
                    setSelectedTaxType={setSelectedTaxType}
                    discountType={discountType}
                    setDiscountType={setDiscountType}
                    openingStock={openingStock}
                    setOpeningStock={setOpeningStock}
                    asOfDateStock={asOfDateStock}
                    setAsOfDateStock={setAsOfDateStock}
                    pricePerUnit={pricePerUnit}
                    setPricePerUnit={setPricePerUnit}
                    minStockQty={minStockQty}
                    setMinStockQty={setMinStockQty}
                    itemLocation={itemLocation}
                    setItemLocation={setItemLocation}
                  />
                ) : (
                  <ServicesForm />
                )}
              </>
            )}
          </View>
        </View>
      </ScrollView>

      {/* mic button  */}
      {/* <Mic /> */}

      {/* Footer Buttons */}
      <SafeAreaView style={styles.footerSafeArea} edges={["bottom"]}>
        <View style={styles.footer}>
          <RNEButton
            title="Cancel"
            type="outline"
            containerStyle={styles.buttonContainer}
            buttonStyle={styles.cancelButton}
            titleStyle={styles.cancelButtonText}
            onPress={() => navigation.goBack()}
          />

          <RNEButton
            title={isEditMode ? 'Update' : 'Save'}
            containerStyle={styles.buttonContainer}
            buttonStyle={styles.saveButton}
            titleStyle={styles.saveButtonText}
            onPress={handleSave}
            loading={isLoading}
            disabled={isLoading}
          />
        </View>
      </SafeAreaView>


      <CategorySelectorModal
        visible={isCategoryModalVisible}
        onClose={() => setIsCategoryModalVisible(false)}
        onApply={(category) => {
          if (category) {
            setItemCategory(category);
          }
          setIsCategoryModalVisible(false);
        }}
      />

      {/* HSN selection modal */}
      <Modal
        visible={hsnModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setHsnModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <Text style={styles.modalTitle}>Select HSN Code</Text>

            {/* Search input inside HSN modal */}
            <TextInput
              style={styles.modalSearchInput}
              placeholder="Search by HSN code or item name"
              value={hsnSearchQuery}
              onChangeText={setHsnSearchQuery}
              underlineColor="#E0E0E0"
              activeUnderlineColor="#c6040a"
            />

            <FlatList
              data={hsnList.filter((item) => {
                if (!hsnSearchQuery.trim()) return true;
                const q = hsnSearchQuery.toLowerCase();
                return (
                  (item.hsnCode && item.hsnCode.toLowerCase().includes(q)) ||
                  (item.itemName && item.itemName.toLowerCase().includes(q)) ||
                  (item.itemCode && item.itemCode.toLowerCase().includes(q))
                );
              })}
              keyExtractor={(item) => String(item.id)}
              ItemSeparatorComponent={() => <View style={styles.modalSeparator} />}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.modalItem}
                  onPress={() => {
                    setHsnSacCode(item.hsnCode);
                    // Auto-set tax in the UI as well (if taxRate is present)
                    if (item.taxRate != null) {
                      const rate = Number(item.taxRate);
                      if (!isNaN(rate)) {
                        setSelectedTax(`GST ${rate}%`);
                      }
                    }
                    setHsnModalVisible(false);
                  }}
                >
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <View style={{ flex: 1, paddingRight: 8 }}>
                      <Text style={styles.modalItemCode}>{item.hsnCode}</Text>
                      {item.itemName ? (
                        <Text style={styles.modalItemName} numberOfLines={2}>
                          {item.itemName}
                        </Text>
                      ) : null}
                    </View>
                    {item.taxRate != null && (
                      <View style={styles.modalTaxBadge}>
                        <Text style={styles.modalTaxText}>{`${item.taxRate}%`}</Text>
                      </View>
                    )}
                  </View>
                </TouchableOpacity>
              )}
              ListEmptyComponent={() => (
                !isHsnLoading && (
                  <View style={styles.modalEmptyContainer}>
                    <Text style={styles.modalEmptyText}>No HSN codes found.</Text>
                  </View>
                )
              )}
            />

            <View style={styles.modalFooter}>
              <RNEButton
                title="Close"
                onPress={() => setHsnModalVisible(false)}
                buttonStyle={styles.modalCloseButton}
                titleStyle={styles.modalCloseButtonText}
              />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  headerSafeArea: {
    backgroundColor: '#fff',
    zIndex: 10,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
    minHeight: 56,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'flex-start',
  },
  headerTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: '600',
    color: '#1a1a1a',
    textAlign: 'center',
    marginHorizontal: 16,
  },
  headerIcons: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 16,
    minWidth: 80,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  scrollView: {
    flex: 1,
  },
  scrollViewContent: {
    flexGrow: 1,
    paddingBottom: 120, // Extra padding for footer
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: '#f0f0f0',
    borderRadius: 8,
    padding: 4,
    marginBottom: 20,
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 6,
  },
  activeTab: {
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  tabText: {
    fontSize: 15,
    color: '#666',
    fontWeight: '500',
  },
  activeTabText: {
    color: '#c6040a',
    fontWeight: '600',
  },
  lockedTab: {
    opacity: 0.6,
    position: 'relative',
  },
  lockedTabContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  lockedTabText: {
    color: '#999',
  },
  lockIcon: {
    marginLeft: 0,
  },
  formSection: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    elevation: 1,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
    marginBottom: 6,
  },
  requiredIndicator: {
    color: '#c6040a',
  },
  inputGroup: {
    marginBottom: 16,
  },
  categorySelector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 4,
    paddingHorizontal: 12,
    paddingVertical: 10,
    height: 48,
  },
  categoryText: {
    fontSize: 16,
    color: '#1a1a1a',
  },
  categoryInput: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#f8f9fa',
    borderColor: '#E0E0E0',
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    height: 50,
  },

  placeholderText: {
    color: '#999',
  },
  menuItemText: {
    fontSize: 16,
    color: '#1a1a1a',
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  textInput: {
    backgroundColor: '#f8f9fa',
    borderColor: '#000',
    borderRadius: 8,
    fontSize: 15,
    flex: 1,
    color: '#111827', // Darker text for readability
  },
  selectUnitButton: {
    backgroundColor: '#c6040a',
    borderRadius: 6,
    paddingHorizontal: 4,
    height: 50,
    marginLeft: 8,
  },
  selectAutogenerateButton: {
    backgroundColor: '#c6040a',
    borderRadius: 6,
    paddingHorizontal: 4,
    height: 50,
    marginLeft: 8,
  },
  selectUnitButtonText: {
    color: '#ffffff',
    fontSize: 14,
    top: 5,
    textAlign: 'center',
    fontWeight: '500',
  },
  footerSafeArea: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 10,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#fff',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
  },

  buttonContainer: {
    padding: 5,
    flex: 1,
    marginHorizontal: 5,
  },

  cancelButton: {
    borderColor: '#ccc',
    borderWidth: 1,
    backgroundColor: '#fff',
    borderRadius: 8,
    paddingVertical: 12,
  },

  cancelButtonText: {
    color: '#c6040a',
    fontWeight: '600',
    fontSize: 16,
  },

  saveButton: {
    backgroundColor: '#c6040a',
    borderRadius: 8,
    paddingVertical: 12,
  },

  saveButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 16,
  },
  dateInput: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    height: 48,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 4,
  },
  dateText: {
    fontSize: 16,
    color: '#1a1a1a',
  },
  calendarIcon: {
    marginLeft: 8,
  },
  hsnSearchButton: {
    backgroundColor: '#c6040a',
    borderRadius: 8,
    paddingHorizontal: 12,
    height: 50,
    marginLeft: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modalContainer: {
    backgroundColor: '#fff',
    borderRadius: 12,
    width: '100%',
    maxHeight: '80%',
    padding: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
    color: '#1a1a1a',
    textAlign: 'center',
  },
  modalSearchInput: {
    marginBottom: 8,
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    color: '#111827', // Darker text for readability
  },
  modalSeparator: {
    height: 1,
    backgroundColor: '#E0E0E0',
    marginVertical: 4,
  },
  modalItem: {
    paddingVertical: 8,
  },
  modalItemCode: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1a1a1a',
  },
  modalItemName: {
    fontSize: 13,
    color: '#555',
    marginTop: 2,
  },
  modalTaxBadge: {
    backgroundColor: '#c6040a',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
    alignSelf: 'center',
  },
  modalTaxText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  modalEmptyContainer: {
    paddingVertical: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalEmptyText: {
    color: '#777',
    fontSize: 14,
  },
  modalFooter: {
    marginTop: 12,
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  modalCloseButton: {
    backgroundColor: '#c6040a',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  modalCloseButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
});

export default AddItemScreen;