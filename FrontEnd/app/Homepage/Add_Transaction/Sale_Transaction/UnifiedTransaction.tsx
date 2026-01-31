import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, ScrollView, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { getUserData } from '../../../../utils/auth';
import { saveSale, type SaleData } from '../../../../services/salesStorage';
import { createDeliveryChallan, createSaleInvoice, createSaleOrder, convertQuotationToSaleOrder, convertSaleOrderToDeliveryChallan, convertDeliveryChallanToSaleInvoice, getQuotationById, getSaleOrderById, getDeliveryChallanById, type SaleTransactionItemPayload } from '../../../../services/saleTransactions';
import { getItems, type ItemDTO } from '../../../../services/item';
import { inventoryService, type Unit } from '../../../../services/inventoryService';
import { getCustomers, getSuppliers } from '../../../../services/customerSupplierService';
import { DatePickerButton } from '../Components/DatePickerButton';
import { useAppAlert } from '../../../../components/App_Components/AppAlertProvider';

type TransactionType = 'Sale Order' | 'Delivery Challan' | 'Sale Invoice';

const formatDisplayDate = (dateValue: Date = new Date()) => {
  const dd = dateValue.getDate().toString().padStart(2, '0');
  const mm = (dateValue.getMonth() + 1).toString().padStart(2, '0');
  const yyyy = dateValue.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
};

type ItemLine = {
  itemName: string;
  quantity: string;
  unit: string;
  rate: string;
  discount: string;
  tax: string;
  total: string;
  taxIncluded: boolean;
};

