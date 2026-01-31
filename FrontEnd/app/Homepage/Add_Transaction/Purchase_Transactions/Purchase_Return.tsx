import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, ScrollView, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { getUserData } from '@/utils/auth';
import { getPurchases } from '@/services/purchaseService';
import { getSuppliers, getCustomers } from '@/services/customerSupplierService';
import { createPurchaseReturn, getPurchaseReturnsByPurchaseInvoice, type PurchaseReturnRequestDTO, type PurchaseReturnItemDTO } from '@/services/purchaseReturnService';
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

const PurchaseReturn: React.FC = () => {
  const [userId, setUserId] = React.useState<number | null>(null);
  const [isSaving, setIsSaving] = React.useState(false);
  const [documentNo, setDocumentNo] = React.useState('1');
  const [date, setDate] = React.useState(() => formatDisplayDate());
  const [partyName, setPartyName] = React.useState('');
  const [phoneNumber, setPhoneNumber] = React.useState('');
  const [billDate, setBillDate] = React.useState('');
  const [billNo, setBillNo] = React.useState('');
  const [totalAmount, setTotalAmount] = React.useState('');
  const [items, setItems] = React.useState<ItemLine[]>([]);

  // Modals & Sheets
  const [showDocumentNoModal, setShowDocumentNoModal] = React.useState(false);
  const [tempDocumentNo, setTempDocumentNo] = React.useState(documentNo);
  const [usePrefix, setUsePrefix] = React.useState<'none' | 'add'>('none');
  const [showMoreOptions, setShowMoreOptions] = React.useState(false);
  const [showAddPrefixModal, setShowAddPrefixModal] = React.useState(false);
  const [prefixName, setPrefixName] = React.useState('');

  const [gstRate, setGstRate] = React.useState<number>(18);
  const [purchaseInvoiceId, setPurchaseInvoiceId] = React.useState<number | undefined>(undefined);

  // Supplier / Invoice Selection
  const [supplierSuggestions, setSupplierSuggestions] = React.useState<Array<{ name: string; phone?: string; type: 'customer' | 'supplier' }>>([]);
  const [showSupplierSuggestions, setShowSupplierSuggestions] = React.useState(false);
  const [selectedSupplier, setSelectedSupplier] = React.useState<string>('');
  const [supplierInvoices, setSupplierInvoices] = React.useState<Array<{ id: number; billNo: string; date: string; amount: number; originalItems: any[] }>>([]);
  const [showInvoiceSuggestions, setShowInvoiceSuggestions] = React.useState(false);
  const [loadingInvoices, setLoadingInvoices] = React.useState(false);

  // Item Selection
  const [invoiceItems, setInvoiceItems] = React.useState<Array<{ itemName: string; quantity: number; returnedQuantity: number; availableQuantity: number; unit: string; rate: number; amount: number }>>([]);
  const [showInvoiceItemsSheet, setShowInvoiceItemsSheet] = React.useState(false);
  const [itemQuantities, setItemQuantities] = React.useState<Map<string, number>>(new Map());

  // Refund Mode
  const [refundMode, setRefundMode] = React.useState<'DEBIT' | 'REFUND'>('DEBIT');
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

  // Load Suppliers
  React.useEffect(() => {
    if (!userId) return;

    const loadSuppliers = async () => {
      try {
        const [suppliers, customers, purchases] = await Promise.all([
          getSuppliers().catch(() => []),
          getCustomers().catch(() => []),
          getPurchases().catch(() => [])
        ]);

        const supplierMap = new Map<string, { name: string; phone?: string; type: 'customer' | 'supplier' }>();

        // From Suppliers
        (suppliers || []).forEach((p: any) => {
          const name = (p.name || '').trim();
          if (name) supplierMap.set(name.toLowerCase(), { name, phone: p.phone, type: 'supplier' });
        });

        // From Customers (fallback)
        (customers || []).forEach((p: any) => {
          const name = (p.name || '').trim();
          const key = name.toLowerCase();
          if (!supplierMap.has(key)) {
            supplierMap.set(key, { name, phone: p.phone, type: 'customer' });
          }
        });

        // From Purchases
        (purchases || []).forEach((p: any) => {
          const name = (p.customer?.name || '').trim();
          if (name) {
            const key = name.toLowerCase();
            if (!supplierMap.has(key)) {
              supplierMap.set(key, { name, phone: p.customer?.phone, type: 'supplier' });
            }
          }
        });

        setSupplierSuggestions(Array.from(supplierMap.values()));
      } catch (error) {
        console.error('Error loading suppliers:', error);
      }
    };
    loadSuppliers();
  }, [userId]);

  // Filter suggestions
  React.useEffect(() => {
    if (!partyName.trim()) {
      setShowSupplierSuggestions(false);
      return;
    }
    const term = partyName.toLowerCase().trim();
    const filtered = supplierSuggestions.filter(s => s.name.toLowerCase().includes(term));
    setShowSupplierSuggestions(filtered.length > 0);
  }, [partyName, supplierSuggestions]);

  // Load Invoices when Supplier Selected
  React.useEffect(() => {
    if (!userId || !selectedSupplier) {
      setSupplierInvoices([]);
      return;
    }

    const loadInvoices = async () => {
      setLoadingInvoices(true);
      try {
        const allPurchases = await getPurchases();
        const filtered = allPurchases.filter(p =>
          (p.customer?.name || '').trim().toLowerCase() === selectedSupplier.toLowerCase()
        ).map(p => ({
          id: p.id,
          billNo: p.billNo,
          date: p.purchaseDate,
          amount: p.totalAmount,
          originalItems: p.items,
        })).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

        setSupplierInvoices(filtered);
      } catch (error) {
        console.error('Error loading invoices:', error);
      } finally {
        setLoadingInvoices(false);
      }
    };
    loadInvoices();
  }, [userId, selectedSupplier]);

  const handleSupplierSelect = (s: { name: string; phone?: string }) => {
    setPartyName(s.name);
    setSelectedSupplier(s.name);
    if (s.phone) setPhoneNumber(s.phone);
    setShowSupplierSuggestions(false);
  };

  const handleInvoiceSelect = async (invoice: { id: number; billNo: string; date: string; originalItems: any[] }) => {
    setBillNo(invoice.billNo);
    setDocumentNo(invoice.billNo); // Sync Document No with Bill No
    setPurchaseInvoiceId(invoice.id);
    setShowInvoiceSuggestions(false);

    if (invoice.date) {
      const dateObj = new Date(invoice.date);
      const dd = dateObj.getDate().toString().padStart(2, '0');
      const mm = (dateObj.getMonth() + 1).toString().padStart(2, '0');
      const yyyy = dateObj.getFullYear();
      setBillDate(`${dd}/${mm}/${yyyy}`);
    }

    // Load available items
    try {
      const previousReturns = await getPurchaseReturnsByPurchaseInvoice(invoice.id);

      const returnedMap = new Map<string, number>();
      previousReturns.forEach(ret => {
        ret.items.forEach(item => {
          const current = returnedMap.get(item.itemName) || 0;
          returnedMap.set(item.itemName, current + item.quantity);
        });
      });

      const items = (invoice.originalItems || []).map((item: any) => {
        const originalQty = parseFloat(item.quantity) || 0;
        const returnedQty = returnedMap.get(item.name) || 0;
        const availableQty = Math.max(0, originalQty - returnedQty);

        // Calculate rate (Purchase Price)
        const rawRate = item.purchasePrice ?? item.rate ?? item.price ?? 0;
        const rate = parseFloat(rawRate.toString()) || 0;
        const amount = rate * originalQty;

        return {
          itemName: item.name || '',
          quantity: originalQty,
          returnedQuantity: returnedQty,
          availableQuantity: availableQty,
          unit: item.primaryUnit || 'Unit',
          rate: rate,
          amount: amount,
        };
      });

      setInvoiceItems(items);
      const qtyMap = new Map<string, number>();
      items.forEach((i: any) => qtyMap.set(i.itemName, i.availableQuantity));
      setItemQuantities(qtyMap);

      // Auto open sheet
      setShowInvoiceItemsSheet(true);

    } catch (error) {
      console.error('Error loading return history:', error);
      showAlert({
        type: 'error',
        title: 'Error',
        message: 'Failed to calculate available quantities',
      });
      setInvoiceItems([]);
      setItemQuantities(new Map());
    }
  };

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
        message: `Cannot return more than ${invoiceItem.availableQuantity} ${invoiceItem.unit}`,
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

  const buildItemPayloads = (): PurchaseReturnItemDTO[] =>
    items
      .filter((line) => line.itemName.trim().length > 0)
      .map((line) => ({
        itemName: line.itemName.trim(),
        quantity: toNumber(line.quantity),
        unit: line.unit,
        rate: toNumber(line.rate),
        amount: toNumber(line.total),
        taxIncluded: line.taxIncluded,
        description: ''
      }));

  const handleSavePurchaseReturn = async (resetAfter: boolean = false) => {
    if (isSaving) return;
    if (!userId) {
      showAlert({
        type: 'error',
        title: 'Not authorized',
        message: 'User information missing',
      });
      return;
    }
    if (!partyName.trim()) {
      showAlert({
        type: 'error',
        title: 'Missing details',
        message: 'Supplier Name is required',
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

      const payload: PurchaseReturnRequestDTO = {
        userId,
        purchaseInvoiceId: purchaseInvoiceId,
        customerName: partyName.trim(), // API expects 'customerName' but logically it's supplier
        phoneNumber: phoneNumber.trim() || undefined,
        invoiceDate: toApiDate(billDate),
        invoiceNo: billNo.trim() || undefined,
        amount: amountValue,
        reason: undefined,
        refundStatus: refundMode === 'REFUND' ? 'REFUNDED' : 'PENDING',
        refundAmount: refundMode === 'REFUND' ? amountValue : 0,
        refPrefix: prefixValue,
        refNo: documentNo,
        date: toApiDate(date) || new Date().toISOString().slice(0, 10),
        items: payloadItems,
      };

      await createPurchaseReturn(payload);
      showAlert({
        type: 'success',
        title: 'Success',
        message: 'Debit Note created successfully!',
        primaryLabel: 'OK',
        onPrimaryPress: () => {
          if (resetAfter) {
            setPartyName('');
            setPhoneNumber('');
            setBillDate('');
            setBillNo('');
            setTotalAmount('');
            setItems([]);
            setDate(() => formatDisplayDate());
            setDocumentNo('1');
            setPurchaseInvoiceId(undefined);
          } else {
            router.back();
          }
        },
      });
    } catch (error: any) {
      console.error('Error creating purchase return:', error);
      showAlert({
        type: 'error',
        title: 'Error',
        message: error.response?.data?.message || 'Failed to create debit note',
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Purchase Return / Debit Note</Text>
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
                  setTempDocumentNo(documentNo);
                  setShowDocumentNoModal(true);
                }}
              >
                <Text style={styles.receiptText}>{getPrefixValue() ? `${getPrefixValue()}-` : ''}{documentNo}</Text>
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

        {selectedSupplier ? (
          <View style={styles.selectedPartyCard}>
            <View style={styles.partyAvatar}>
              <Text style={styles.partyAvatarText}>{selectedSupplier.charAt(0).toUpperCase()}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.partyName}>{selectedSupplier}</Text>
              {phoneNumber ? <Text style={styles.partySub}>{phoneNumber}</Text> : null}
            </View>
            <TouchableOpacity onPress={() => {
              setSelectedSupplier('');
              setPartyName('');
              setPhoneNumber('');
              setItems([]);
              setBillNo('');
              setPurchaseInvoiceId(undefined);
            }} style={styles.changePartyBtn}>
              <Text style={styles.changePartyText}>CHANGE</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.inputCard}>
            <Text style={styles.label}>Supplier Name *</Text>
            <TextInput
              style={styles.input}
              value={partyName}
              placeholder="Search Supplier..."
              onChangeText={(text) => setPartyName(text)}
              onFocus={() => {
                if (partyName.trim()) setShowSupplierSuggestions(true);
              }}
            />
            {/* Suggestions List */}
            {showSupplierSuggestions && supplierSuggestions.length > 0 && (
              <View style={styles.suggestionsDropdown}>
                <ScrollView keyboardShouldPersistTaps="always" style={{ maxHeight: 200 }}>
                  {supplierSuggestions
                    .filter(c => c.name.toLowerCase().includes(partyName.toLowerCase()))
                    .map((item, idx) => (
                      <TouchableOpacity
                        key={idx}
                        style={styles.suggestionRow}
                        onPress={() => handleSupplierSelect(item)}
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

        {/* Invoice Selection Section */}
        {selectedSupplier && (
          <>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>original Bill Details</Text>
            </View>
            <View style={styles.card}>
              {purchaseInvoiceId ? (
                <View style={styles.invoiceSelectedRow}>
                  <View>
                    <Text style={styles.label}>Selected Bill</Text>
                    <Text style={styles.invoiceMainText}>Bill: {billNo}</Text>
                    <Text style={styles.invoiceDateText}>{billDate}</Text>
                  </View>
                  <TouchableOpacity onPress={() => {
                    setPurchaseInvoiceId(undefined);
                    setBillNo('');
                    setBillDate('');
                    setInvoiceItems([]);
                  }}>
                    <Ionicons name="close-circle" size={24} color="#999" />
                  </TouchableOpacity>
                </View>
              ) : (
                <View>
                  <Text style={styles.label}>Select Bill to Return from</Text>
                  <TouchableOpacity
                    style={styles.selectInvoiceBtn}
                    onPress={() => {
                      if (supplierInvoices.length > 0) {
                        setShowInvoiceSuggestions(true);
                      } else {
                        showAlert({
                          type: 'info',
                          title: 'No Bills',
                          message: 'No recent bills found for this party.',
                        });
                      }
                    }}
                  >
                    <Text style={styles.selectInvoiceText}>
                      {loadingInvoices ? 'Loading Bills...' : 'Select Bill'}
                    </Text>
                    <Ionicons name="chevron-down" size={16} color="#c6040a" />
                  </TouchableOpacity>

                  <TouchableOpacity onPress={() => setShowInvoiceSuggestions(!showInvoiceSuggestions)}>
                    <Text style={styles.manualEntryLink}>or enter details manually</Text>
                  </TouchableOpacity>
                </View>
              )}

              {/* Invoice Suggestions Dropdown */}
              {showInvoiceSuggestions && supplierInvoices.length > 0 && !purchaseInvoiceId && (
                <View style={styles.invoiceDropdown}>
                  {supplierInvoices.map(inv => (
                    <TouchableOpacity
                      key={inv.id}
                      style={styles.invoiceRow}
                      onPress={() => handleInvoiceSelect(inv)}
                    >
                      <View>
                        <Text style={styles.invoiceRowNo}>{inv.billNo}</Text>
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
              {purchaseInvoiceId && (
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
                  <TouchableOpacity onPress={() => {
                    const newItems = items.filter((_, i) => i !== index);
                    setItems(newItems);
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
          purchaseInvoiceId && (
            <TouchableOpacity
              style={styles.emptyStateBtn}
              onPress={() => setShowInvoiceItemsSheet(true)}
            >
              <Ionicons name="add-circle" size={32} color="#c6040a" />
              <Text style={styles.emptyStateText}>Add Items from Bill</Text>
            </TouchableOpacity>
          )
        )}

        {/* Refund Action Section */}
        <View style={styles.card}>
          <Text style={styles.label}>Refund Action</Text>
          <View style={styles.segmentContainer}>
            <TouchableOpacity
              style={[styles.segment, refundMode === 'DEBIT' && styles.segmentActive]}
              onPress={() => setRefundMode('DEBIT')}
            >
              <Text style={[styles.segmentText, refundMode === 'DEBIT' && styles.segmentTextActive]}>Debit Note</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.segment, refundMode === 'REFUND' && styles.segmentActive]}
              onPress={() => setRefundMode('REFUND')}
            >
              <Text style={[styles.segmentText, refundMode === 'REFUND' && styles.segmentTextActive]}>Cash Refund</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.helperText}>
            {refundMode === 'DEBIT'
              ? "Amount will be debited from supplier's balance."
              : "Record immediate cash refund received from supplier."}
          </Text>

          <View style={styles.totalRow}>
            <Text style={styles.grandTotalLabel}>Total Refund Amount</Text>
            <Text style={styles.grandTotalValue}>₹ {totalAmount || '0.00'}</Text>
          </View>
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Footer */}
      <SafeAreaView style={styles.footer} edges={["bottom"]}>
        <TouchableOpacity
          style={[styles.saveNewButton, isSaving && styles.buttonDisabled]}
          onPress={() => handleSavePurchaseReturn(true)}
          disabled={isSaving}
        >
          {isSaving ? <ActivityIndicator size="small" color="#333" /> : <Text style={styles.saveNewText}>Save & New</Text>}
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.saveButton, isSaving && styles.buttonDisabled]}
          onPress={() => handleSavePurchaseReturn(false)}
          disabled={isSaving}
        >
          {isSaving ? <ActivityIndicator size="small" color="#fff" /> : <Text style={styles.saveText}>Save</Text>}
        </TouchableOpacity>
        <TouchableOpacity style={styles.shareFloatingButton} onPress={() => setShowMoreOptions(true)}>
          <Ionicons name="share" size={20} color="#fff" />
        </TouchableOpacity>
      </SafeAreaView>

      {/* Document No Modal */}
      {showDocumentNoModal && (
        <View style={styles.modalOverlay}>
          <View style={styles.bottomSheet}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Change Return No.</Text>
              <TouchableOpacity onPress={() => setShowDocumentNoModal(false)}>
                <Ionicons name="close" size={22} color="#333" />
              </TouchableOpacity>
            </View>

            <Text style={styles.sheetSubTitle}>Prefix</Text>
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
                value={tempDocumentNo}
                onChangeText={setTempDocumentNo}
                keyboardType="number-pad"
              />
            </View>

            <TouchableOpacity
              style={styles.sheetSaveButton}
              onPress={() => {
                setDocumentNo(tempDocumentNo);
                setShowDocumentNoModal(false);
              }}
            >
              <Text style={styles.sheetSaveText}>Save</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Item Selection Sheet */}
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
            <Text style={styles.sheetSubTitle}>Items from Bill: {billNo}</Text>
            <ScrollView style={{ maxHeight: 400 }}>
              {invoiceItems.length === 0 ? (
                <Text style={styles.noItemsText}>No items found in this bill</Text>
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

      {/* Add Prefix Modal */}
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
                placeholder="e.g., RET"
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

  // Modal styles 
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

export default PurchaseReturn;
