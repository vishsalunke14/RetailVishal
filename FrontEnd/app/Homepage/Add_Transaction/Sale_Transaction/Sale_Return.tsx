import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, ScrollView, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { getUserData } from '@/utils/auth';
import { createSaleReturn, getSaleInvoicesByUser, getSaleInvoiceById, getSaleReturnsByUser, type CreateSaleReturnRequest, type SaleTransactionItemPayload } from '@/services/saleTransactions';
import { listInvoices, getInvoice } from '@/services/invoice';
import { getCustomers, getSuppliers } from '@/services/customerSupplierService';
import { DatePickerButton } from '../Components/DatePickerButton';
import { useAppAlert } from '@/components/App_Components/AppAlertProvider';

const formatDisplayDate = (value: Date = new Date()) => {
  const dd = value.getDate().toString().padStart(2, '0');
  const mm = (value.getMonth() + 1).toString().padStart(2, '0');
  const yyyy = value.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
};

const toApiDate = (displayDate: string): string | undefined => {
  if (!displayDate || !displayDate.includes('/')) return undefined;
  const [dd, mm, yyyy] = displayDate.split('/');
  if (!dd || !mm || !yyyy) return undefined;
  return `${yyyy}-${mm.padStart(2, '0')}-${dd.padStart(2, '0')}`;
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

const Sale_Return: React.FC = () => {
  const [userId, setUserId] = React.useState<number | null>(null);
  const [isSaving, setIsSaving] = React.useState(false);
  const [receiptNo, setReceiptNo] = React.useState('1');
  const [date, setDate] = React.useState(() => formatDisplayDate());
  const [customerName, setCustomerName] = React.useState('');
  const [phoneNumber, setPhoneNumber] = React.useState('');
  const [invoiceDate, setInvoiceDate] = React.useState('');
  const [invNo, setInvNo] = React.useState('');
  const [totalAmount, setTotalAmount] = React.useState('');
  const [items, setItems] = React.useState<ItemLine[]>([]);
  const [showReceiptModal, setShowReceiptModal] = React.useState(false);
  const [tempReceiptNo, setTempReceiptNo] = React.useState(receiptNo);
  const [usePrefix, setUsePrefix] = React.useState<'none' | 'add'>('none');
  const [showMoreOptions, setShowMoreOptions] = React.useState(false);
  const [showAddPrefixModal, setShowAddPrefixModal] = React.useState(false);
  const [prefixName, setPrefixName] = React.useState('');
  const [gstRate, setGstRate] = React.useState<number>(18);
  const [saleInvoiceId, setSaleInvoiceId] = React.useState<number | undefined>(undefined);

  // Vyapar-like features
  const [customerSuggestions, setCustomerSuggestions] = React.useState<Array<{ name: string; phone?: string; type: 'customer' | 'supplier' }>>([]);
  const [showCustomerSuggestions, setShowCustomerSuggestions] = React.useState(false);
  const [selectedCustomer, setSelectedCustomer] = React.useState<string>('');
  const [customerInvoices, setCustomerInvoices] = React.useState<Array<{ id: number; refNo: string; date: string; amount: number; type?: string }>>([]);
  const [showInvoiceSuggestions, setShowInvoiceSuggestions] = React.useState(false);
  const [invoiceItems, setInvoiceItems] = React.useState<Array<{ itemName: string; quantity: number; returnedQuantity: number; availableQuantity: number; unit: string; rate: number; amount: number }>>([]);
  const [showInvoiceItemsSheet, setShowInvoiceItemsSheet] = React.useState(false);
  const [loadingInvoices, setLoadingInvoices] = React.useState(false);
  const [itemQuantities, setItemQuantities] = React.useState<Map<string, number>>(new Map());
  const [refundMode, setRefundMode] = React.useState<'CREDIT' | 'REFUND'>('CREDIT');
  const { showAlert } = useAppAlert();

  React.useEffect(() => {
    const init = async () => {
      const userData = await getUserData();
      if (userData?.id) {
        setUserId(userData.id);
      }
    };
    init();
  }, []);

  // Auto-generate Sale Return Number
  React.useEffect(() => {
    if (!userId) return;
    const fetchNextNumber = async () => {
      try {
        const returns = await getSaleReturnsByUser(userId).catch(() => []);
        if (returns && returns.length > 0) {
          // Extract numbers from RefNo (e.g., "SR-123" -> 123)
          const ids = returns.map((r: any) => {
            const match = (r.refNo || '').match(/(\d+)$/);
            return match ? parseInt(match[1], 10) : 0;
          });
          const maxId = Math.max(...ids, 0);
          setReceiptNo((maxId + 1).toString());
        } else {
          setReceiptNo('1');
        }
      } catch (e) {
        console.error('Error fetching sale returns for auto-number:', e);
      }
    };
    fetchNextNumber();
  }, [userId]);

  // Load customer and supplier suggestions from all sources
  React.useEffect(() => {
    if (!userId) return;

    const loadCustomers = async () => {
      try {
        const [customers, suppliers, invoices] = await Promise.all([
          getCustomers().catch(() => []),
          getSuppliers().catch(() => []),
          getSaleInvoicesByUser().catch(() => [])
        ]);

        const customerMap = new Map<string, { name: string; phone?: string; type: 'customer' | 'supplier' }>();

        // From customers table
        (customers || []).forEach((p: any) => {
          const name = (p.name || '').trim();
          if (name) {
            customerMap.set(name.toLowerCase(), { name, phone: p.phone, type: 'customer' });
          }
        });

        // From suppliers table
        (suppliers || []).forEach((p: any) => {
          const name = (p.name || '').trim();
          if (name) {
            const key = name.toLowerCase();
            if (!customerMap.has(key)) {
              customerMap.set(key, { name, phone: p.phone, type: 'supplier' });
            } else {
              // If exists, keep customer type (customers take priority)
              const existing = customerMap.get(key)!;
              if (!existing.phone && p.phone) {
                existing.phone = p.phone;
              }
            }
          }
        });

        // From sale invoices (could be customer or supplier name)
        (invoices || []).forEach((inv: { customerName?: string; phoneNumber?: string }) => {
          const name = (inv.customerName || '').trim();
          if (name) {
            const key = name.toLowerCase();
            if (!customerMap.has(key)) {
              customerMap.set(key, { name, phone: inv.phoneNumber, type: 'customer' });
            } else {
              const existing = customerMap.get(key)!;
              if (!existing.phone && inv.phoneNumber) {
                existing.phone = inv.phoneNumber;
              }
            }
          }
        });

        setCustomerSuggestions(Array.from(customerMap.values()));
      } catch (error) {
        console.error('Error loading customers:', error);
      }
    };

    loadCustomers();
  }, [userId]);

  // Filter customer suggestions based on input
  React.useEffect(() => {
    if (!customerName.trim()) {
      setShowCustomerSuggestions(false);
      return;
    }

    const term = customerName.toLowerCase().trim();
    const filtered = customerSuggestions.filter(c =>
      c.name.toLowerCase().includes(term)
    );
    setShowCustomerSuggestions(filtered.length > 0);
  }, [customerName, customerSuggestions]);

  // Load invoices when customer/supplier is selected (search by name)
  React.useEffect(() => {
    if (!userId || !selectedCustomer) {
      setCustomerInvoices([]);
      return;
    }

    const loadCustomerInvoices = async () => {
      setLoadingInvoices(true);
      try {
        const [saleInvoices, legacyInvoicesResponse] = await Promise.all([
          getSaleInvoicesByUser().catch(() => []),
          listInvoices({ size: 1000 }).catch(() => ({ content: [] }))
        ]);

        const legacyInvoices = legacyInvoicesResponse.content || [];

        const normalize = (v?: string) =>
          (v || '')
            .replace(/\s+/g, ' ')
            .trim()
            .toLowerCase();

        const selectedNorm = normalize(selectedCustomer);

        console.log('Filtering invoices for:', selectedNorm); // Debug log

        // Filter Sale Invoices
        const filteredSaleInvoices = (saleInvoices || []).filter((inv: any) => {
          const invCustomer = normalize(inv.customerName);
          return invCustomer === selectedNorm;
        }).map((inv: any) => ({
          id: inv.id,
          refNo: inv.refNo || '',
          date: inv.date || '',
          amount: inv.amount || 0,
          type: 'SALE_INVOICE'
        }));

        // Filter Legacy Invoices
        const filteredLegacyInvoices = (legacyInvoices || []).filter((inv: any) => {
          const invCustomer = normalize(inv.customerName);
          return invCustomer === selectedNorm;
        }).map((inv: any) => ({
          id: inv.id,
          refNo: inv.invoiceNumber || '',
          date: inv.invoiceDate || '',
          amount: inv.grandTotal || 0,
          type: 'INVOICE'
        }));

        const merged = [...filteredSaleInvoices, ...filteredLegacyInvoices];

        console.log('Found invoices:', merged.length); // Debug log
        setCustomerInvoices(merged);
        console.log(
          'Invoices:',
          merged.map((i: any) => i.refNo)
        );
        console.log('Selected:', selectedCustomer);

      } catch (error) {
        console.error('Error loading customer invoices:', error);
        setCustomerInvoices([]);
      } finally {
        setLoadingInvoices(false);
      }
    };

    loadCustomerInvoices();
  }, [userId, selectedCustomer]);

  // Handle customer/supplier selection
  const handleCustomerSelect = (customer: { name: string; phone?: string; type?: 'customer' | 'supplier' }) => {
    setCustomerName(customer.name);
    setSelectedCustomer(customer.name);
    if (customer.phone) {
      setPhoneNumber(customer.phone);
    }
    setShowCustomerSuggestions(false);
  };

  // ... (keep existing imports and initial state)

  // Handle invoice selection
  const handleInvoiceSelect = async (invoice: { id: number; refNo: string; date: string; type?: string }) => {
    setInvNo(invoice.refNo);
    // setReceiptNo(invoice.refNo); // Keep auto-generated Receipt No
    setSaleInvoiceId(invoice.id);
    setSelectedInvoiceType((invoice.type as 'SALE_INVOICE' | 'INVOICE') || 'SALE_INVOICE');
    setShowInvoiceSuggestions(false);

    // Convert date format
    if (invoice.date) {
      const dateObj = new Date(invoice.date);
      const dd = dateObj.getDate().toString().padStart(2, '0');
      const mm = (dateObj.getMonth() + 1).toString().padStart(2, '0');
      const yyyy = dateObj.getFullYear();
      setInvoiceDate(`${dd}/${mm}/${yyyy}`);
    }

    // Load invoice items
    try {
      let items: any[] = [];

      if (invoice.type === 'INVOICE') {
        // Legacy Invoice
        const invoiceDetails = await getInvoice(invoice.id);
        if (invoiceDetails?.items && Array.isArray(invoiceDetails.items)) {
          items = invoiceDetails.items.map((item: any) => {
            const originalQty = parseFloat(item.quantity) || 0;
            // Legacy invoices don't track returnedQuantity per line yet, assume 0 for now or implement logic if available
            const returnedQty = 0;
            const availableQty = originalQty - returnedQty;

            return {
              itemName: item.itemName || '',
              quantity: originalQty,
              returnedQuantity: returnedQty,
              availableQuantity: availableQty,
              unit: 'Unit', // Legacy doesn't store unit text usually
              rate: parseFloat(item.price) || 0,
              amount: (parseFloat(item.price) || 0) * originalQty, // Calc amount if missing
            };
          });
        }
      } else {
        // Sale Invoice (Default)
        const invoiceDetails = await getSaleInvoiceById(invoice.id);
        if (invoiceDetails?.items && Array.isArray(invoiceDetails.items)) {
          items = invoiceDetails.items.map((item: any) => {
            const originalQty = parseFloat(item.quantity) || 0;
            const returnedQty = parseFloat(item.returnedQuantity) || 0;
            const availableQty = originalQty - returnedQty;
            return {
              itemName: item.itemName || '',
              quantity: originalQty,
              returnedQuantity: returnedQty,
              availableQuantity: availableQty,
              unit: item.unit || 'Unit',
              rate: parseFloat(item.rate) || 0,
              amount: parseFloat(item.amount) || 0,
            };
          });
        }
      }

      setInvoiceItems(items);
      // Initialize quantities map with available quantities
      const qtyMap = new Map<string, number>();
      items.forEach((item: { itemName: string; availableQuantity: number }) => {
        qtyMap.set(item.itemName, Math.max(0, item.availableQuantity));
      });
      setItemQuantities(qtyMap);

      // AUTO OPEN SHEET - UX Improvement
      setShowInvoiceItemsSheet(true);

    } catch (error) {
      console.error('Error loading invoice details:', error);
      showAlert({
        type: 'error',
        title: 'Error',
        message: 'Failed to load invoice items',
      });
      setInvoiceItems([]);
      setItemQuantities(new Map());
    }
  };

  // Add item from invoice to return
  const handleAddItemFromInvoice = (invoiceItem: { itemName: string; quantity: number; availableQuantity: number; unit: string; rate: number; amount: number }) => {
    const returnQty = itemQuantities.get(invoiceItem.itemName) || invoiceItem.availableQuantity;

    if (returnQty <= 0) {
      showAlert({
        type: 'error',
        title: 'Invalid Quantity',
        message: 'Return quantity must be greater than 0',
      });
      return;
    }

    if (returnQty > invoiceItem.availableQuantity) {
      showAlert({
        type: 'error',
        title: 'Invalid Quantity',
        message: `Cannot return more than ${invoiceItem.availableQuantity} ${invoiceItem.unit} (${invoiceItem.quantity - (invoiceItem.quantity - invoiceItem.availableQuantity)} already returned)`,
      });
      return;
    }

    // Check if item already exists
    const existingIndex = items.findIndex(item => item.itemName === invoiceItem.itemName);

    if (existingIndex >= 0) {
      // Update existing item
      const existing = items[existingIndex];
      const sub = parseFloat(existing.rate) * returnQty;
      const taxAmt = (sub * gstRate) / 100;
      const total = (sub + taxAmt).toFixed(2);

      const updatedItems = [...items];
      updatedItems[existingIndex] = {
        ...existing,
        quantity: returnQty.toString(),
        tax: taxAmt.toFixed(2),
        total,
      };
      setItems(updatedItems);

      // Recalculate total
      const newTotal = updatedItems.reduce((sum, it) => sum + parseFloat(it.total), 0);
      setTotalAmount(newTotal.toFixed(2));
    } else {
      // Add new item
      const sub = invoiceItem.rate * returnQty;
      const taxAmt = (sub * gstRate) / 100;
      const total = (sub + taxAmt).toFixed(2);

      const newItem: ItemLine = {
        itemName: invoiceItem.itemName,
        quantity: returnQty.toString(),
        unit: invoiceItem.unit,
        rate: invoiceItem.rate.toString(),
        discount: '0.00',
        tax: taxAmt.toFixed(2),
        total,
        taxIncluded: false,
      };

      setItems([...items, newItem]);
      const currentTotal = parseFloat(totalAmount) || 0;
      setTotalAmount((currentTotal + parseFloat(total)).toFixed(2));
    }
  };

  const updateItemQuantity = (itemName: string, newQty: number) => {
    const qtyMap = new Map(itemQuantities);
    qtyMap.set(itemName, Math.max(0, newQty));
    setItemQuantities(qtyMap);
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


  const [selectedInvoiceType, setSelectedInvoiceType] = React.useState<'SALE_INVOICE' | 'INVOICE'>('SALE_INVOICE');

  // ... existing code ...

  const handleSaveSaleReturn = async (resetAfter: boolean = false) => {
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
    const explicitTotal = toNumber(totalAmount);
    const computedTotal = payloadItems.reduce((sum, item) => sum + (item.amount || 0), 0) || 0;
    const amountValue = explicitTotal > 0 ? explicitTotal : computedTotal;

    if (amountValue <= 0 && payloadItems.length === 0) {
      showAlert({
        type: 'error',
        title: 'Invalid amount',
        message: 'Please add items or enter a total amount.',
      });
      return;
    }

    setIsSaving(true);
    try {
      const prefixValue = getPrefixValue();

      // Only send saleInvoiceId if it's a dedicated SaleInvoice
      // For legacy/original invoices, we just send details textually
      const linkedSaleInvoiceId = selectedInvoiceType === 'SALE_INVOICE' ? saleInvoiceId : undefined;

      const payload: CreateSaleReturnRequest = {
        userId,
        saleInvoiceId: linkedSaleInvoiceId,
        customerName: customerName.trim(),
        phoneNumber: phoneNumber.trim() || undefined,
        invoiceDate: toApiDate(invoiceDate),
        invoiceNo: invNo.trim() || undefined,
        amount: amountValue,
        reason: undefined, // Can be added later if needed
        refundStatus: refundMode === 'REFUND' ? 'REFUNDED' : 'PENDING',
        refundAmount: refundMode === 'REFUND' ? amountValue : 0,
        refPrefix: prefixValue,
        refNo: receiptNo,
        date: toApiDate(date) || new Date().toISOString().slice(0, 10),
        items: payloadItems.length > 0 ? payloadItems : undefined,
      };

      const response = await createSaleReturn(payload);
      showAlert({
        type: 'success',
        title: 'Success',
        message: 'Sale Return created successfully!',
        primaryLabel: 'OK',
        onPrimaryPress: () => {
          if (resetAfter) {
            // Reset form
            setCustomerName('');
            setPhoneNumber('');
            setInvoiceDate('');
            setInvNo('');
            setTotalAmount('');
            setItems([]);
            setDate(() => formatDisplayDate());
            setReceiptNo('1');
            setUsePrefix('none');
            setPrefixName('');
          } else {
            router.back();
          }
        },
      });
    } catch (error: any) {
      console.error('Error creating sale return:', error);
      showAlert({
        type: 'error',
        title: 'Error',
        message: error.response?.data?.message || error.message || 'Failed to create sale return. Please try again.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  // ... (keep existing helper functions)

  return (
    <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Sale Return / Credit Note</Text>
        <TouchableOpacity onPress={() => router.push('/Transaction_Settings' as any)}>
          <Ionicons name="settings-outline" size={24} color="#333" />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Top Meta Data Card */}
        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <View>
              <Text style={styles.label}>Return No.</Text>
              <TouchableOpacity
                style={styles.receiptButton}
                onPress={() => {
                  setTempReceiptNo(receiptNo);
                  setShowReceiptModal(true);
                }}
              >
                <Text style={styles.receiptText}>{getPrefixValue() ? `${getPrefixValue()}-` : ''}{receiptNo}</Text>
                <Ionicons name="chevron-down" size={14} color="#666" />
              </TouchableOpacity>
            </View>
            <View>
              <Text style={[styles.label, { textAlign: 'right' }]}>Date</Text>
              <DatePickerButton value={date} onChange={setDate} />
            </View>
          </View>
        </View>

        {/* Party Selection Section */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Party Details</Text>
        </View>

        {selectedCustomer ? (
          <View style={styles.selectedPartyCard}>
            <View style={styles.partyAvatar}>
              <Text style={styles.partyAvatarText}>{selectedCustomer.charAt(0).toUpperCase()}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.partyName}>{selectedCustomer}</Text>
              {phoneNumber ? <Text style={styles.partySub}>{phoneNumber}</Text> : null}
            </View>
            <TouchableOpacity onPress={() => {
              setSelectedCustomer('');
              setCustomerName('');
              setPhoneNumber('');
              setItems([]);
              setInvNo('');
              setSaleInvoiceId(undefined);
            }} style={styles.changePartyBtn}>
              <Text style={styles.changePartyText}>CHANGE</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.inputCard}>
            <Text style={styles.label}>Customer Name *</Text>
            <TextInput
              style={styles.input}
              value={customerName}
              placeholder="Search Party Name..."
              onChangeText={(text) => {
                setCustomerName(text);
                // Reset selection logic handled in useEffect
              }}
              onFocus={() => {
                if (customerName.trim()) setShowCustomerSuggestions(true);
              }}
            />
            {/* Suggestions List */}
            {showCustomerSuggestions && customerSuggestions.length > 0 && (
              <View style={styles.suggestionsDropdown}>
                <ScrollView keyboardShouldPersistTaps="always" style={{ maxHeight: 200 }}>
                  {customerSuggestions
                    .filter(c => c.name.toLowerCase().includes(customerName.toLowerCase()))
                    .map((item, idx) => (
                      <TouchableOpacity
                        key={idx}
                        style={styles.suggestionRow}
                        onPress={() => handleCustomerSelect(item)}
                      >
                        <View style={styles.row}>
                          <Text style={styles.suggestionMain}>{item.name}</Text>
                          <View style={[styles.badge, item.type === 'supplier' ? styles.badgeOrange : styles.badgeBlue]}>
                            <Text style={[styles.badgeText, item.type === 'supplier' ? styles.badgeTextOrange : styles.badgeTextBlue]}>
                              {item.type === 'supplier' ? 'SUP' : 'CUST'}
                            </Text>
                          </View>
                        </View>
                        {item.phone && <Text style={styles.suggestionSub}>{item.phone}</Text>}
                      </TouchableOpacity>
                    ))
                  }
                </ScrollView>
              </View>
            )}
          </View>
        )}

        {/* Invoice Selection Section - Only shows after party is selected */}
        {selectedCustomer && (
          <>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>original Invoice Details</Text>
            </View>
            <View style={styles.card}>
              {saleInvoiceId ? (
                <View style={styles.invoiceSelectedRow}>
                  <View>
                    <Text style={styles.label}>Selected Invoice</Text>
                    <Text style={styles.invoiceMainText}>Inv: {invNo}</Text>
                    <Text style={styles.invoiceDateText}>{invoiceDate}</Text>
                  </View>
                  <TouchableOpacity onPress={() => {
                    setSaleInvoiceId(undefined);
                    setInvNo('');
                    setInvoiceDate('');
                    setInvoiceItems([]);
                  }}>
                    <Ionicons name="close-circle" size={24} color="#999" />
                  </TouchableOpacity>
                </View>
              ) : (
                <View>
                  <Text style={styles.label}>Select Invoice to Return from</Text>
                  <TouchableOpacity
                    style={styles.selectInvoiceBtn}
                    onPress={() => {
                      if (loadingInvoices) return;
                      if (customerInvoices.length === 0) {
                        showAlert({
                          type: 'info',
                          title: 'No Invoices Found',
                          message: `No sale invoices or legacy invoices found for "${selectedCustomer}".`,
                          primaryLabel: 'OK',
                          secondaryLabel: 'Retry',
                          onSecondaryPress: () => setUserId(prev => prev), // Triggers useEffect
                        });
                      } else {
                        setShowInvoiceSuggestions(true);
                      }
                    }}
                  >
                    <Text style={styles.selectInvoiceText}>
                      {loadingInvoices
                        ? 'Loading Invoices...'
                        : customerInvoices.length === 0
                          ? 'No Invoices Found (Select to Check)'
                          : 'Select Invoice'}
                    </Text>
                    <Ionicons name="chevron-down" size={16} color="#c6040a" />
                  </TouchableOpacity>

                  {/* Manual Override Inputs if they want to skip selection */}
                  <TouchableOpacity onPress={() => setShowInvoiceSuggestions(!showInvoiceSuggestions)}>
                    <Text style={styles.manualEntryLink}>or enter details manually</Text>
                  </TouchableOpacity>
                </View>
              )}

              {/* Invoice Suggestions Dropdown */}
              {showInvoiceSuggestions && customerInvoices.length > 0 && !saleInvoiceId && (
                <View style={styles.invoiceDropdown}>
                  {customerInvoices.map(inv => (
                    <TouchableOpacity
                      key={inv.id}
                      style={styles.invoiceRow}
                      onPress={() => handleInvoiceSelect(inv)}
                    >
                      <View>
                        <Text style={styles.invoiceRowNo}>{inv.refNo}</Text>
                        <Text style={styles.invoiceRowDate}>{inv.date ? formatDisplayDate(new Date(inv.date)) : ''}</Text>
                      </View>
                      <Text style={styles.invoiceRowAmount}>₹{inv.amount.toFixed(2)}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </View>
          </>
        )}

        {/* Items List Section */}
        {items.length > 0 ? (
          <View style={styles.itemsSection}>
            <View style={styles.rowBetween}>
              <Text style={styles.sectionTitle}>Returned Items ({items.length})</Text>
              {saleInvoiceId && (
                <TouchableOpacity onPress={() => setShowInvoiceItemsSheet(true)}>
                  <Text style={styles.addMoreLink}>+ Add / Edit</Text>
                </TouchableOpacity>
              )}
            </View>

            {items.map((item, index) => (
              <View key={index} style={styles.addedItemCard}>
                <View style={styles.rowBetween}>
                  <Text style={styles.addedItemName}>{item.itemName}</Text>
                  <Text style={styles.addedItemTotal}>₹{item.total}</Text>
                </View>
                <View style={styles.rowBetween}>
                  <Text style={styles.addedItemSub}>
                    {item.quantity} {item.unit} x ₹{parseFloat(item.rate).toFixed(2)}
                  </Text>
                  {/* Simple delete for now */}
                  <TouchableOpacity onPress={() => {
                    const newItems = items.filter((_, i) => i !== index);
                    setItems(newItems);
                    // Recalculate total
                    const newTotal = newItems.reduce((sum, it) => sum + parseFloat(it.total), 0);
                    setTotalAmount(newTotal.toFixed(2));
                  }}>
                    <Ionicons name="trash-outline" size={18} color="#c6040a" />
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
        ) : (
          saleInvoiceId && (
            <TouchableOpacity
              style={styles.emptyStateBtn}
              onPress={() => setShowInvoiceItemsSheet(true)}
            >
              <Ionicons name="add-circle" size={32} color="#c6040a" />
              <Text style={styles.emptyStateText}>Add Items from Invoice</Text>
            </TouchableOpacity>
          )
        )}

        {/* Payment / Refund Section */}
        <View style={styles.card}>
          <Text style={styles.label}>Refund Action</Text>
          {/* Simple Toggle - will implement logic later if needed, for now assuming Credit Note (Wallet) */}
          <View style={styles.segmentContainer}>
            <View style={[styles.segment, styles.segmentActive]}>
              <Text style={styles.segmentTextActive}>Credit Note</Text>
            </View>
            <View style={[styles.segment, { opacity: 0.5 }]}>
              <Text style={styles.segmentText}>Cash Refund</Text>
            </View>
          </View>
          <Text style={styles.helperText}>Amount will be credited to customer's balance.</Text>

          <View style={styles.totalRow}>
            <Text style={styles.grandTotalLabel}>Total Refund Amount</Text>
            <Text style={styles.grandTotalValue}>₹ {totalAmount || '0.00'}</Text>
          </View>
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Footer buttons */}
      <SafeAreaView style={styles.footer} edges={["bottom"]}>
        <TouchableOpacity
          style={[styles.saveNewButton, isSaving && styles.buttonDisabled]}
          onPress={() => handleSaveSaleReturn(true)}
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
          onPress={() => handleSaveSaleReturn(false)}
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

      {showReceiptModal && (
        <View style={styles.modalOverlay}>
          <View style={styles.bottomSheet}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Change Receipt No.</Text>
              <TouchableOpacity onPress={() => setShowReceiptModal(false)}>
                <Ionicons name="close" size={22} color="#333" />
              </TouchableOpacity>
            </View>

            <Text style={styles.sheetSubTitle}>Invoice Prefix</Text>
            <View style={styles.prefixRow}>
              <TouchableOpacity
                style={[styles.prefixPill, usePrefix === 'none' && styles.prefixPillActiveNone]}
                onPress={() => setUsePrefix('none')}
              >
                <Text style={[styles.prefixPillText, usePrefix === 'none' && styles.prefixPillTextActiveNone]}>None</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.prefixPill, usePrefix === 'add' && styles.prefixPillActiveAdd]}
                onPress={() => { setUsePrefix('add'); setShowAddPrefixModal(true); }}
              >
                <Text style={[styles.prefixPillText, usePrefix === 'add' && styles.prefixPillTextActiveAdd]}>Add Prefix</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.sheetSubTitle}>Return No.</Text>
            <View style={styles.sheetInputWrapper}>
              <TextInput
                style={styles.sheetInput}
                value={tempReceiptNo}
                onChangeText={setTempReceiptNo}
                keyboardType="number-pad"
              />
            </View>

            <TouchableOpacity
              style={styles.sheetSaveButton}
              onPress={() => {
                setReceiptNo(tempReceiptNo);
                setShowReceiptModal(false);
              }}
            >
              <Text style={styles.sheetSaveText}>Save</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {showMoreOptions && (
        <View style={styles.modalOverlay}>
          <View style={styles.moreOptionsSheet}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>More Options</Text>
              <TouchableOpacity onPress={() => setShowMoreOptions(false)}>
                <Ionicons name="close" size={22} color="#333" />
              </TouchableOpacity>
            </View>
            <TouchableOpacity style={styles.optionRow}>
              <Text style={styles.optionText}>Share</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.optionRow}>
              <Text style={styles.optionText}>Print</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}




      {/* Invoice Items Sheet - Vyapar style */}
      {showInvoiceItemsSheet && (
        <View style={styles.modalOverlay}>
          <View style={styles.bottomSheet}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Select Items to Return</Text>
              <TouchableOpacity onPress={() => {
                setShowInvoiceItemsSheet(false);
                setInvoiceItems([]);
              }}>
                <Ionicons name="close" size={22} color="#333" />
              </TouchableOpacity>
            </View>
            <Text style={styles.sheetSubTitle}>Items from Invoice: {invNo}</Text>
            <ScrollView style={{ maxHeight: 400 }}>
              {invoiceItems.length === 0 ? (
                <Text style={styles.noItemsText}>No items found in this invoice</Text>
              ) : (
                invoiceItems.map((item, index) => {
                  const alreadyAdded = items.some(i => i.itemName === item.itemName);
                  const returnQty = itemQuantities.get(item.itemName) ?? item.quantity;
                  return (
                    <View key={index} style={[styles.invoiceItemRow, alreadyAdded && styles.invoiceItemRowAdded]}>
                      <View style={styles.invoiceItemLeft}>
                        <Text style={styles.invoiceItemName}>{item.itemName}</Text>
                        <Text style={styles.invoiceItemDetails}>
                          Original: {item.quantity} {item.unit}
                          {item.returnedQuantity > 0 && (
                            <Text style={{ color: '#c6040a' }}> • Returned: {item.returnedQuantity} {item.unit}</Text>
                          )}
                          {' • '}Available: <Text style={{ fontWeight: '600', color: '#c6040a' }}>{item.availableQuantity} {item.unit}</Text>
                          {' • '}Rate: ₹{item.rate.toFixed(2)} • Amount: ₹{item.amount.toFixed(2)}
                        </Text>
                        <View style={styles.quantitySelector}>
                          <Text style={styles.quantityLabel}>Return Qty:</Text>
                          <View style={styles.quantityControls}>
                            <TouchableOpacity
                              style={styles.qtyButton}
                              onPress={() => updateItemQuantity(item.itemName, Math.max(0, returnQty - 1))}
                            >
                              <Ionicons name="remove-circle-outline" size={20} color="#c6040a" />
                            </TouchableOpacity>
                            <TextInput
                              style={styles.qtyInput}
                              value={returnQty.toString()}
                              onChangeText={(text) => {
                                const num = parseFloat(text) || 0;
                                updateItemQuantity(item.itemName, Math.min(item.availableQuantity, Math.max(0, num)));
                              }}
                              keyboardType="numeric"
                            />
                            <TouchableOpacity
                              style={styles.qtyButton}
                              onPress={() => updateItemQuantity(item.itemName, Math.min(item.availableQuantity, returnQty + 1))}
                            >
                              <Ionicons name="add-circle-outline" size={20} color="#c6040a" />
                            </TouchableOpacity>
                            <Text style={styles.qtyUnit}>{item.unit}</Text>
                          </View>
                        </View>
                        {alreadyAdded && (
                          <Text style={styles.alreadyAddedText}>✓ In return list</Text>
                        )}
                      </View>
                      <TouchableOpacity
                        onPress={() => handleAddItemFromInvoice({ ...item, quantity: returnQty, availableQuantity: item.availableQuantity })}
                        style={styles.addItemButton}
                      >
                        <Ionicons
                          name={alreadyAdded ? "checkmark-circle" : "add-circle"}
                          size={24}
                          color={alreadyAdded ? "#4caf50" : "#c6040a"}
                        />
                      </TouchableOpacity>
                    </View>
                  );
                })
              )}
            </ScrollView>
            <TouchableOpacity
              style={styles.sheetSaveButton}
              onPress={() => {
                setShowInvoiceItemsSheet(false);
                setInvoiceItems([]);
              }}
            >
              <Text style={styles.sheetSaveText}>Done</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {showAddPrefixModal && (
        <View style={styles.centerModalOverlay}>
          <View style={styles.centerCard}>
            <Text style={styles.centerTitle}>Add Prefix</Text>
            <Text style={styles.centerLabel}>Prefix Name</Text>
            <View style={styles.centerInputWrapper}>
              <TextInput
                style={styles.centerInput}
                value={prefixName}
                onChangeText={setPrefixName}
                placeholder="e.g., INV"
                placeholderTextColor="#9aa7b2"
                autoCapitalize="characters"
              />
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
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#EFF2F5' },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 14, backgroundColor: '#fff',
    borderBottomWidth: 1, borderBottomColor: '#eee'
  },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#111' },
  content: { flex: 1, padding: 12 },

  // Section Headers
  sectionHeader: { marginBottom: 8, marginTop: 16 },
  sectionTitle: { fontSize: 14, fontWeight: '600', color: '#666', textTransform: 'uppercase', letterSpacing: 0.5 },

  // Cards
  card: {
    backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 16,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 3, elevation: 2
  },
  inputCard: {
    backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 16,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 3, elevation: 2,
    zIndex: 100
  },

  // Party Card
  selectedPartyCard: {
    backgroundColor: '#fff', borderRadius: 12, padding: 12, marginBottom: 16,
    flexDirection: 'row', alignItems: 'center', borderColor: '#c6040a', borderWidth: 1,
    shadowColor: '#c6040a', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, elevation: 4
  },
  partyAvatar: {
    width: 48, height: 48, borderRadius: 24, backgroundColor: '#e3f2fd',
    justifyContent: 'center', alignItems: 'center', marginRight: 12
  },
  partyAvatarText: { fontSize: 20, fontWeight: '700', color: '#c6040a' },
  partyName: { fontSize: 16, fontWeight: '700', color: '#333' },
  partySub: { fontSize: 13, color: '#666', marginTop: 2 },
  changePartyBtn: { paddingVertical: 6, paddingHorizontal: 12, backgroundColor: '#f5f5f5', borderRadius: 6 },
  changePartyText: { fontSize: 11, fontWeight: '700', color: '#666' },

  // Inputs
  label: { fontSize: 12, color: '#888', marginBottom: 6, fontWeight: '500' },
  input: {
    fontSize: 16, color: '#333', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#eee'
  },

  // Suggestions
  suggestionsDropdown: {
    position: 'absolute', top: 75, left: 12, right: 12, backgroundColor: '#fff',
    borderRadius: 8, maxHeight: 220, borderWidth: 1, borderColor: '#eee', zIndex: 100,
    elevation: 8, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 10
  },
  suggestionRow: {
    padding: 12, borderBottomWidth: 1, borderBottomColor: '#f5f5f5'
  },
  suggestionMain: { fontSize: 14, fontWeight: '600', color: '#333' },
  suggestionSub: { fontSize: 12, color: '#888' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  badge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  badgeBlue: { backgroundColor: '#e3f2fd' },
  badgeOrange: { backgroundColor: '#fff3e0' },
  badgeText: { fontSize: 10, fontWeight: '700' },
  badgeTextBlue: { color: '#c6040a' },
  badgeTextOrange: { color: '#ef6c00' },

  // Rows and layout
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },

  // Invoice Selection
  selectInvoiceBtn: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    padding: 12, backgroundColor: '#f8f9fa', borderRadius: 8, borderWidth: 1, borderColor: '#eee',
    marginTop: 6
  },
  selectInvoiceText: { fontSize: 14, color: '#333' },
  manualEntryLink: {
    marginTop: 12, alignSelf: 'center', color: '#c6040a', fontSize: 13, fontWeight: '500'
  },
  invoiceSelectedRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    padding: 12, backgroundColor: '#e3f2fd', borderRadius: 8, borderColor: '#c6040a', borderWidth: 1
  },
  invoiceMainText: { fontSize: 15, fontWeight: '700', color: '#c6040a' },
  invoiceDateText: { fontSize: 12, color: '#555' },
  invoiceDropdown: {
    marginTop: 8, backgroundColor: '#fff', borderWidth: 1, borderColor: '#eee', borderRadius: 8
  },
  invoiceRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    padding: 12, borderBottomWidth: 1, borderBottomColor: '#eee'
  },
  invoiceRowNo: { fontSize: 14, fontWeight: '600', color: '#333' },
  invoiceRowDate: { fontSize: 12, color: '#888' },
  invoiceRowAmount: { fontSize: 14, fontWeight: '700', color: '#2e7d32' },

  // Items
  itemsSection: { marginBottom: 16 },
  addMoreLink: { color: '#c6040a', fontWeight: '600', fontSize: 14 },
  addedItemCard: {
    backgroundColor: '#fff', padding: 12, borderRadius: 8, marginBottom: 8,
    borderLeftWidth: 4, borderLeftColor: '#c6040a',
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 2, elevation: 1
  },
  addedItemName: { fontSize: 14, fontWeight: '600', color: '#333' },
  addedItemTotal: { fontSize: 14, fontWeight: '700', color: '#333' },
  addedItemSub: { fontSize: 12, color: '#666', marginTop: 4 },
  emptyStateBtn: {
    backgroundColor: '#e3f2fd', padding: 24, borderRadius: 12, alignItems: 'center', marginBottom: 20,
    borderWidth: 1, borderColor: '#c6040a', borderStyle: 'dashed'
  },
  emptyStateText: { marginTop: 8, color: '#c6040a', fontWeight: '600', fontSize: 15 },

  // Refund Segment
  segmentContainer: {
    flexDirection: 'row', backgroundColor: '#f5f5f5', borderRadius: 8, padding: 4, marginTop: 12, marginBottom: 16
  },
  segment: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: 6 },
  segmentActive: { backgroundColor: '#fff', shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.1, elevation: 1 },
  segmentText: { fontSize: 13, color: '#666', fontWeight: '500' },
  segmentTextActive: { fontSize: 13, color: '#c6040a', fontWeight: '700' },
  helperText: { fontSize: 12, color: '#888', fontStyle: 'italic', marginBottom: 12 },

  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 12, borderTopWidth: 1, borderTopColor: '#eee' },
  grandTotalLabel: { fontSize: 16, fontWeight: '600', color: '#333' },
  grandTotalValue: { fontSize: 20, fontWeight: '700', color: '#c6040a' },

  // Receipt Button
  receiptButton: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 4 },
  receiptText: { fontSize: 14, fontWeight: '600', color: '#333' },

  // Footer
  footer: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16,
    paddingVertical: 16, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: '#e0e0e0'
  },
  saveNewButton: {
    backgroundColor: '#fff', borderWidth: 1, borderColor: '#e0e0e0', borderRadius: 8,
    paddingHorizontal: 20, paddingVertical: 12, flex: 1, marginRight: 8, alignItems: 'center'
  },
  saveNewText: { fontSize: 16, fontWeight: '500', color: '#333' },
  saveButton: { backgroundColor: '#c6040a', borderRadius: 8, paddingHorizontal: 20, paddingVertical: 12, flex: 1, marginRight: 8, alignItems: 'center' },
  saveText: { fontSize: 16, fontWeight: '500', color: '#fff' },
  shareFloatingButton: {
    width: 48, height: 48, borderRadius: 24, backgroundColor: '#c6040a', justifyContent: 'center', alignItems: 'center'
  },
  buttonDisabled: { opacity: 0.6 },

  // Keep existing Modal styles just in case
  modalOverlay: {
    position: 'absolute', left: 0, right: 0, top: 0, bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end', zIndex: 1000
  },
  bottomSheet: {
    backgroundColor: '#fff', borderTopLeftRadius: 16, borderTopRightRadius: 16,
    paddingHorizontal: 16, paddingTop: 16, paddingBottom: 24, maxHeight: '80%'
  },
  sheetHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12
  },
  sheetTitle: { fontSize: 16, fontWeight: '600', color: '#333' },
  sheetSubTitle: { fontSize: 12, color: '#666', marginTop: 8, marginBottom: 8 },
  sheetInputWrapper: {
    borderWidth: 1, borderColor: '#e0e0e0', borderRadius: 6, paddingHorizontal: 10, paddingVertical: 8, marginBottom: 16
  },
  sheetInput: { fontSize: 14, color: '#333' },
  sheetSaveButton: {
    backgroundColor: '#c6040a', borderRadius: 8, alignItems: 'center', paddingVertical: 12
  },
  sheetSaveText: { color: '#fff', fontSize: 16, fontWeight: '600' },

  // Invoice items sheet specific
  invoiceItemRow: {
    flexDirection: 'row', justifyContent: 'space-between', padding: 12, borderBottomWidth: 1, borderBottomColor: '#f0f0f0'
  },
  invoiceItemRowAdded: { backgroundColor: '#f0f8f0' },
  invoiceItemLeft: { flex: 1, marginRight: 12 },
  invoiceItemName: { fontSize: 14, fontWeight: '600', color: '#333', marginBottom: 4 },
  invoiceItemDetails: { fontSize: 12, color: '#666', marginBottom: 8 },
  quantitySelector: { marginTop: 4 },
  quantityLabel: { fontSize: 12, color: '#666', marginBottom: 4 },
  quantityControls: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  qtyButton: { padding: 4 },
  qtyInput: { borderWidth: 1, borderColor: '#e0e0e0', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 4, minWidth: 60, textAlign: 'center', color: '#333' },
  qtyUnit: { fontSize: 12, color: '#666' },
  addItemButton: { padding: 8 },
  alreadyAddedText: { fontSize: 11, color: '#4caf50', marginTop: 4, fontWeight: '500' },
  noItemsText: { padding: 20, textAlign: 'center', color: '#666', fontSize: 14 },

  // Prefix specific
  prefixRow: { flexDirection: 'row', gap: 12, marginBottom: 12 },
  prefixPill: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, borderWidth: 1, borderColor: '#e0e0e0', backgroundColor: '#fff' },
  prefixPillActiveNone: { backgroundColor: '#fff5f5', borderColor: '#ffb3b3' },
  prefixPillActiveAdd: { backgroundColor: '#FFF5F5', borderColor: '#ffb3b3' },
  prefixPillText: { fontSize: 12, color: '#666' },
  prefixPillTextActiveNone: { color: '#ff4d4d' },
  prefixPillTextActiveAdd: { color: '#c6040a' },

  separator: { height: 1, backgroundColor: '#e3f2fd' },

  // Center Modal
  centerModalOverlay: {
    position: 'absolute', left: 0, right: 0, top: 0, bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', alignItems: 'center', paddingHorizontal: 20, zIndex: 1100
  },
  centerCard: {
    width: '100%', maxWidth: 480, backgroundColor: '#fff', borderRadius: 12,
    paddingHorizontal: 16, paddingVertical: 16
  },
  centerTitle: { fontSize: 18, fontWeight: '600', color: '#111', marginBottom: 12 },
  centerLabel: { fontSize: 12, color: '#c6040a', marginBottom: 6 },
  centerInputWrapper: {
    borderWidth: 2, borderColor: '#c6040a', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 8, marginBottom: 16
  },
  centerInput: { fontSize: 16, color: '#333' },
  centerActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 24 },
  centerActionText: { color: '#c6040a', fontSize: 16, fontWeight: '600' },

  moreOptionsSheet: {
    backgroundColor: '#fff', borderTopLeftRadius: 16, borderTopRightRadius: 16,
    paddingHorizontal: 16, paddingTop: 16, paddingBottom: 8
  },
  optionRow: { paddingVertical: 14, borderTopWidth: 1, borderTopColor: '#f0f0f0' },
  optionText: { fontSize: 14, color: '#333' },
});


export default Sale_Return;
