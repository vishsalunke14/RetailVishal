import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, ScrollView, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { PageHeader } from '../Components/PageHeader';
import { PartyAutocomplete } from '../Components/PartyAutocomplete';
import { DocumentNumberInput } from '../Components/DocumentNumberInput';
import { TransactionDatePicker } from '../Components/TransactionDatePicker';
import { AmountInput } from '../Components/AmountInput';
import { useAmountSanitizer } from '../Hooks/useAmountSanitizer';
import { useDocumentNumber } from '../Hooks/useDocumentNumber';
import { getUserData } from '@/utils/auth';
import { getItems, type ItemDTO } from '@/services/item';
import { createPurchaseOrder, type PurchaseOrderDTO, type PurchaseOrderItemDTO } from '@/services/purchaseOrderService';
import { useAppAlert } from '@/components/App_Components/AppAlertProvider';

type ItemLine = {
  itemId: number;
  itemName: string;
  quantity: string;
  unit: string;
  rate: string;
  discount: string;
  tax: string;
  total: string;
  taxIncluded: boolean;
};

const formatDisplayDate = (dateValue: Date = new Date()) => {
  const dd = dateValue.getDate().toString().padStart(2, '0');
  const mm = (dateValue.getMonth() + 1).toString().padStart(2, '0');
  const yyyy = dateValue.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
};