const UnifiedTransaction: React.FC = () => {
  const params = useLocalSearchParams();
  const transactionType: TransactionType = (params.type as TransactionType) || 'Sale Order';
  const [userId, setUserId] = React.useState<number | null>(null);
  const [userIdStr, setUserIdStr] = React.useState<string>('');
  const [isSaving, setIsSaving] = React.useState(false);

  const [receiptNo, setReceiptNo] = React.useState('Auto');
  const [date, setDate] = React.useState(() => formatDisplayDate());
  const [customerName, setCustomerName] = React.useState('');
  const [phoneNumber, setPhoneNumber] = React.useState('');
  const [customerBalance, setCustomerBalance] = React.useState<number | null>(null);
  const [dueDate, setDueDate] = React.useState(() => formatDisplayDate());
  const [usePrefix, setUsePrefix] = React.useState<'none' | 'add'>('none');
  const [showMoreOptions, setShowMoreOptions] = React.useState(false);
  const [totalAmount, setTotalAmount] = React.useState('');
  const [showAddPrefixModal, setShowAddPrefixModal] = React.useState(false);
  const [prefixName, setPrefixName] = React.useState('');

  // Add Items sheet state
  const [showAddItemSheet, setShowAddItemSheet] = React.useState(false);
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
  const [items, setItems] = React.useState<ItemLine[]>([]);
  
  // Item autocomplete state
  const [itemSuggestions, setItemSuggestions] = React.useState<ItemDTO[]>([]);
  const [showItemSuggestions, setShowItemSuggestions] = React.useState(false);
  const [isLoadingItems, setIsLoadingItems] = React.useState(false);
  const suppressNextFetchRef = React.useRef(false);
  
  // Units state
  const [units, setUnits] = React.useState<Unit[]>([]);
  const [isLoadingUnits, setIsLoadingUnits] = React.useState(false);
  const { showAlert } = useAppAlert();

  // Party/Customer autocomplete state
  const [partySuggestions, setPartySuggestions] = React.useState<Array<{ id: number; name: string; phone?: string; balance?: number; type: 'customer' | 'supplier' }>>([]);
  const [showPartySuggestions, setShowPartySuggestions] = React.useState(false);
  const [isLoadingParties, setIsLoadingParties] = React.useState(false);
  const suppressNextPartyFetchRef = React.useRef(false);

  React.useEffect(() => {
    const fetchUser = async () => {
      try {
        const data = await getUserData();
        if (data?.id) {
          setUserId(Number(data.id));
          setUserIdStr(data.id.toString());
        }
      } catch (error) {
        console.error('Failed to load user data', error);
      }
    };
    fetchUser();
  }, []);

  // Load data from previous document for conversion
  React.useEffect(() => {
    const loadConversionData = async () => {
      if (!userId) return;

      const quotationId = params.quotationId ? Number(params.quotationId) : null;
      const saleOrderId = params.saleOrderId ? Number(params.saleOrderId) : null;
      const deliveryChallanId = params.deliveryChallanId ? Number(params.deliveryChallanId) : null;

      try {
        if (quotationId && transactionType === 'Sale Order') {
          const quotation = await getQuotationById(quotationId, userId);
          if (quotation) {
            setCustomerName(quotation.customerName || '');
            setDate(quotation.date ? formatDisplayDate(new Date(quotation.date)) : formatDisplayDate());
            setTotalAmount(quotation.amount ? quotation.amount.toString() : '');
            if (quotation.items && quotation.items.length > 0) {
              const convertedItems: ItemLine[] = quotation.items.map((item: any) => ({
                itemName: item.itemName || '',
                quantity: item.quantity?.toString() || '0',
                unit: item.unit || 'Unit',
                rate: item.rate?.toString() || '0',
                discount: '0',
                tax: '0',
                total: item.amount?.toString() || '0',
                taxIncluded: item.taxIncluded || false,
              }));
              setItems(convertedItems);
            }
          }
        } else if (saleOrderId && transactionType === 'Delivery Challan') {
          const saleOrder = await getSaleOrderById(saleOrderId, userId);
          if (saleOrder) {
            setCustomerName(saleOrder.customerName || '');
            setPhoneNumber(saleOrder.phoneNumber || '');
            setDate(saleOrder.date ? formatDisplayDate(new Date(saleOrder.date)) : formatDisplayDate());
            setDueDate(saleOrder.dueDate ? formatDisplayDate(new Date(saleOrder.dueDate)) : formatDisplayDate());
            setTotalAmount(saleOrder.amount ? saleOrder.amount.toString() : '');
            if (saleOrder.items && saleOrder.items.length > 0) {
              const convertedItems: ItemLine[] = saleOrder.items.map((item: any) => ({
                itemName: item.itemName || '',
                quantity: item.quantity?.toString() || '0',
                unit: item.unit || 'Unit',
                rate: item.rate?.toString() || '0',
                discount: '0',
                tax: '0',
                total: item.amount?.toString() || '0',
                taxIncluded: item.taxIncluded || false,
              }));
              setItems(convertedItems);
            }
          }
        } else if (deliveryChallanId && transactionType === 'Sale Invoice') {
          const deliveryChallan = await getDeliveryChallanById(deliveryChallanId, userId);
          if (deliveryChallan) {
            setCustomerName(deliveryChallan.customerName || '');
            setDate(deliveryChallan.date ? formatDisplayDate(new Date(deliveryChallan.date)) : formatDisplayDate());
            setDueDate(deliveryChallan.dueDate ? formatDisplayDate(new Date(deliveryChallan.dueDate)) : formatDisplayDate());
            setTotalAmount(deliveryChallan.amount ? deliveryChallan.amount.toString() : '');
            if (deliveryChallan.items && deliveryChallan.items.length > 0) {
              const convertedItems: ItemLine[] = deliveryChallan.items.map((item: any) => ({
                itemName: item.itemName || '',
                quantity: item.quantity?.toString() || '0',
                unit: item.unit || 'Unit',
                rate: item.rate?.toString() || '0',
                discount: '0',
                tax: '0',
                total: item.amount?.toString() || '0',
                taxIncluded: item.taxIncluded || false,
              }));
              setItems(convertedItems);
            }
          }
        }
      } catch (error) {
        console.error('Error loading conversion data:', error);
      }
    };

    loadConversionData();
  }, [userId, params.quotationId, params.saleOrderId, params.deliveryChallanId, transactionType]);

  // Fetch units from database
  React.useEffect(() => {
    const loadUnits = async () => {
      try {
        setIsLoadingUnits(true);
        const res = await inventoryService.getUnits();
        // Normalize backend (Java) shape { unitName, shortName, conversionRatio }
        // into frontend Unit type { id, name, short_name, ... }
        const normalized: Unit[] = (res || []).map((u: any) => ({
          id: Number(u.id ?? 0),
          name: u.name ?? u.unitName ?? "",
          short_name: u.short_name ?? u.shortName ?? "",
          allow_decimal: Boolean(u.allow_decimal ?? false),
          created_at: u.created_at ?? "",
          updated_at: u.updated_at ?? "",
        }));
        setUnits(normalized);
      } catch (error) {
        console.error('Failed to load units', error);
        // Fallback to default units if fetch fails
        setUnits([
          { id: 1, name: 'Unit', short_name: 'Unit', allow_decimal: true, created_at: '', updated_at: '' },
        ]);
      } finally {
        setIsLoadingUnits(false);
      }
    };
    loadUnits();
  }, []);

  // Debounced search for items
  React.useEffect(() => {
    if (suppressNextFetchRef.current) {
      suppressNextFetchRef.current = false;
      return;
    }

    const term = (itemName || "").trim();
    if (!term) {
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

  // Debounced search for parties/customers and suppliers
  React.useEffect(() => {
    if (suppressNextPartyFetchRef.current) {
      suppressNextPartyFetchRef.current = false;
      return;
    }

    const term = (customerName || "").trim();
    if (!term || term.length < 1) {
      setPartySuggestions([]);
      setShowPartySuggestions(false);
      return;
    }

    if (!userId) return;

    const searchTimeout = setTimeout(async () => {
      setIsLoadingParties(true);
      try {
        const searchTermLower = term.toLowerCase();
        
        // For Sale Invoice, show only suppliers
        if (transactionType === 'Sale Invoice') {
          const suppliers = await getSuppliers().catch(() => []);
          const filteredSuppliers = (suppliers || []).filter((supplier: any) => 
            supplier.name?.toLowerCase().includes(searchTermLower)
          ).map((supplier: any) => ({
            id: supplier.id,
            name: supplier.name,
            phone: supplier.phone,
            balance: supplier.openingBalance,
            type: 'supplier' as const
          }));
          
          setPartySuggestions(filteredSuppliers);
          setShowPartySuggestions(filteredSuppliers.length > 0);
        } else {
          // For other transaction types, show both customers and suppliers
          const [customers, suppliers] = await Promise.all([
            getCustomers().catch(() => []),
            getSuppliers().catch(() => [])
          ]);
          
          // Filter and mark customers
          const filteredCustomers = (customers || []).filter((customer: any) => 
            customer.name?.toLowerCase().includes(searchTermLower)
          ).map((customer: any) => ({
            id: customer.id,
            name: customer.name,
            phone: customer.phone,
            balance: customer.balance,
            type: 'customer' as const
          }));
          
          // Filter and mark suppliers
          const filteredSuppliers = (suppliers || []).filter((supplier: any) => 
            supplier.name?.toLowerCase().includes(searchTermLower)
          ).map((supplier: any) => ({
            id: supplier.id,
            name: supplier.name,
            phone: supplier.phone,
            balance: supplier.openingBalance,
            type: 'supplier' as const
          }));
          
          // Combine and sort by name
          const combined = [...filteredCustomers, ...filteredSuppliers].sort((a, b) => 
            a.name.localeCompare(b.name)
          );
          
          setPartySuggestions(combined);
          setShowPartySuggestions(combined.length > 0);
        }
      } catch (error) {
        console.error('Error searching parties:', error);
        setPartySuggestions([]);
        setShowPartySuggestions(false);
      } finally {
        setIsLoadingParties(false);
      }
    }, 300);

    return () => clearTimeout(searchTimeout);
  }, [customerName, userId, transactionType]);

  // Use units from database, fallback to default if empty
  const UNIT_OPTIONS = React.useMemo(() => {
    if (units.length > 0) {
      return units.map((u) => ({
        label: u.name.toUpperCase(),
        abbr: u.short_name || u.name,
        id: u.id,
      }));
    }
    // Fallback to default units if database is empty
    return [
      { label: 'UNIT', abbr: 'Unit', id: 0 },
    ];
  }, [units]);

  // Input sanitizers
  const sanitizeInteger = (text: string) => text.replace(/[^0-9]/g, '');
  const sanitizeDecimal = (text: string) => {
    let cleaned = text.replace(/[^0-9.]/g, '');
    const parts = cleaned.split('.');
    if (parts.length > 2) cleaned = parts[0] + '.' + parts.slice(1).join('');
    return cleaned;
  };

  const calculateItemTotal = () => {
    const sub = (parseFloat(rate) || 0) * (parseFloat(quantity) || 0);
    const d = parseFloat(discountInput) || 0;
    const discAmt = isDiscountPercent ? (sub * d) / 100 : d;
    const taxable = Math.max(sub - discAmt, 0);
    const taxAmt = (taxable * gstRate) / 100;
    return (taxable + taxAmt).toFixed(2);
  };

  const handleItemSelect = (selectedItem: ItemDTO) => {
    suppressNextFetchRef.current = true; // prevent dropdown from reopening via debounced fetch
    setItemName(selectedItem.name);
    setShowItemSuggestions(false);
    
    // Auto-populate rate from unitPrice or finalPrice
    if (selectedItem.unitPrice != null) {
      setRate(selectedItem.unitPrice.toString());
    } else if (selectedItem.finalPrice != null) {
      setRate(selectedItem.finalPrice.toString());
    }
  };

  const handlePartySelect = (party: any) => {
    suppressNextPartyFetchRef.current = true;
    setCustomerName(party.name || '');
    if (party.phone) {
      setPhoneNumber(party.phone);
    }
    if (party.balance != null) {
      setCustomerBalance(Number(party.balance));
    } else {
      setCustomerBalance(null);
    }
    setShowPartySuggestions(false);
    setPartySuggestions([]);
  };

  const handleAddItem = () => {
    if (!itemName.trim() || !quantity.trim() || !rate.trim()) return;
    
    const sub = (parseFloat(rate) || 0) * (parseFloat(quantity) || 0);
    const d = parseFloat(discountInput) || 0;
    const discAmt = isDiscountPercent ? (sub * d) / 100 : d;
    const taxable = Math.max(sub - discAmt, 0);
    const taxAmt = (taxable * gstRate) / 100;
    const total = (taxable + taxAmt).toFixed(2);

    const newItem: ItemLine = {
      itemName,
      quantity,
      unit,
      rate,
      discount: discAmt.toFixed(2),
      tax: taxAmt.toFixed(2),
      total,
      taxIncluded: taxMode === 'With Tax',
    };

    setItems([...items, newItem]);
    
    // Update total amount
    const currentTotal = parseFloat(totalAmount) || 0;
    setTotalAmount((currentTotal + parseFloat(total)).toFixed(2));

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

  const getHeaderTitle = () => {
    return transactionType;
  };

  const getAddItemTitle = () => {
    return `Add Items to ${transactionType}`;
  };

  const toNumber = (value?: string | number) => {
    if (typeof value === 'number') return Number.isNaN(value) ? 0 : value;
    if (!value) return 0;
    const parsed = parseFloat(value);
    return Number.isNaN(parsed) ? 0 : parsed;
  };

  const getPrefixValue = () =>
    usePrefix === 'add' && prefixName.trim().length > 0
      ? prefixName.trim().toUpperCase()
      : undefined;

  const buildItemPayloads = (): SaleTransactionItemPayload[] =>
    items
      .filter((line) => line.itemName.trim().length > 0)
      .map((line) => ({
        itemName: line.itemName.trim(),
        quantity: toNumber(line.quantity),
        unit: line.unit,
        rate: toNumber(line.rate),
        amount: toNumber(line.total),
        taxIncluded: line.taxIncluded,
      }));

  const resetForm = () => {
    setCustomerName('');
    setPhoneNumber('');
    const todayString = formatDisplayDate();
    setDate(todayString);
    setDueDate(todayString);
    setReceiptNo('Auto');
    setUsePrefix('none');
    setPrefixName('');
    setTotalAmount('');
    setItems([]);
    setItemName('');
    setQuantity('');
    setUnit('Unit');
    setRate('');
    setDiscountInput('');
    setIsDiscountPercent(true);
    setTaxMode('Without Tax');
    setShowAddItemSheet(false);
    setShowAddPrefixModal(false);
    setShowMoreOptions(false);
  };

  const persistSaleLocally = async (refNo?: string, entityId?: number | string, amountValue?: number) => {
    if (!userId) return;
    const saleRecord: SaleData = {
      id: entityId ? String(entityId) : Date.now().toString(),
      invoiceNumber: refNo || receiptNo,
      customerName: customerName || 'Walk-in Customer',
      customerPhone: phoneNumber || undefined,
      paymentMode: 'Cash',
      totalAmount: typeof amountValue === 'number' ? amountValue.toFixed(2) : totalAmount || '0',
      date,
      transactionType,
      items: items.map((line) => ({
        itemName: line.itemName,
        quantity: line.quantity,
        unit: line.unit,
        rate: line.rate,
        tax: line.tax,
      })),
      userId: userIdStr || String(userId),
    };
    await saveSale(saleRecord);
  };

  const handleSaveTransaction = async (options?: { resetAfter?: boolean }) => {
    if (isSaving) return;
    if (!userId) {
      showAlert({
        type: 'error',
        title: 'Not authorized',
        message: 'User information missing. Please log in again.',
      });
      return;
    }
    if (!customerName.trim()) {
      showAlert({
        type: 'error',
        title: 'Missing details',
        message: 'Customer Name is required.',
      });
      return;
    }
    const payloadItems = buildItemPayloads();
    if (payloadItems.length === 0) {
      showAlert({
        type: 'error',
        title: 'Missing items',
        message: 'Please add at least one item before saving.',
      });
      return;
    }

    const explicitTotal = toNumber(totalAmount);
    const computedTotal =
      payloadItems.reduce((sum, item) => sum + (item.amount || 0), 0) || 0;
    const amountValue = explicitTotal > 0 ? explicitTotal : computedTotal;

    if (amountValue <= 0) {
      showAlert({
        type: 'error',
        title: 'Invalid amount',
        message: 'Total amount must be greater than zero.',
      });
      return;
    }

    setIsSaving(true);
    try {
      const prefixValue = getPrefixValue();
      const dueDateValue = showDueDate ? dueDate : undefined;
      const quotationId = params.quotationId ? Number(params.quotationId) : null;
      const saleOrderId = params.saleOrderId ? Number(params.saleOrderId) : null;
      const deliveryChallanId = params.deliveryChallanId ? Number(params.deliveryChallanId) : null;

      let response: any = null;
      if (transactionType === 'Sale Order') {
        if (quotationId) {
          // Convert from quotation
          response = await convertQuotationToSaleOrder(quotationId, {
            userId,
            phoneNumber: phoneNumber || undefined,
            paymentType: 'Cash',
            balanceDue: amountValue,
            advanceAmount: 0,
            dueDate: dueDateValue,
          });
        } else {
          response = await createSaleOrder({
            userId,
            customerName: customerName.trim(),
            phoneNumber: phoneNumber || undefined,
            amount: amountValue,
            paymentType: 'Cash',
            balanceDue: amountValue,
            advanceAmount: 0,
            refPrefix: prefixValue,
            date,
            dueDate: dueDateValue,
            items: payloadItems,
          });
        }
      } else if (transactionType === 'Delivery Challan') {
        if (saleOrderId) {
          // Convert from sale order
          response = await convertSaleOrderToDeliveryChallan(saleOrderId, {
            userId,
            date,
            dueDate: dueDateValue,
          });
        } else {
          response = await createDeliveryChallan({
            userId,
            customerName: customerName.trim(),
            amount: amountValue,
            refPrefix: prefixValue,
            date,
            dueDate: dueDateValue,
            items: payloadItems,
          });
        }
      } else {
        if (deliveryChallanId) {
          // Convert from delivery challan
          response = await convertDeliveryChallanToSaleInvoice(deliveryChallanId, {
            userId,
            phoneNumber: phoneNumber || undefined,
            amount: amountValue,
            receivedAmount: amountValue,
            balanceDue: 0,
            status: 'CASH',
            paymentType: 'Cash',
            date,
            dueDate: dueDateValue,
          });
        } else {
          response = await createSaleInvoice({
            userId,
            customerName: customerName.trim(),
            phoneNumber: phoneNumber || undefined,
            amount: amountValue,
            receivedAmount: amountValue,
            balanceDue: 0,
            status: 'CASH',
            paymentType: 'Cash',
            refPrefix: prefixValue,
            date,
            dueDate: dueDateValue,
            items: payloadItems,
          });
        }
      }

      await persistSaleLocally(response?.refNo, response?.id, amountValue);
      if (response?.refNo) {
        setReceiptNo(response.refNo);
      } else if (response?.invoiceNumber) {
        setReceiptNo(response.invoiceNumber);
      }

      showAlert({
        type: 'success',
        title: 'Success',
        message: `${transactionType} saved successfully.`,
        primaryLabel: 'OK',
        onPrimaryPress: () => {
          if (options?.resetAfter) {
            resetForm();
          } else {
            router.back();
          }
        },
      });
    } catch (error: any) {
      const serverMessage =
        error?.response?.data?.message ||
        error?.response?.data?.error ||
        error?.response?.data ||
        error?.message;
      showAlert({
        type: 'error',
        title: 'Unable to save',
        message: typeof serverMessage === 'string'
          ? serverMessage
          : 'Something went wrong. Please try again.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  // Determine which fields to show based on transaction type
  const showPhoneNumber = transactionType === 'Sale Order' || transactionType === 'Sale Invoice';
  const showDueDate = transactionType === 'Delivery Challan';

  return (
    <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{getHeaderTitle()}</Text>
        <TouchableOpacity onPress={() => router.push('/Transaction_Settings' as any)}>
          <Ionicons name="settings-outline" size={22} color="#333" />
        </TouchableOpacity>
      </View>

      <View style={styles.separator} />

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Transaction Details */}
        <View style={styles.section}>
          <View style={styles.row2}>
            <View style={styles.col}>
              <Text style={styles.label}>Receipt No.</Text>
              <View style={styles.inputRow}>
                <Text style={styles.valueText}>{receiptNo}</Text>
              </View>
            </View>
            <View style={styles.col}>
              <Text style={styles.label}>Date</Text>
              <DatePickerButton value={date} onChange={setDate} />
            </View>
          </View>
        </View>

        <View style={styles.separator} />

        {/* Customer */}
        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>Customer Name</Text>
          <View style={styles.customerNameRow}>
            <View style={[styles.fieldInputWrapper, { flex: 1, marginRight: customerBalance != null ? 8 : 0 }]}>
              <TextInput 
                style={styles.fieldInput} 
                value={customerName} 
                onChangeText={(text) => {
                  setCustomerName(text);
                  if (text.trim().length >= 1) {
                    setShowPartySuggestions(true);
                  } else {
                    setShowPartySuggestions(false);
                    setCustomerBalance(null);
                  }
                }}
                onFocus={async () => {
                  const term = (customerName || "").trim();
                  if (term && term.length >= 1 && userId) {
                    setIsLoadingParties(true);
                    try {
                      const searchTermLower = term.toLowerCase();
                      
                      // For Sale Invoice, show only suppliers
                      if (transactionType === 'Sale Invoice') {
                        const suppliers = await getSuppliers().catch(() => []);
                        const filteredSuppliers = (suppliers || []).filter((supplier: any) => 
                          supplier.name?.toLowerCase().includes(searchTermLower)
                        ).map((supplier: any) => ({
                          id: supplier.id,
                          name: supplier.name,
                          phone: supplier.phone,
                          balance: supplier.openingBalance,
                          type: 'supplier' as const
                        }));
                        
                        setPartySuggestions(filteredSuppliers);
                        setShowPartySuggestions(filteredSuppliers.length > 0);
                      } else {
                        // For other transaction types, show both customers and suppliers
                        const [customers, suppliers] = await Promise.all([
                          getCustomers().catch(() => []),
                          getSuppliers().catch(() => [])
                        ]);
                        
                        const filteredCustomers = (customers || []).filter((customer: any) => 
                          customer.name?.toLowerCase().includes(searchTermLower)
                        ).map((customer: any) => ({
                          id: customer.id,
                          name: customer.name,
                          phone: customer.phone,
                          balance: customer.balance,
                          type: 'customer' as const
                        }));
                        
                        const filteredSuppliers = (suppliers || []).filter((supplier: any) => 
                          supplier.name?.toLowerCase().includes(searchTermLower)
                        ).map((supplier: any) => ({
                          id: supplier.id,
                          name: supplier.name,
                          phone: supplier.phone,
                          balance: supplier.openingBalance,
                          type: 'supplier' as const
                        }));
                        
                        const combined = [...filteredCustomers, ...filteredSuppliers].sort((a, b) => 
                          a.name.localeCompare(b.name)
                        );
                        
                        setPartySuggestions(combined);
                        setShowPartySuggestions(combined.length > 0);
                      }
                    } catch (error) {
                      console.error('Error searching parties:', error);
                      setPartySuggestions([]);
                      setShowPartySuggestions(false);
                    } finally {
                      setIsLoadingParties(false);
                    }
                  }
                }}
                placeholder="Enter customer name"
                placeholderTextColor="#999"
              />
              {isLoadingParties && (
                <View style={styles.partyLoadingIndicator}>
                  <ActivityIndicator size="small" color="#c6040a" />
                </View>
              )}
            </View>
            {customerBalance != null && (
              <View style={styles.balanceContainer}>
                <Text style={styles.balanceLabel}>Party Balance</Text>
                <Text style={[
                  styles.balanceText,
                  customerBalance < 0 && styles.balanceTextNegative
                ]}>
                  ₹{customerBalance.toFixed(2)}
                </Text>
              </View>
            )}
          </View>
          
          {/* Party Suggestions Dropdown */}
          {showPartySuggestions && partySuggestions.length > 0 && (
            <View style={styles.partySuggestionsContainer}>
              <ScrollView 
                style={styles.partySuggestionsScrollView}
                keyboardShouldPersistTaps="handled"
                nestedScrollEnabled
              >
                <TouchableOpacity
                  style={styles.addPartyButton}
                  onPress={() => {
                    setShowPartySuggestions(false);
                    router.push({
                      pathname: '/Party Details/Parties/PartyFrom',
                      params: { partyName: customerName },
                    } as any);
                  }}
                >
                  <Ionicons name="add-circle-outline" size={20} color="#c6040a" />
                  <Text style={styles.addPartyText}>Add New Party</Text>
                </TouchableOpacity>
                {partySuggestions.map((party, index) => (
                  <TouchableOpacity
                    key={`${party.type}-${party.id || index}-${party.name}`}
                    style={styles.partySuggestionItem}
                    onPress={() => handlePartySelect(party)}
                  >
                    <View style={styles.partySuggestionContent}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Text style={styles.partySuggestionName}>{party.name}</Text>
                        <View style={[
                          styles.partyTypeBadge,
                          party.type === 'customer' ? styles.partyTypeBadgeCustomer : styles.partyTypeBadgeSupplier
                        ]}>
                          <Text style={[
                            styles.partyTypeText,
                            party.type === 'customer' ? styles.partyTypeTextCustomer : styles.partyTypeTextSupplier
                          ]}>
                            {party.type === 'customer' ? 'C' : 'S'}
                          </Text>
                        </View>
                      </View>
                      {party.phone && (
                        <Text style={styles.partySuggestionPhone}>{party.phone}</Text>
                      )}
                    </View>
                    {party.balance != null && (
                      <Text style={[
                        styles.partySuggestionBalance,
                        Number(party.balance) < 0 && styles.partySuggestionBalanceNegative
                      ]}>
                        ₹{Number(party.balance).toFixed(2)}
                      </Text>
                    )}
                  </TouchableOpacity>
                ))}
                
              </ScrollView>
            </View>
          )}
        </View>

        {/* Phone Number - Show for Sale Order and Sale Invoice */}
        {showPhoneNumber && (
          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Phone Number</Text>
            <View style={styles.fieldInputWrapper}>
              <TextInput style={styles.fieldInput} value={phoneNumber} onChangeText={(t) => setPhoneNumber(sanitizeInteger(t))} keyboardType="phone-pad" />
            </View>
          </View>
        )}

        {/* Due Date - Show for Delivery Challan */}
        {showDueDate && (
          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Due Date</Text>
            <DatePickerButton value={dueDate} onChange={setDueDate} />
          </View>
        )}

        {/* Items List */}
        {items.length > 0 && (
          <View style={styles.itemsListContainer}>
            <Text style={styles.itemsListTitle}>Items ({items.length})</Text>
            {items.map((item, index) => (
              <View key={index} style={styles.itemRow}>
                <View style={styles.itemLeft}>
                  <Text style={styles.itemName}>{item.itemName}</Text>
                  <Text style={styles.itemDetails}>{item.quantity} {item.unit} × ₹{item.rate}</Text>
                </View>
                <Text style={styles.itemTotal}>₹{item.total}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Add Items */}
        <TouchableOpacity style={styles.addItemsRow} onPress={() => setShowAddItemSheet(true)}>
          <Ionicons name="add-circle" size={16} color="#1976d2" />
          <Text style={styles.addItemsText}>Add Items</Text>
          <Text style={styles.addItemsOptional}> (Optional)</Text>
        </TouchableOpacity>

        {/* Total Amount */}
        <View style={styles.totalSection}>
          <Text style={styles.totalLabel}>Total Amount</Text>
          <View style={styles.amountRight}>
            <Text style={styles.currency}>₹</Text>
            <View style={styles.amountInputContainer}>
              <TextInput style={styles.amountInput} value={totalAmount} onChangeText={(t) => setTotalAmount(sanitizeDecimal(t))} placeholder="0" keyboardType="numeric" />
              <View style={styles.amountUnderline} />
            </View>
          </View>
        </View>
      </ScrollView>

      {/* Footer */}
      <SafeAreaView style={styles.footer} edges={["bottom"]}>
        <TouchableOpacity
          style={[styles.saveNewButton, isSaving && styles.buttonDisabled]}
          onPress={() => handleSaveTransaction({ resetAfter: true })}
          disabled={isSaving}
        >
          <Text style={styles.saveNewText}>Save & New</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.saveButton, isSaving && styles.buttonDisabled]}
          onPress={() => handleSaveTransaction()}
          disabled={isSaving}
        >
          {isSaving ? <ActivityIndicator size="small" color="#fff" /> : <Text style={styles.saveText}>Save</Text>}
        </TouchableOpacity>
        <TouchableOpacity style={styles.shareFloatingButton} onPress={() => setShowMoreOptions(true)}>
          <Ionicons name="share" size={20} color="#fff" />
        </TouchableOpacity>
      </SafeAreaView>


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
              <Text style={styles.addHeaderTitle}>{getAddItemTitle()}</Text>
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
              <TouchableOpacity style={styles.addSave} onPress={handleAddItem}>
                <Text style={styles.addSaveText}>Save</Text>
              </TouchableOpacity>
            </SafeAreaView>
          </SafeAreaView>
        </View>
      )}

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

      {/* Add Prefix Center Modal */}
      {showAddPrefixModal && (
        <View style={styles.centerModalOverlay}>
          <View style={styles.centerCard}>
            <Text style={styles.centerTitle}>Add Prefix</Text>
            <Text style={styles.centerLabel}>Prefix Name</Text>
            <View style={styles.centerInputWrapper}>
              <TextInput style={styles.centerInput} value={prefixName} onChangeText={setPrefixName} placeholder="e.g., INV" placeholderTextColor="#9aa7b2" autoCapitalize="characters" />
            </View>
            <View style={styles.centerActions}>
              <TouchableOpacity onPress={() => setShowAddPrefixModal(false)}>
                <Text style={styles.centerActionText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => { setUsePrefix('add'); setShowAddPrefixModal(false); }}>
                <Text style={styles.centerActionText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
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
              {isLoadingUnits ? (
                <View style={styles.loadingContainer}>
                  <ActivityIndicator size="small" color="#c6040a" />
                  <Text style={styles.loadingText}>Loading units...</Text>
                </View>
              ) : (
                UNIT_OPTIONS.filter(u => 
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
                ))
              )}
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
  inputRow: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#e0e0e0', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, backgroundColor: '#fff' },
  valueText: { flex: 1, fontSize: 12, color: '#333' },
  fieldGroup: { marginHorizontal: 16, marginTop: 12 },
  fieldLabel: { fontSize: 12, color: '#9aa0a6', marginBottom: 6 },
  customerNameRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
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
  fieldInputWrapper: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 8, borderWidth: 1, borderColor: '#e0e0e0', paddingHorizontal: 12, paddingVertical: 10 },
  fieldInput: { flex: 1, fontSize: 14, color: '#333' },
  suffixIcon: { marginLeft: 8, width: 24, height: 24, borderRadius: 12, backgroundColor: '#e3f2fd', justifyContent: 'center', alignItems: 'center' },
  itemsListContainer: { marginHorizontal: 16, marginTop: 12, backgroundColor: '#fff', borderRadius: 8, padding: 12, borderWidth: 1, borderColor: '#e0e0e0' },
  itemsListTitle: { fontSize: 14, fontWeight: '600', color: '#333', marginBottom: 8 },
  itemRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  itemLeft: { flex: 1 },
  itemName: { fontSize: 14, fontWeight: '600', color: '#333', marginBottom: 4 },
  itemDetails: { fontSize: 12, color: '#666' },
  itemTotal: { fontSize: 14, fontWeight: '600', color: '#333' },
  addItemsRow: { marginHorizontal: 16, marginTop: 12, flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderWidth: 1, borderColor: '#e0e0e0', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 12 },
  addItemsText: { color: '#c6040a', marginLeft: 6, fontWeight: '600' },
  addItemsOptional: { color: '#888' },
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
  buttonDisabled: { opacity: 0.6 },
  shareFloatingButton: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#c6040a', justifyContent: 'center', alignItems: 'center' },
  // bottom sheets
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
  loadingContainer: { paddingVertical: 20, alignItems: 'center', justifyContent: 'center' },
  loadingText: { marginTop: 8, fontSize: 14, color: '#666' },
  unitRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  unitLabel: { fontSize: 14, color: '#333' },
  unitAbbr: { fontSize: 14, color: '#666' },
  // Center modal styles
  centerModalOverlay: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', alignItems: 'center', paddingHorizontal: 20, zIndex: 1100 },
  centerCard: { width: '100%', maxWidth: 480, backgroundColor: '#fff', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 16 },
  centerTitle: { fontSize: 18, fontWeight: '600', color: '#111', marginBottom: 12 },
  centerLabel: { fontSize: 12, color: '#c6040a', marginBottom: 6 },
  centerInputWrapper: { borderWidth: 2, borderColor: '#c6040a', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 8, marginBottom: 16 },
  centerInput: { fontSize: 16, color: '#333' },
  centerActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 24 },
  centerActionText: { color: '#c6040a', fontSize: 16, fontWeight: '600' },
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
  // Party suggestions styles
  partySuggestionsContainer: {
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
    elevation: 3,
  },
  partySuggestionsScrollView: {
    maxHeight: 200,
  },
  partySuggestionItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  partySuggestionContent: {
    flex: 1,
  },
  partySuggestionName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 2,
  },
  partySuggestionPhone: {
    fontSize: 12,
    color: '#666',
  },
  partySuggestionBalance: {
    fontSize: 14,
    fontWeight: '600',
    color: '#28a745',
    marginLeft: 8,
  },
  partySuggestionBalanceNegative: {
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
  partyLoadingIndicator: {
    position: 'absolute',
    right: 12,
    top: 12,
  },
  partyTypeBadge: {
    width: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  partyTypeBadgeCustomer: {
    backgroundColor: '#e3f2fd',
  },
  partyTypeBadgeSupplier: {
    backgroundColor: '#fff3e0',
  },
  partyTypeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  partyTypeTextCustomer: {
    color: '#1976d2',
  },
  partyTypeTextSupplier: {
    color: '#f57c00',
  },
});

export default UnifiedTransaction;