const PurchaseOrder: React.FC = () => {
  const { showAlert } = useAppAlert();
  const [userId, setUserId] = React.useState<number | null>(null);
  const [isSaving, setIsSaving] = React.useState(false);
  const [date, setDate] = React.useState(() => formatDisplayDate());
  const [partyName, setPartyName] = React.useState('');
  const [selectedSupplierId, setSelectedSupplierId] = React.useState<number | null>(null);
  const [dueDate, setDueDate] = React.useState(() => formatDisplayDate());
  const [totalAmount, setTotalAmount] = React.useState('');
  const [showMoreOptions, setShowMoreOptions] = React.useState(false);
  const [showAddItemSheet, setShowAddItemSheet] = React.useState(false);
  const [items, setItems] = React.useState<ItemLine[]>([]);
  const [supplierBalance, setSupplierBalance] = React.useState<number | null>(null);

  const { sanitizeInteger, sanitizeDecimal } = useAmountSanitizer();
  const documentNumber = useDocumentNumber({ initialNumber: '1' });
  
  // Item autocomplete state
  const [itemSuggestions, setItemSuggestions] = React.useState<ItemDTO[]>([]);
  const [showItemSuggestions, setShowItemSuggestions] = React.useState(false);
  const [isLoadingItems, setIsLoadingItems] = React.useState(false);

  // Add Items sheet state
  const [itemName, setItemName] = React.useState('');
  const [quantity, setQuantity] = React.useState('');
  const [unit, setUnit] = React.useState('Unit');
  const [rate, setRate] = React.useState('');
  const [taxMode, setTaxMode] = React.useState<'Without Tax' | 'With Tax'>('Without Tax');
  const [showUnitSheet, setShowUnitSheet] = React.useState(false);
  const [unitSearchQuery, setUnitSearchQuery] = React.useState('');
  const [showTaxSheet, setShowTaxSheet] = React.useState(false);
  const [discountInput, setDiscountInput] = React.useState('');
  const [isDiscountPercent, setIsDiscountPercent] = React.useState(true);
  const [gstRate, setGstRate] = React.useState<number>(18);

  const UNIT_OPTIONS = React.useMemo(
    () => [
      { label: 'BAGS', abbr: 'Bag' },
      { label: 'BOTTLES', abbr: 'Btl' },
      { label: 'BOX', abbr: 'Box' },
      { label: 'BUNDLES', abbr: 'Bdl' },
      { label: 'CANS', abbr: 'Can' },
      { label: 'CARTONS', abbr: 'Ctn' },
      { label: 'DOZENS', abbr: 'Dzn' },
      { label: 'GRAMMES', abbr: 'Gm' },
      { label: 'KILOGRAMS', abbr: 'Kg' },
      { label: 'LITRE', abbr: 'Ltr' },
      { label: 'METERS', abbr: 'Mtr' },
      { label: 'MILLILITRE', abbr: 'Ml' },
      { label: 'NUMBERS', abbr: 'Nos' },
      { label: 'PACKS', abbr: 'Pac' },
      { label: 'PAIRS', abbr: 'Prs' },
      { label: 'PIECES', abbr: 'Pcs' },
      { label: 'QUINTAL', abbr: 'Qtl' },
      { label: 'ROLLS', abbr: 'Rol' },
      { label: 'SQUARE FEET', abbr: 'Sqf' },
      { label: 'SQUARE METERS', abbr: 'Sqm' },
      { label: 'TABLETS', abbr: 'Tbs' },
      { label: 'Unit', abbr: 'Unit' },
    ],
    []
  );


  // Load user data and suppliers on mount
  React.useEffect(() => {
    const fetchUser = async () => {
      try {
        const data = await getUserData();
        if (data?.id) {
          setUserId(Number(data.id));
        }
      } catch (error) {
        console.error('Failed to load user data', error);
      }
    };
    fetchUser();
  }, []);

  const handlePartySelect = (party: any) => {
    setPartyName(party.name || '');
    setSelectedSupplierId(party.id);
    if (party.balance != null || party.openingBalance != null) {
      setSupplierBalance(Number(party.balance ?? party.openingBalance));
    } else {
      setSupplierBalance(null);
    }
  };

  // Debounced search for items
  React.useEffect(() => {
    const term = (itemName || "").trim();
    if (!term || term.length < 2) {
      setItemSuggestions([]);
      setShowItemSuggestions(false);
      return;
    }

    const searchTimeout = setTimeout(async () => {
      setIsLoadingItems(true);
      try {
        const results = await getItems(term);
        // Filter items client-side to ensure only matching items are shown
        const searchTermLower = term.toLowerCase();
        const filtered = (results || []).filter((it) => 
          it.name.toLowerCase().includes(searchTermLower)
        );
        setItemSuggestions(filtered);
        setShowItemSuggestions(filtered.length > 0);
      } catch (error) {
        console.error('Error searching items:', error);
        setItemSuggestions([]);
        setShowItemSuggestions(false);
      } finally {
        setIsLoadingItems(false);
      }
    }, 300);

    return () => clearTimeout(searchTimeout);
  }, [itemName]);

  const handleItemSelect = (selectedItem: ItemDTO) => {
    setItemName(selectedItem.name);
    setShowItemSuggestions(false);
    
    // Auto-populate rate from unitPrice or finalPrice
    if (selectedItem.unitPrice != null) {
      setRate(selectedItem.unitPrice.toString());
    } else if (selectedItem.finalPrice != null) {
      setRate(selectedItem.finalPrice.toString());
    }
  };

  const calculateItemTotal = () => {
    const sub = (parseFloat(rate) || 0) * (parseFloat(quantity) || 0);
    const d = parseFloat(discountInput) || 0;
    const discAmt = isDiscountPercent ? (sub * d) / 100 : d;
    const taxable = Math.max(sub - discAmt, 0);
    const taxAmt = (taxable * gstRate) / 100;
    return (taxable + taxAmt).toFixed(2);
  };

  // Calculate total from items
  React.useEffect(() => {
    const total = items.reduce((sum, item) => {
      const qty = parseFloat(item.quantity) || 0;
      const rate = parseFloat(item.rate) || 0;
      const discount = parseFloat(item.discount) || 0;
      const subtotal = qty * rate;
      const discountAmount = discount;
      const taxable = Math.max(subtotal - discountAmount, 0);
      const tax = parseFloat(item.tax) || 0;
      const itemTotal = taxable + tax;
      return sum + itemTotal;
    }, 0);
    setTotalAmount(total.toFixed(2));
  }, [items]);

  // Add item to list
  const addItemToList = () => {
    if (!itemName.trim() || !quantity.trim() || !rate.trim()) {
      showAlert({
        type: 'error',
        title: 'Validation Error',
        message: 'Please fill in Item Name, Quantity, and Rate',
      });
      return;
    }

    // Try to find item from suggestions, but don't require it
    const selectedItem = itemSuggestions.find(i => i.name === itemName);
    const itemId = selectedItem?.id || 0; // Use 0 if not found, backend might handle it

    const qty = parseFloat(quantity) || 0;
    const rateVal = parseFloat(rate) || 0;
    const discount = parseFloat(discountInput) || 0;
    const subtotal = qty * rateVal;
    const discountAmount = isDiscountPercent ? (subtotal * discount) / 100 : discount;
    const taxable = Math.max(subtotal - discountAmount, 0);
    const taxAmount = (taxable * gstRate) / 100;
    const itemTotal = taxable + taxAmount;

    const newItem: ItemLine = {
      itemId: itemId,
      itemName: itemName,
      quantity: quantity,
      unit: unit,
      rate: rate,
      discount: discountAmount.toFixed(2),
      tax: taxAmount.toFixed(2),
      total: itemTotal.toFixed(2),
      taxIncluded: taxMode === 'With Tax',
    };

    setItems([...items, newItem]);
    
    // Reset form
    setItemName('');
    setQuantity('');
    setRate('');
    setDiscountInput('');
    setUnit('Unit');
    setTaxMode('Without Tax');
    setGstRate(18);
    setShowItemSuggestions(false);
    setItemSuggestions([]);
    setShowAddItemSheet(false);
  };

  // Remove item from list
  const removeItem = (index: number) => {
    setItems(items.filter((_, i) => i !== index));
  };

  // Convert date string DD/MM/YYYY to ISO format
  const convertToISODate = (dateStr: string): string => {
    const [dd, mm, yyyy] = dateStr.split('/');
    return `${yyyy}-${mm}-${dd}`;
  };

  // Handle form submission
  const handleSave = async (saveAndNew: boolean = false) => {
    if (!selectedSupplierId) {
      showAlert({
        type: 'error',
        title: 'Validation Error',
        message: 'Please select a supplier',
      });
      return;
    }

    if (!userId) {
      showAlert({
        type: 'error',
        title: 'Error',
        message: 'User not authenticated',
      });
      return;
    }

    try {
      setIsSaving(true);

      const orderItems: PurchaseOrderItemDTO[] = items.map(item => {
        const qty = parseFloat(item.quantity) || 0;
        const rateVal = parseFloat(item.rate) || 0;
        const discount = parseFloat(item.discount) || 0;
        const subtotal = qty * rateVal;
        const discountAmount = discount;
        const taxable = Math.max(subtotal - discountAmount, 0);
        const tax = parseFloat(item.tax) || 0;
        const amount = taxable + tax;

        return {
          itemId: item.itemId,
          quantity: qty,
          unit: item.unit,
          rate: rateVal,
          taxIncluded: item.taxIncluded,
          amount: amount,
        };
      });

      const orderData: PurchaseOrderDTO = {
        supplierId: selectedSupplierId,
        partyName: partyName,
        dueDate: convertToISODate(dueDate),
        totalAmount: parseFloat(totalAmount) || 0,
        advanceAmount: 0,
        balanceDue: parseFloat(totalAmount) || 0,
        items: orderItems,
      };

      await createPurchaseOrder(orderData);
      
      showAlert({
        type: 'success',
        title: 'Success',
        message: 'Purchase Order created successfully',
        primaryLabel: 'OK',
        onPrimaryPress: () => {
          if (saveAndNew) {
            // Reset form for new entry
            setPartyName('');
            setSelectedSupplierId(null);
            setItems([]);
            setTotalAmount('');
            documentNumber.setDocumentNo((parseInt(documentNumber.documentNo) + 1).toString());
          } else {
            router.back();
          }
        },
      });
    } catch (error: any) {
      console.error('Error creating purchase order:', error);
      showAlert({
        type: 'error',
        title: 'Error',
        message: error.response?.data?.message || 'Failed to create purchase order',
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
      <PageHeader title="Purchase Order" />

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.section}>
          <View style={styles.row2}>
            <View style={styles.col}>
              <DocumentNumberInput
                value={documentNumber.documentNo}
                onChange={documentNumber.setDocumentNo}
                documentType="order"
              />
            </View>
            <View style={styles.col}>
              <TransactionDatePicker value={date} onChange={setDate} label="Date" />
            </View>
          </View>
        </View>

        <View style={styles.separator} />

        <View style={styles.fieldGroup}>
          <View style={styles.supplierNameRow}>
            <View style={{ flex: 1, marginRight: supplierBalance != null ? 8 : 0 }}>
              <PartyAutocomplete
                value={partyName}
                onChange={setPartyName}
                onSelectParty={handlePartySelect}
                partyType="supplier"
                userId={userId}
                label="Party Name (Supplier) *"
                placeholder="Search supplier..."
                showBalance={false}
                required={!selectedSupplierId}
              />
            </View>
            {supplierBalance != null && (
              <View style={styles.balanceContainer}>
                <Text style={styles.balanceLabel}>Party Balance</Text>
                <Text style={[
                  styles.balanceText,
                  supplierBalance < 0 && styles.balanceTextNegative
                ]}>
                  ₹{supplierBalance.toFixed(2)}
                </Text>
              </View>
            )}
          </View>
        </View>

        <View style={styles.fieldGroup}>
          <TransactionDatePicker value={dueDate} onChange={setDueDate} label="Due Date" />
        </View>

        {/* Items List */}
        {items.length > 0 && (
          <View style={styles.itemsListContainer}>
            <Text style={styles.itemsListTitle}>Items ({items.length})</Text>
            {items.map((item, index) => (
              <View key={index} style={styles.itemRow}>
                <View style={styles.itemRowLeft}>
                  <Text style={styles.itemRowName}>{item.itemName}</Text>
                  <Text style={styles.itemRowDetails}>
                    {item.quantity} {item.unit} × ₹{item.rate} = ₹{item.total}
                  </Text>
                </View>
                <TouchableOpacity onPress={() => removeItem(index)} style={styles.itemRemoveBtn}>
                  <Ionicons name="close-circle" size={20} color="#c6040a" />
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}

        {/* Add Items */}
        <TouchableOpacity style={styles.addItemsRow} onPress={() => setShowAddItemSheet(true)}>
          <Ionicons name="add-circle" size={16} color="#c6040a" />
          <Text style={styles.addItemsText}>Add Items</Text>
          <Text style={styles.addItemsOptional}> (Optional)</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.barcodeButton}>
          <Ionicons name="barcode-outline" size={24} color="#333" />
        </TouchableOpacity>

        <View style={styles.totalSection}>
          <Text style={styles.totalLabel}>Total Amount</Text>
          <View style={styles.amountRight}>
            <Text style={styles.currency}>₹</Text>
            <View style={styles.amountInputContainer}>
              <AmountInput
                value={totalAmount}
                onChange={setTotalAmount}
                placeholder="0"
                allowDecimals={true}
              />
              <View style={styles.amountUnderline} />
            </View>
          </View>
        </View>
      </ScrollView>

      {/* Footer */}
      <SafeAreaView style={styles.footer} edges={["bottom"]}>
        <TouchableOpacity 
          style={[styles.saveNewButton, isSaving && styles.buttonDisabled]} 
          onPress={() => handleSave(true)}
          disabled={isSaving}
        >
          {isSaving ? (
            <ActivityIndicator size="small" color="#333" />
          ) : (
            <Text style={styles.saveNewText}>Save & New</Text>
          )}
        </TouchableOpacity>
        <TouchableOpacity 
          style={[styles.saveButton, isSaving && styles.buttonDisabled]} 
          onPress={() => handleSave(false)}
          disabled={isSaving}
        >
          {isSaving ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Text style={styles.saveText}>Save</Text>
          )}
        </TouchableOpacity>
        <TouchableOpacity style={styles.shareFloatingButton} onPress={() => setShowMoreOptions(true)}>
          <Ionicons name="share" size={20} color="#fff" />
        </TouchableOpacity>
      </SafeAreaView>


      {/* More Options Sheet */}
      {showMoreOptions && (
        <View style={styles.modalOverlay}>
          <View style={styles.moreOptionsSheet}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>More Options</Text>
              <TouchableOpacity onPress={() => setShowMoreOptions(false)}>
                <Ionicons name="close" size={22} color="#333" />
              </TouchableOpacity>
            </View>
            <TouchableOpacity style={styles.optionRow}><Text style={styles.optionText}>Share</Text></TouchableOpacity>
            <TouchableOpacity style={styles.optionRow}><Text style={styles.optionText}>Print</Text></TouchableOpacity>
          </View>
        </View>
      )}


      {/* Add Items Sheet */}
      {showAddItemSheet && (
        <View style={styles.fullscreenSheetOverlay}>
          <SafeAreaView style={styles.fullscreenSheet} edges={["top", "left", "right"]}>
            <View style={styles.addHeader}>
              <TouchableOpacity onPress={() => {
                setShowAddItemSheet(false);
                setShowItemSuggestions(false);
                setItemSuggestions([]);
              }}>
                <Ionicons name="arrow-back" size={24} color="#333" />
              </TouchableOpacity>
              <Text style={styles.addHeaderTitle}>Add Items to Purchase Order</Text>
              <TouchableOpacity onPress={() => router.push('/Add_Transaction/Sale_Transaction/Item_Settings' as any)}>
                <Ionicons name="settings-outline" size={22} color="#333" />
              </TouchableOpacity>
            </View>

            <ScrollView 
              contentContainerStyle={styles.addContent}
              keyboardShouldPersistTaps="handled"
              nestedScrollEnabled
            >
              <Text style={styles.smallLabel}>Item Name</Text>
              <View style={styles.bigInputWrapper}>
                <TextInput
                  style={styles.bigInput}
                  value={itemName}
                  onChangeText={(text) => {
                    setItemName(text);
                  }}
                  onFocus={() => {
                    const term = (itemName || "").trim();
                    if (term && term.length >= 2) {
                      // Trigger search on focus if there's already text
                      setIsLoadingItems(true);
                      getItems(term)
                        .then((results) => {
                          // Filter items client-side to ensure only matching items are shown
                          const searchTermLower = term.toLowerCase();
                          const filtered = (results || []).filter((it) => 
                            it.name.toLowerCase().includes(searchTermLower)
                          );
                          setItemSuggestions(filtered);
                          setShowItemSuggestions(filtered.length > 0);
                        })
                        .catch((error) => {
                          console.error('Error searching items:', error);
                          setItemSuggestions([]);
                          setShowItemSuggestions(false);
                        })
                        .finally(() => {
                          setIsLoadingItems(false);
                        });
                    }
                  }}
                  placeholder="e.g. Chocolate Cake"
                  autoCapitalize="words"
                />
                {isLoadingItems && (
                  <View style={styles.loadingIndicator}>
                    <ActivityIndicator size="small" color="#c6040a" />
                  </View>
                )}
              </View>
              
              {/* Item Suggestions Dropdown */}
              {showItemSuggestions && itemSuggestions.length > 0 && (
                <View style={styles.suggestionsContainer}>
                  <ScrollView 
                    style={styles.suggestionsScrollView}
                    keyboardShouldPersistTaps="handled"
                    nestedScrollEnabled
                  >
                    {itemSuggestions.map((item, index) => (
                      <TouchableOpacity
                        key={`${item.id || index}-${item.name}`}
                        style={styles.suggestionItem}
                        onPress={() => handleItemSelect(item)}
                      >
                        <View style={styles.suggestionContent}>
                          <Text style={styles.suggestionName}>{item.name}</Text>
                          {(item.unitPrice != null || item.finalPrice != null) && (
                            <Text style={styles.suggestionPrice}>
                              ₹{Number(item.unitPrice ?? item.finalPrice ?? 0).toFixed(2)}
                            </Text>
                          )}
                        </View>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>
              )}

              <View style={styles.row2Inline}>
                <View style={[styles.colBox, { marginRight: 10 }]}>
                  <Text style={styles.smallLabel}>Quantity</Text>
                  <View style={styles.inputBox}>
                    <TextInput
                      style={[styles.inputBoxText, { flex: 1 }]}
                      value={quantity}
                      onChangeText={(t) => setQuantity(sanitizeDecimal(t))}
                      keyboardType="numeric"
                      editable={true}
                      selectTextOnFocus={false}
                      placeholder="0"
                      placeholderTextColor="#999"
                    />
                  </View>
                </View>
                <View style={[styles.colBox, { marginLeft: 10 }]}>
                  <Text style={styles.smallLabel}>Unit</Text>
                  <TouchableOpacity style={[styles.inputBox, { justifyContent: 'space-between' }]} onPress={() => setShowUnitSheet(true)}>
                    <Text style={[styles.inputBoxText, { color: '#666' }]}>{unit}</Text>
                    <Ionicons name="chevron-down" size={16} color="#666" />
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.row2Inline}>
                <View style={[styles.colBox, { marginRight: 10 }]}>
                  <Text style={styles.smallLabel}>Rate (Price/Unit)</Text>
                  <View style={styles.inputBox}>
                    <TextInput
                      style={[styles.inputBoxText, { flex: 1 }]}
                      value={rate}
                      onChangeText={(t) => setRate(sanitizeDecimal(t))}
                      keyboardType="numeric"
                      editable={true}
                      selectTextOnFocus={false}
                      placeholder="0.00"
                      placeholderTextColor="#999"
                    />
                  </View>
                </View>
                <View style={[styles.colBox, { marginLeft: 10 }]}>
                  <Text style={styles.smallLabel}>{' '}</Text>
                  <TouchableOpacity style={styles.inputBox} onPress={() => setShowTaxSheet(true)}>
                    <Text style={styles.inputBoxText}>{taxMode}</Text>
                    <Ionicons name="chevron-down" size={16} color="#666" />
                  </TouchableOpacity>
                </View>
              </View>

              {(quantity.trim() !== '' || rate.trim() !== '') && (
                <View style={styles.totalsCard}>
                  <Text style={styles.totalsTitle}>Totals & Taxes</Text>

                  <View style={styles.totalsRow}>
                    <View style={styles.totalsLeft}>
                      <Text style={styles.totalsLabel}>Subtotal</Text>
                      <Text style={styles.totalsHint}>(Rate x Qty)</Text>
                    </View>
                    <Text style={styles.totalsValue}>₹ {((parseFloat(rate) || 0) * (parseFloat(quantity) || 0)).toFixed(2)}</Text>
                  </View>

                  <View style={styles.totalsRow}>
                    <Text style={styles.totalsLabel}>Discount</Text>
                    <View style={styles.discountRight}>
                      <View style={[styles.inputBox, { minWidth: 90, marginRight: 8 }]}>
                        <TextInput
                          style={styles.inputBoxText}
                          value={discountInput}
                          onChangeText={(t) => setDiscountInput(sanitizeDecimal(t))}
                          keyboardType="numeric"
                          placeholder={isDiscountPercent ? '0' : '0.00'}
                        />
                      </View>
                      <TouchableOpacity style={[styles.discountToggle, isDiscountPercent ? styles.discountToggleActive : undefined]} onPress={() => setIsDiscountPercent(p => !p)}>
                        <Text style={[styles.discountToggleText, isDiscountPercent ? styles.discountToggleTextActive : undefined]}>{isDiscountPercent ? '%' : '₹'}</Text>
                      </TouchableOpacity>
                      <View style={[styles.inputBox, { minWidth: 90, marginLeft: 8 }]}>
                        <Text style={styles.inputBoxText}>₹ {(() => {
                          const sub = (parseFloat(rate) || 0) * (parseFloat(quantity) || 0);
                          const d = parseFloat(discountInput) || 0;
                          const amt = isDiscountPercent ? (sub * d) / 100 : d;
                          return amt.toFixed(2);
                        })()}</Text>
                      </View>
                    </View>
                  </View>

                  <View style={styles.totalsRow}>
                    <Text style={styles.totalsLabel}>Tax %</Text>
                    <View style={styles.discountRight}>
                      <TouchableOpacity style={[styles.inputBox, styles.dropdownBox]} onPress={() => setShowTaxSheet(true)}>
                        <Text style={styles.inputBoxText}>{`GST@${gstRate}%`}</Text>
                        <Ionicons name="chevron-down" size={16} color="#666" />
                      </TouchableOpacity>
                      <View style={[styles.inputBox, { minWidth: 90, marginLeft: 8, opacity: 0.9 }]}>
                        <Text style={styles.inputBoxText}>₹ {(() => {
                          const sub = (parseFloat(rate) || 0) * (parseFloat(quantity) || 0);
                          const d = parseFloat(discountInput) || 0;
                          const discAmt = isDiscountPercent ? (sub * d) / 100 : d;
                          const taxable = Math.max(sub - discAmt, 0);
                          const taxAmt = (taxable * gstRate) / 100;
                          return taxAmt.toFixed(2);
                        })()}</Text>
                      </View>
                    </View>
                  </View>
                  
                  {/* Tax Rate Input */}
                  <View style={styles.totalsRow}>
                    <Text style={styles.totalsLabel}>Tax Rate (%)</Text>
                    <View style={[styles.inputBox, { minWidth: 120 }]}>
                      <TextInput
                        style={styles.inputBoxText}
                        value={gstRate.toString()}
                        onChangeText={(t) => {
                          const val = sanitizeDecimal(t);
                          if (val) {
                            const num = parseFloat(val);
                            if (!isNaN(num) && num >= 0 && num <= 100) {
                              setGstRate(num);
                            }
                          } else {
                            setGstRate(0);
                          }
                        }}
                        keyboardType="numeric"
                        placeholder="18"
                      />
                    </View>
                  </View>

                  <View style={[styles.totalsRow, { marginTop: 6 }]}>
                    <Text style={[styles.totalsLabel, { fontWeight: '600' }]}>Total Amount:</Text>
                    <Text style={[styles.totalsValue, { fontWeight: '700' }]}>₹ {calculateItemTotal()}</Text>
                  </View>
                </View>
              )}
            </ScrollView>

            <SafeAreaView style={styles.addFooter} edges={["bottom"]}>
              <TouchableOpacity style={styles.addSaveNew} onPress={() => { 
                setItemName(''); 
                setQuantity(''); 
                setRate(''); 
                setDiscountInput('');
                setUnit('Unit');
                setTaxMode('Without Tax');
                setGstRate(18);
                setShowItemSuggestions(false);
                setItemSuggestions([]);
              }}>
                <Text style={styles.addSaveNewText}>Save & New</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.addSave} onPress={addItemToList}>
                <Text style={styles.addSaveText}>Save</Text>
              </TouchableOpacity>
            </SafeAreaView>
          </SafeAreaView>
        </View>
      )}

      {/* Unit selector sheet */}
      {showUnitSheet && (
        <View style={styles.modalOverlay}>
          <View style={styles.bottomSheet}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Change Item Unit</Text>
              <TouchableOpacity onPress={() => setShowUnitSheet(false)}>
                <Ionicons name="close" size={22} color="#333" />
              </TouchableOpacity>
            </View>
            <View style={styles.unitSearchBar}>
              <Ionicons name="search" size={16} color="#9aa0a6" style={styles.unitSearchIcon} />
              <TextInput style={styles.unitSearchInput} placeholder="Search for a Unit" placeholderTextColor="#9aa0a6" value={unitSearchQuery} onChangeText={setUnitSearchQuery} />
            </View>
            <ScrollView style={{ maxHeight: 420 }} keyboardShouldPersistTaps="handled">
              <TouchableOpacity 
                style={styles.addNewUnitLink}
                onPress={() => {
                  setShowUnitSheet(false);
                  router.push('/Inventory/more-options/units' as any);
                }}
              >
                <Text style={{ color: '#c6040a', fontWeight: '600' }}>Add New Unit</Text>
              </TouchableOpacity>
              {UNIT_OPTIONS.filter(u => 
                `${u.label} (${u.abbr})`.toLowerCase().includes(unitSearchQuery.trim().toLowerCase())
              ).map(u => (
                <TouchableOpacity 
                  key={`${u.label}-${u.abbr}`} 
                  style={styles.unitRow} 
                  onPress={() => { 
                    setUnit(u.abbr); 
                    setShowUnitSheet(false); 
                  }}
                >
                  <Text style={styles.unitLabel}>{u.label} </Text>
                  <Text style={styles.unitAbbr}>({u.abbr})</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      )}

      {/* Tax mode sheet */}
      {showTaxSheet && (
        <View style={styles.modalOverlay}>
          <View style={styles.bottomSheet}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Select Tax Mode</Text>
              <TouchableOpacity onPress={() => setShowTaxSheet(false)}>
                <Ionicons name="close" size={22} color="#333" />
              </TouchableOpacity>
            </View>
            <TouchableOpacity style={styles.optionRow} onPress={() => { setTaxMode('Without Tax'); setShowTaxSheet(false); }}>
              <Text style={styles.optionText}>Without Tax</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.optionRow} onPress={() => { setTaxMode('With Tax'); setShowTaxSheet(false); }}>
              <Text style={styles.optionText}>With Tax</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F5' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, backgroundColor: '#fff' },
  headerTitle: { fontSize: 16, fontWeight: '600', color: '#333' },
  separator: { height: 1, backgroundColor: '#e3f2fd' },
  content: { flex: 1 },
  section: { backgroundColor: '#fff', paddingHorizontal: 16, paddingVertical: 16 },
  row2: { flexDirection: 'row', justifyContent: 'space-between' },
  col: { flex: 1, marginHorizontal: 8 },
  label: { fontSize: 10, color: '#9aa0a6', marginBottom: 6 },
  inputRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderWidth: 1, borderColor: '#e0e0e0', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, backgroundColor: '#fff' },
  valueText: { flex: 1, fontSize: 12, color: '#333' },
  fieldGroup: { marginHorizontal: 16, marginTop: 12, position: 'relative', zIndex: 1 },
  fieldLabel: { fontSize: 12, color: '#9aa0a6', marginBottom: 6 },
  fieldInputWrapper: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 8, borderWidth: 1, borderColor: '#e0e0e0', paddingHorizontal: 12, paddingVertical: 10 },
  fieldInputRequired: { borderWidth: 2, borderColor: '#c6040a' },
  fieldInput: { flex: 1, fontSize: 14, color: '#333' },
  addItemsRow: { marginHorizontal: 16, marginTop: 12, flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderWidth: 1, borderColor: '#e0e0e0', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 12 },
  addItemsText: { color: '#c6040a', marginLeft: 6, fontWeight: '600' },
  addItemsOptional: { color: '#888' },
  barcodeButton: { marginHorizontal: 16, marginTop: 12, alignItems: 'flex-end' },
  totalSection: { marginTop: 12, backgroundColor: '#e3f2fd', paddingHorizontal: 16, paddingVertical: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  totalLabel: { fontSize: 14, color: '#333' },
  amountRight: { flexDirection: 'row', alignItems: 'center' },
  currency: { fontWeight: '700', color: '#333' },
  amountInputContainer: { position: 'relative', marginLeft: 10, minWidth: 120 },
  amountInput: { fontWeight: '700', color: '#333', textAlign: 'right', paddingRight: 0 },
  amountUnderline: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 1, borderBottomWidth: 1, borderBottomColor: '#333', borderStyle: 'dashed' },
  footer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 16, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: '#e0e0e0' },
  saveNewButton: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#e0e0e0', borderRadius: 8, paddingHorizontal: 20, paddingVertical: 12, flex: 1, marginRight: 8, alignItems: 'center' },
  saveNewText: { fontSize: 16, fontWeight: '500', color: '#333' },
  saveButton: { backgroundColor: '#c6040a', borderRadius: 8, paddingHorizontal: 20, paddingVertical: 12, flex: 1, marginRight: 8, alignItems: 'center' },
  saveText: { fontSize: 16, fontWeight: '500', color: '#fff' },
  shareFloatingButton: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#c6040a', justifyContent: 'center', alignItems: 'center' },
  modalOverlay: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  bottomSheet: { backgroundColor: '#fff', borderTopLeftRadius: 16, borderTopRightRadius: 16, paddingHorizontal: 16, paddingTop: 16, paddingBottom: 24 },
  moreOptionsSheet: { backgroundColor: '#fff', borderTopLeftRadius: 16, borderTopRightRadius: 16, paddingHorizontal: 16, paddingTop: 16, paddingBottom: 8 },
  sheetHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  sheetTitle: { fontSize: 16, fontWeight: '600', color: '#333' },
  sheetSubTitle: { fontSize: 12, color: '#666', marginTop: 8, marginBottom: 8 },
  prefixRow: { flexDirection: 'row', gap: 12, marginBottom: 12 },
  prefixPill: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, borderWidth: 1, borderColor: '#e0e0e0', backgroundColor: '#fff' },
  prefixPillActiveNone: { backgroundColor: '#fff5f5', borderColor: '#ffb3b3' },
  prefixPillActiveAdd: { backgroundColor: '#FFF5F5', borderColor: '#ffb3b3' },
  prefixPillText: { fontSize: 12, color: '#666' },
  prefixPillTextActiveNone: { color: '#ff4d4d' },
  prefixPillTextActiveAdd: { color: '#c6040a' },
  sheetInputWrapper: { borderWidth: 1, borderColor: '#e0e0e0', borderRadius: 6, paddingHorizontal: 10, paddingVertical: 8, marginBottom: 16 },
  sheetInput: { fontSize: 14, color: '#333' },
  sheetSaveButton: { backgroundColor: '#c6040a', borderRadius: 8, alignItems: 'center', paddingVertical: 12 },
  sheetSaveText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  optionRow: { paddingVertical: 14, borderTopWidth: 1, borderTopColor: '#f0f0f0' },
  optionText: { fontSize: 14, color: '#333' },
  centerModalOverlay: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', alignItems: 'center', paddingHorizontal: 20, zIndex: 1100 },
  centerCard: { width: '100%', maxWidth: 480, backgroundColor: '#fff', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 16 },
  centerTitle: { fontSize: 18, fontWeight: '600', color: '#111', marginBottom: 12 },
  centerLabel: { fontSize: 12, color: '#c6040a', marginBottom: 6 },
  centerInputWrapper: { borderWidth: 2, borderColor: '#c6040a', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 8, marginBottom: 16 },
  centerInput: { fontSize: 16, color: '#333' },
  centerActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 24 },
  centerActionText: { color: '#c6040a', fontSize: 16, fontWeight: '600' },
  datePickerContainer: { position: 'absolute', top: '62%', left: 0, right: 0, backgroundColor: 'rgba(0, 0, 0, 0.5)', justifyContent: 'center', alignItems: 'center', zIndex: 1000 },
  // Add items sheet styles
  fullscreenSheetOverlay: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.2)' },
  fullscreenSheet: { flex: 1, backgroundColor: '#fff' },
  addHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, backgroundColor: '#fff' },
  addHeaderTitle: { fontSize: 18, fontWeight: '600', color: '#333' },
  addContent: { paddingHorizontal: 16, paddingBottom: 120 },
  smallLabel: { fontSize: 12, color: '#c6040a', marginTop: 8, marginBottom: 6 },
  bigInputWrapper: { borderWidth: 2, borderColor: '#c6040a', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, backgroundColor: '#fff' },
  bigInput: { fontSize: 16, color: '#333' },
  row2Inline: { flexDirection: 'row', marginTop: 14 },
  colBox: { flex: 1 },
  inputBox: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#e0e0e0', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 12, backgroundColor: '#fff', minHeight: 44 },
  inputBoxText: { fontSize: 14, color: '#333', padding: 0, margin: 0 },
  addFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 16, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: '#e0e0e0' },
  addSaveNew: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#e0e0e0', borderRadius: 8, paddingHorizontal: 20, paddingVertical: 12, flex: 1, marginRight: 8, alignItems: 'center' },
  addSaveNewText: { fontSize: 16, fontWeight: '500', color: '#333' },
  addSave: { backgroundColor: '#c6040a', borderRadius: 8, paddingHorizontal: 20, paddingVertical: 12, flex: 1, marginRight: 8, alignItems: 'center' },
  addSaveText: { fontSize: 16, fontWeight: '500', color: '#fff' },
  // Totals & discount styles for add items
  totalsCard: { marginTop: 16, padding: 12, backgroundColor: '#fff', borderRadius: 8, borderWidth: 1, borderColor: '#e0e0e0' },
  totalsTitle: { color: '#666', fontSize: 12, marginBottom: 10 },
  totalsRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 8 },
  totalsLeft: { flexDirection: 'row', alignItems: 'center' },
  totalsLabel: { fontSize: 14, color: '#333' },
  totalsHint: { fontSize: 12, color: '#888', marginLeft: 6 },
  totalsValue: { fontSize: 14, color: '#333' },
  discountRight: { flexDirection: 'row', alignItems: 'center' },
  discountToggle: { paddingHorizontal: 12, paddingVertical: 10, borderRadius: 8, borderWidth: 1, borderColor: '#e0e0e0', backgroundColor: '#fff' },
  discountToggleActive: { borderColor: '#f5c97a', backgroundColor: '#fff7e6' },
  discountToggleText: { color: '#333', fontWeight: '600' },
  discountToggleTextActive: { color: '#d48a00', fontWeight: '700' },
  dropdownBox: { minWidth: 120 },
  // Unit selector search
  unitSearchBar: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#e0e0e0', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 8 },
  unitSearchIcon: { marginRight: 6 },
  unitSearchInput: { flex: 1, color: '#333' },
  addNewUnitLink: { paddingVertical: 12 },
  unitRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  unitLabel: { fontSize: 14, color: '#333' },
  unitAbbr: { fontSize: 14, color: '#666' },
  // Supplier suggestions styles
  supplierNameRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  balanceContainer: { 
    backgroundColor: '#f0f0f0', 
    borderRadius: 8, 
    paddingHorizontal: 12, 
    paddingVertical: 8,
    minWidth: 100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  balanceLabel: { fontSize: 10, color: '#9aa0a6', marginBottom: 2 },
  balanceText: { fontSize: 12, color: '#28a745', fontWeight: '600' },
  balanceTextNegative: { color: '#dc3545' },
  supplierSuggestionsContainer: {
    marginTop: 4,
    backgroundColor: '#fff',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    maxHeight: 200,
    zIndex: 1000,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 10,
  },
  supplierSuggestionsScrollView: {
    maxHeight: 200,
  },
  supplierSuggestionItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  supplierSuggestionContent: {
    flex: 1,
  },
  supplierSuggestionName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 2,
  },
  supplierSuggestionPhone: {
    fontSize: 12,
    color: '#666',
  },
  supplierSuggestionBalance: {
    fontSize: 14,
    fontWeight: '600',
    color: '#28a745',
    marginLeft: 8,
  },
  supplierSuggestionBalanceNegative: {
    color: '#dc3545',
  },
  addPartyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
    backgroundColor: '#fff7f7',
  },
  addPartyText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#c6040a',
    marginLeft: 8,
  },
  supplierLoadingIndicator: {
    position: 'absolute',
    right: 12,
    top: 12,
  },
  // Item suggestions styles
  suggestionsContainer: { marginTop: 4, marginBottom: 8, backgroundColor: '#fff', borderRadius: 8, borderWidth: 1, borderColor: '#e0e0e0', maxHeight: 150, zIndex: 1000, overflow: 'hidden' },
  suggestionsScrollView: { maxHeight: 150 },
  suggestionItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  suggestionContent: { flex: 1 },
  suggestionName: { fontSize: 14, fontWeight: '600', color: '#333', marginBottom: 2 },
  suggestionCode: { fontSize: 12, color: '#666', marginBottom: 2 },
  suggestionPrice: { fontSize: 13, color: '#c6040a', fontWeight: '600' },
  suggestionUnit: { fontSize: 12, color: '#666', marginLeft: 8 },
  loadingIndicator: { position: 'absolute', right: 12, top: 12 },
  // Items list styles
  itemsListContainer: { marginHorizontal: 16, marginTop: 12, backgroundColor: '#fff', borderRadius: 8, borderWidth: 1, borderColor: '#e0e0e0', padding: 12 },
  itemsListTitle: { fontSize: 12, fontWeight: '600', color: '#333', marginBottom: 8 },
  itemRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  itemRowLeft: { flex: 1 },
  itemRowName: { fontSize: 14, fontWeight: '500', color: '#333', marginBottom: 4 },
  itemRowDetails: { fontSize: 12, color: '#666' },
  itemRemoveBtn: { padding: 4 },
  // Item suggestions styles
  itemSuggestionsContainer: { marginTop: 4, backgroundColor: '#fff', borderRadius: 8, borderWidth: 1, borderColor: '#e0e0e0', maxHeight: 200, zIndex: 1000 },
  itemSuggestionsList: { maxHeight: 200 },
  itemSuggestionItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  itemSuggestionText: { fontSize: 14, color: '#333', flex: 1 },
  itemSuggestionPrice: { fontSize: 12, color: '#666', marginLeft: 8 },
  buttonDisabled: { opacity: 0.6 },
});

export default PurchaseOrder;

