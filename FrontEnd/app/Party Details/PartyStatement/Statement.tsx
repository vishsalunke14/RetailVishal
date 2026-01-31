import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState, useMemo } from 'react';
import { StyleSheet, Text, TouchableOpacity, View, ScrollView, Platform, Modal, TextInput, ActivityIndicator, Linking } from 'react-native';
import * as IntentLauncher from 'expo-intent-launcher';
import * as FileSystem from 'expo-file-system/legacy';
import { SafeAreaView } from 'react-native-safe-area-context';
import Constants from 'expo-constants';
import { getSuppliers, getSupplierById } from '@/services/customerSupplierService';
import { getPartyStatement } from '@/services/partyService';
import { listInvoices } from '@/services/invoice';
import DateTimePicker from '@react-native-community/datetimepicker';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import Days, { PeriodOption } from './Days';
import { Header } from '../components/Header';
import { LoadingState } from '../components/LoadingState';
import { EmptyState } from '../components/EmptyState';
import { DropdownModal } from '../components/DropdownModal';
import { useLoading } from '../hooks/useLoading';
import { useModal } from '../hooks/useModal';
import { useDateRange } from '../hooks/useDateRange';
import { formatCurrency, formatDate, formatDisplayDate, normalizePhone } from '../utils/formatters';
import { useAppAlert } from '@/components/App_Components/AppAlertProvider';

interface Transaction {
  id: number;
  type?: string;
  name?: string;
  description?: string;
  date: string;
  amount: number;
  balance: number;
  receivedAmount?: number;
  invoiceNumber?: string;
}

export default function Partystatement() {
  const params = useLocalSearchParams<{ supplierId?: string; supplierName?: string }>();
  const { visible: periodSheetVisible, open: openPeriodSheet, close: closePeriodSheet } = useModal();
  const [selectedPeriod, setSelectedPeriod] = useState<PeriodOption>('This Month');
  const [whichDate, setWhichDate] = useState<'start' | 'end' | null>(null);
  const { startDate, endDate, setStartDate, setEndDate, formattedStart, formattedEnd } = useDateRange(
    new Date(2025, 10, 1),
    new Date(2025, 10, 30)
  );
  const [tempDate, setTempDate] = useState<Date>(new Date());
  const [suppliers, setSuppliers] = useState<Array<{ id: number; name: string; phone?: string }>>([]);
  const { visible: supplierDropOpen, open: openSupplierDrop, close: closeSupplierDrop } = useModal();
  const [selectedSupplier, setSelectedSupplier] = useState<{ id: number; name: string } | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [totalAmount, setTotalAmount] = useState(0);
  const [closingBalance, setClosingBalance] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const { loading, withLoading } = useLoading(false);
  const [supplierDetails, setSupplierDetails] = useState<any>(null);
  const { loading: isGeneratingPdf, withLoading: withPdfLoading } = useLoading(false);
  const { showAlert } = useAppAlert();

  const handleShareWhatsApp = async () => {
    if (!selectedSupplier) {
      showAlert({
        type: 'error',
        title: 'Select Party',
        message: 'Please select a party first.',
      });
      return;
    }
    const raw = (supplierDetails?.phone || '').toString();
    const digits = normalizePhone(raw);
    if (!digits) {
      showAlert({
        type: 'error',
        title: 'No Phone Number',
        message: 'This party does not have a valid phone number.',
      });
      return;
    }
    try {
      const msg = `Party Statement for ${supplierDetails?.name || selectedSupplier.name} (From ${formattedStart} TO ${formattedEnd})`;
      const urls = [
        // Preferred native scheme
        `whatsapp://send?phone=${digits}&text=${encodeURIComponent(msg)}`,
        // Fallback to web deep link
        `https://wa.me/${digits}?text=${encodeURIComponent(msg)}`,
      ];
      for (const url of urls) {
        const supported = await Linking.canOpenURL(url);
        if (supported) {
          await Linking.openURL(url);
          return;
        }
      }
      showAlert({
        type: 'error',
        title: 'WhatsApp Not Available',
        message: 'Unable to open a WhatsApp chat. Ensure WhatsApp is installed and the number includes the country code without + or leading zeros (e.g., 491701234567).',
      });
    } catch (e) {
      showAlert({
        type: 'error',
        title: 'Error',
        message: 'Failed to open WhatsApp.',
      });
    }
  };


  // Initialize from route params
  useEffect(() => {
    if (params.supplierId && params.supplierName) {
      setSelectedSupplier({
        id: Number(params.supplierId),
        name: decodeURIComponent(params.supplierName),
      });
    }
  }, [params.supplierId, params.supplierName]);

  useEffect(() => {
    const load = async () => {
      try {
        const list = await getSuppliers();
        // Expecting array of Supplier; map minimal fields for dropdown
        setSuppliers(Array.isArray(list) ? list.map((s: any) => ({ id: s.id, name: s.name, phone: s.phone })) : []);
        } catch (e) {
        // Failed to fetch suppliers
      }
    };
    load();
  }, []);

  // Load statement when party is selected
  useEffect(() => {
    const loadStatement = async () => {
      if (!selectedSupplier?.id) {
        setTransactions([]);
        setTotalAmount(0);
        setClosingBalance(0);
        return;
      }

      await withLoading(async () => {
        try {
        const userId = (Constants.expoConfig?.extra as any)?.userId ?? 1;
        
        // Try to get statement from API first
        let statementData: any = null;
        try {
          const start = startDate ? startDate.toISOString().split('T')[0] : undefined;
          const end = endDate ? endDate.toISOString().split('T')[0] : undefined;
          statementData = await getPartyStatement(selectedSupplier.id.toString(), start, end);
        } catch (apiError) {
          // Party statement API not available, fetching from invoices
        }
        
        // If API doesn't work, build from invoices
        if (!statementData || !statementData.transactions) {
          // Fetch supplier details to get opening balance
          let supplierDetails: any = null;
          try {
            supplierDetails = await getSupplierById(selectedSupplier.id);
            setSupplierDetails(supplierDetails);
          } catch (e) {
            // Failed to fetch supplier details
          }
          
          const invoicesData = await listInvoices({ 
            customerId: selectedSupplier.id,
            size: 1000 
          });
          
          const invoices = Array.isArray(invoicesData?.content) 
            ? invoicesData.content 
            : Array.isArray(invoicesData) 
            ? invoicesData 
            : [];
          
          // Get opening balance from supplier details
          const openingBalance = supplierDetails 
            ? Number(supplierDetails.openingBalance || 0) 
            : 0;
          
          // Build transactions from invoices
          let runningBalance = openingBalance;
          const txs: Transaction[] = [];
          
          // Add opening balance transaction if available
          if (openingBalance !== 0) {
            txs.push({
              id: -1,
              type: 'Opening Balance',
              name: 'Payable Beginning Balance',
              description: 'Opening Balance',
              date: startDate ? startDate.toISOString() : new Date().toISOString(),
              amount: 0,
              balance: openingBalance,
            });
          }
          
          // Add invoice transactions
          invoices
            .filter((inv: any) => {
              // Filter by date range if dates are set
              if (startDate && endDate) {
                const invDate = new Date(inv.invoiceDate || inv.date);
                return invDate >= startDate && invDate <= endDate;
              }
              return true;
            })
            .forEach((inv: any, index: number) => {
              const grandTotal = Number(inv.grandTotal || inv.totalAmount || 0);
              const remainingAmount = Number(inv.remainingAmount || 0);
              
              // Calculate balance (cumulative remaining amount)
              runningBalance += remainingAmount;
              
              txs.push({
                id: inv.id || index,
                type: inv.status === 'CREDIT' ? 'Credit Sale' : 'Cash Sale',
                name: inv.customerName || selectedSupplier.name || 'Sale',
                description: `Invoice #${inv.invoiceNumber || inv.id}`,
                date: inv.invoiceDate || inv.date || new Date().toISOString(),
                amount: grandTotal,
                balance: runningBalance,
                receivedAmount: Number(inv.paidAmount || 0),
                invoiceNumber: inv.invoiceNumber,
              });
            });
          
          // Calculate totals
          const total = txs.reduce((sum, tx) => sum + Math.abs(tx.amount || 0), 0);
          const closing = txs.length > 0 ? txs[txs.length - 1].balance : 0;
          const effectiveTotal = total > 0 ? total : Math.abs(closing);
          
          setTransactions(txs);
          setTotalAmount(effectiveTotal);
          setClosingBalance(closing);
        } else {
          // Use API response if available
          if (!supplierDetails) {
            try {
              const details = await getSupplierById(selectedSupplier.id);
              setSupplierDetails(details);
            } catch {}
          }

          const rawTxs = statementData.transactions || statementData.items || statementData.entries || [];
          
          const txs: Transaction[] = rawTxs.map((tx: any) => ({
            id: tx.id || Math.random(),
            type: tx.type || tx.transactionType,
            name: tx.name || tx.partyName || tx.customerName || tx.supplierName || selectedSupplier.name,
            description: tx.description || tx.narration || tx.remarks || tx.type || tx.transactionType,
            date: tx.date || tx.transactionDate || tx.createdAt,
            amount: Number(tx.amount) || 0,
            balance: Number(tx.balance) || Number(tx.closingBalance) || 0,
            receivedAmount: Number(tx.receivedAmount || tx.paidAmount || 0),
            invoiceNumber: tx.invoiceNumber,
          }));
          
          const total = txs.reduce((sum, tx) => sum + Math.abs(tx.amount || 0), 0);
          const closing = txs.length > 0 
            ? txs[txs.length - 1].balance 
            : (statementData.openingBalance || statementData.closingBalance || 0);
          const effectiveTotal = total > 0 ? total : Math.abs(closing);
          
          setTransactions(txs);
          setTotalAmount(effectiveTotal);
          setClosingBalance(closing);
        }
        } catch (e) {
          console.error('Failed to load statement', e);
          setTransactions([]);
          setTotalAmount(0);
          setClosingBalance(0);
        }
      });
    };

    loadStatement();
  }, [selectedSupplier?.id, startDate, endDate, suppliers]);

  const rowsToRender = useMemo(() => {
    const baseRows = transactions.length
      ? transactions
      : [{
          id: -999,
          type: 'Opening Balance',
          name: 'Payable Beginning Balance',
          description: 'Opening Balance',
          date: startDate ? startDate.toISOString() : new Date().toISOString(),
          amount: closingBalance,
          balance: closingBalance,
          invoiceNumber: '-',
        }];

    if (!searchQuery.trim()) return baseRows;
    
    const term = searchQuery.toLowerCase();
    return baseRows.filter((tx) => (
      (tx.name || '').toLowerCase().includes(term) ||
      (tx.description || '').toLowerCase().includes(term) ||
      (tx.type || '').toLowerCase().includes(term) ||
      (tx.invoiceNumber || '').toLowerCase().includes(term)
    ));
  }, [transactions, searchQuery, startDate, closingBalance]);
  const receivableSummary = closingBalance >= 0 ? closingBalance : 0;
  const latestTxForSummary = [...rowsToRender]
    .slice()
    .reverse()
    .find((tx) => (tx.type || '').toLowerCase() !== 'opening balance') || (rowsToRender.length ? rowsToRender[rowsToRender.length - 1] : null);

  const buildPdfHtml = () => {
    if (!selectedSupplier) return '';
    const supplierName = supplierDetails?.name || selectedSupplier.name || '-';
    const supplierPhone = supplierDetails?.phone || '-';
    const supplierEmail = supplierDetails?.email || '-';
    const periodText = `From ${formattedStart} TO ${formattedEnd}`;
    const rows = rowsToRender.map((tx) => {
      const receivable = tx.balance >= 0 ? tx.balance : 0;
      const payable = tx.balance < 0 ? Math.abs(tx.balance) : 0;
      return `
        <tr>
          <td>${formatDisplayDate(tx.date)}</td>
          <td>${tx.type || tx.name || 'Transaction'}</td>
          <td>${tx.invoiceNumber || '-'}</td>
          <td style="text-align:right;">${formatCurrency(tx.amount || 0)}</td>
          <td style="text-align:right;">${formatCurrency(tx.receivedAmount || 0)}</td>
          <td style="text-align:right;">${receivable ? formatCurrency(receivable) : '-'}</td>
          <td style="text-align:right;">${payable ? formatCurrency(payable) : '-'}</td>
        </tr>
      `;
    }).join('');

    return `
      <html>
      <head>
        <style>
          body { 
            font-family: Arial, sans-serif; 
            margin: 0; 
            padding: 20px; 
            background-color: #f5f5f5;
          }
          .statement-container {
            background-color: white;
            border-radius: 8px;
            box-shadow: 0 2px 4px rgba(0,0,0,0.1);
            padding: 20px;
            max-width: 100%;
          }
          .party-info {
            background-color: #f8f9fa;
            border-radius: 6px;
            padding: 15px;
            margin-bottom: 20px;
          }
          .party-info h3 {
            margin: 0 0 10px 0;
            color: #2c3e50;
            font-size: 18px;
          }
          .party-info p {
            margin: 5px 0;
            color: #666;
            font-size: 14px;
          }
          .period-info {
            background-color: #e3f2fd;
            border-radius: 6px;
            padding: 15px;
            margin-bottom: 20px;
            text-align: center;
          }
          .period-info p {
            margin: 0;
            color: #1976d2;
            font-weight: 600;
            font-size: 16px;
          }
          table { 
            width: 100%; 
            border-collapse: collapse; 
            margin-top: 20px; 
            background-color: white;
            border-radius: 6px;
            overflow: hidden;
          }
          th, td { 
            border: 1px solid #e0e0e0; 
            padding: 12px 8px; 
            text-align: left; 
            font-size: 12px;
          }
          th { 
            background-color: #f8f9fa; 
            font-weight: 600;
            color: #333;
          }
          td {
            color: #666;
          }
          .amount-cell {
            text-align: right !important;
            font-family: monospace;
          }
          .statement-footer {
            margin-top: 30px;
            padding-top: 20px;
            border-top: 1px solid #e0e0e0;
            text-align: center;
            color: #666;
            font-size: 12px;
          }
          @media print {
            body { background-color: white; }
            .statement-container { box-shadow: none; }
          }
        </style>
      </head>
      <body>
        <div class="statement-container">
          <div class="party-info">
            <h3>${supplierName}</h3>
            <p>Phone: ${supplierPhone}</p>
            ${supplierEmail ? `<p>Email: ${supplierEmail}</p>` : ''}
          </div>
          
          <div class="period-info">
            <p>${periodText}</p>
          </div>
          
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Type</th>
                <th>Invoice No.</th>
                <th class="amount-cell">Amount</th>
                <th class="amount-cell">Received</th>
                <th class="amount-cell">Receivable</th>
                <th class="amount-cell">Payable</th>
              </tr>
            </thead>
            <tbody>
              ${rows}
            </tbody>
          </table>
          
          <div class="statement-footer">
            <p>Total Receivable Balance: ${formatCurrency(receivableSummary)}</p>
          </div>
        </div>
      </body>
    </html>`;
  };

  const handleSharePdf = async () => {
    if (!selectedSupplier) {
      showAlert({
        type: 'error',
        title: 'Select Party',
        message: 'Please select a party to generate the statement.',
      });
      return;
    }

    // Check if party has a phone number
    const raw = (supplierDetails?.phone || '').toString();
    const digits = normalizePhone(raw);
    if (!digits) {
      showAlert({
        type: 'error',
        title: 'No Phone Number',
        message: 'This party does not have a valid phone number. Please add a phone number to send the PDF via WhatsApp.',
      });
      return;
    }

    await withPdfLoading(async () => {
      try {
      const html = buildPdfHtml();
      const file = await Print.printToFileAsync({ html });
      
      // Verify file was created
      if (!file || !file.uri) {
        showAlert({
          type: 'error',
          title: 'Error',
          message: 'Failed to generate PDF file. Please try again.',
        });
        return;
      }

      const msg = `Party Statement for ${supplierDetails?.name || selectedSupplier.name} (From ${formattedStart} TO ${formattedEnd})`;

      if (Platform.OS === 'android') {
        // Verify file exists
        try {
          const fileInfo = await FileSystem.getInfoAsync(file.uri);
          if (!fileInfo.exists) {
            showAlert({
              type: 'error',
              title: 'Error',
              message: 'PDF file not found. Please try generating again.',
            });
            return;
          }
        } catch (infoError) {
          // Failed to verify file
        }

        // Get content URI for the PDF file - required for Android file sharing
        let contentUri: string;
        try {
          contentUri = await FileSystem.getContentUriAsync(file.uri);
        } catch (uriError: any) {
          // Try using expo-sharing as fallback
          if (await Sharing.isAvailableAsync()) {
            await Sharing.shareAsync(file.uri, {
              dialogTitle: 'Share Party Statement PDF',
              mimeType: 'application/pdf',
            });
            return;
          } else {
            showAlert({
              type: 'error',
              title: 'Error',
              message: 'Failed to prepare PDF for sharing. Please try again.',
            });
            return;
          }
        }

        // Try IntentLauncher with WhatsApp directly
        let shared = false;
        let errorDetails: string[] = [];
        
        // Method 1: Try WhatsApp standard with content URI
        try {
          await IntentLauncher.startActivityAsync('android.intent.action.SEND', {
            type: 'application/pdf',
            packageName: 'com.whatsapp',
            flags: 1, // FLAG_GRANT_READ_URI_PERMISSION
            extra: {
              'android.intent.extra.STREAM': contentUri,
              'android.intent.extra.TEXT': msg,
            },
          });
          shared = true;
        } catch (err1: any) {
          const errorMsg = err1?.message || String(err1);
          errorDetails.push(`WhatsApp: ${errorMsg}`);
          
          // Method 2: Try WhatsApp Business
          try {
            await IntentLauncher.startActivityAsync('android.intent.action.SEND', {
              type: 'application/pdf',
              packageName: 'com.whatsapp.w4b',
              flags: 1,
              extra: {
                'android.intent.extra.STREAM': contentUri,
                'android.intent.extra.TEXT': msg,
              },
            });
            shared = true;
          } catch (err2: any) {
            const errorMsg2 = err2?.message || String(err2);
            errorDetails.push(`WhatsApp Business: ${errorMsg2}`);
            
            // Method 3: Use expo-sharing (will show share sheet with WhatsApp option)
            if (await Sharing.isAvailableAsync()) {
              try {
                await Sharing.shareAsync(file.uri, {
                  dialogTitle: 'Share Party Statement PDF - Select WhatsApp',
                  mimeType: 'application/pdf',
                });
                shared = true;
              } catch (err3: any) {
                const errorMsg3 = err3?.message || String(err3);
                errorDetails.push(`Expo Sharing: ${errorMsg3}`);
                console.error('Expo sharing failed:', errorMsg3);
              }
            }
          }
        }

        if (!shared) {
          showAlert({
            type: 'error',
            title: 'Sharing Failed',
            message: 'Unable to share PDF directly to WhatsApp. Please use the share option and select WhatsApp manually. Errors: ' + errorDetails.join('; '),
          });
        }
      } else {
        // iOS: Use share sheet
        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(file.uri, { 
            dialogTitle: 'Share Party Statement PDF',
            UTI: 'com.adobe.pdf',
            mimeType: 'application/pdf',
          });
        } else {
          showAlert({
            type: 'error',
            title: 'Sharing Unavailable',
            message: 'Unable to share the PDF on this device.',
          });
        }
      }
      } catch (error: any) {
        showAlert({
          type: 'error',
          title: 'Sharing Failed',
          message: error?.message || 'Failed to share PDF. Please try again later.',
        });
      }
    });
  };

  return (
    <SafeAreaView style={styles.screen} edges={["top", "left", "right"]}>
      <Header
        title="Party Statement"
        rightComponent={
          <View style={styles.headerRight}>
            <TouchableOpacity
              style={styles.pillIcon}
              onPress={handleSharePdf}
              disabled={isGeneratingPdf || !selectedSupplier}
            >
              {isGeneratingPdf ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <Text style={styles.pillIconText}>Pdf</Text>
              )}
            </TouchableOpacity>
            <View style={[styles.pillIcon, { backgroundColor: '#2E7D32' }]}>
              <Text style={styles.pillIconText}>xls</Text>
            </View>
          </View>
        }
      />
      <View style={{ height: 1, backgroundColor: '#e3f2fd' }} />

      {/* Filters row */}
      <View style={styles.filtersCard}>
        {/* Top row: Dropdown and Date Range */}
        <View style={styles.rowBetween}>
          <TouchableOpacity style={styles.dropdown} onPress={openPeriodSheet}>
            <Text style={styles.dropdownText}>{selectedPeriod}</Text>
            <Ionicons name="chevron-down" size={16} color="#000" />
          </TouchableOpacity>

          <View style={styles.dateRangeWrap}>
            <Ionicons name="calendar-clear-outline" size={16} color="#1F6FEB" />
            <TouchableOpacity onPress={() => {
              setTempDate(startDate);
              setWhichDate('start');
            }}>
              <Text style={styles.dateText}>{formattedStart}</Text>
            </TouchableOpacity>
            <Text style={[styles.dateText, { marginHorizontal: 6 }]}>TO</Text>
            <TouchableOpacity onPress={() => {
              setTempDate(endDate);
              setWhichDate('end');
            }}>
              <Text style={styles.dateText}>{formattedEnd}</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Filters Applied row with Filters button on the right */}
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 }}>
          <Text style={styles.filtersAppliedLabel}>Filters Applied:</Text>
          <TouchableOpacity style={styles.filterBtn}>
            <Ionicons name="filter" size={14} color="#1F6FEB" />
            <Text style={styles.filterBtnText}>Filters</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.tagRow}>
          <View style={styles.tagPill}>
            <Text style={styles.tagPillText}>Theme-Vyapar View</Text>
          </View>
        </View>
      </View>

      {/* Select Party */}
      <View style={styles.selectPartyCard}>
        <TouchableOpacity
          style={styles.selectPartyBtn}
          onPress={supplierDropOpen ? closeSupplierDrop : openSupplierDrop}
          activeOpacity={0.8}
        >
          <Text style={styles.selectPartyText}>
            {selectedSupplier ? selectedSupplier.name : 'Select Party'}
          </Text>
          <Ionicons name={supplierDropOpen ? 'chevron-up' : 'chevron-down'} size={16} color="#000" />
        </TouchableOpacity>
        {supplierDropOpen && (
          <View style={styles.dropdownPanel}>
            <ScrollView style={{ maxHeight: 260 }} nestedScrollEnabled>
              {suppliers.length === 0 ? (
                <View style={styles.dropdownItem}><Text style={styles.dropdownItemTextDim}>No suppliers</Text></View>
              ) : (
                suppliers.map((s) => (
                  <TouchableOpacity
                    key={s.id}
                    style={styles.dropdownItem}
                    onPress={() => {
                      setSelectedSupplier({ id: s.id, name: s.name });
                      closeSupplierDrop();
                    }}
                  >
                    <Text style={styles.dropdownItemText}>{s.name}</Text>
                    {selectedSupplier?.id === s.id ? (
                      <Ionicons name="checkmark" size={16} color="#2576e0" />
                    ) : (
                      <View style={{ width: 16 }} />
                    )}
                  </TouchableOpacity>
                ))
              )}
            </ScrollView>
          </View>
        )}
      </View>

      {/* Statement Content - Show when party is selected */}
      {selectedSupplier ? (
        <ScrollView style={styles.statementContent} showsVerticalScrollIndicator={false}>
          {/* Search Bar */}
          <View style={styles.searchContainer}>
            <Ionicons name="search" size={20} color="#666" style={styles.searchIcon} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search transactions..."
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholderTextColor="#999"
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <Ionicons name="close-circle" size={20} color="#666" />
              </TouchableOpacity>
            )}
          </View>

          <View style={{ marginHorizontal: 12 }}>
            <View style={styles.summaryRow}>
              <View style={styles.summaryBlock}>
                <Text style={styles.summaryLabel}>Total Amount</Text>
                <Text style={styles.summaryValue}>{formatCurrency(totalAmount)}</Text>
              </View>
              <View style={styles.summaryBlock}>
                <Text style={styles.summaryLabel}>Closing Balance</Text>
                <Text style={[styles.summaryValue, { color: '#c92323' }]}>{formatCurrency(closingBalance)}</Text>
              </View>
            </View>
            <View style={[styles.summaryRow, { marginTop: 12 }]}>
              <View style={styles.summaryBlock}>
                <View style={{ flexDirection: 'row' }}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.summaryLabel}>Txn Type</Text>
                    <Text style={styles.summaryValue} numberOfLines={1}>
                      {latestTxForSummary ? (latestTxForSummary.type || 'Transaction') : '-'}
                    </Text>
                  </View>
                  <View style={{ flex: 1, alignItems: 'center' }}>
                    <Text style={styles.summaryLabel}>Amount</Text>
                    <Text style={styles.summaryValue}>
                      {latestTxForSummary ? formatCurrency(latestTxForSummary.amount || 0) : formatCurrency(0)}
                    </Text>
                  </View>
                  <View style={{ flex: 1, alignItems: 'flex-end' }}>
                    <Text style={styles.summaryLabel}>Balance</Text>
                    <Text style={styles.summaryValue}>
                      {latestTxForSummary ? formatCurrency(latestTxForSummary.balance || 0) : formatCurrency(0)}
                    </Text>
                  </View>
                </View>
              </View>
            </View>
          </View>
        </ScrollView>
      ) : (
        <EmptyState
          icon="folder-open-outline"
          title="Select a Party"
          message="To see the statement in full detail, please select a party"
        />
      )}

      {/* Bottom spacer */}
      <View style={{ height: 16 }} />

      {/* Period Selection Sheet */}
      <Days
        visible={periodSheetVisible}
        selected={selectedPeriod}
        onClose={closePeriodSheet}
        onSelect={(opt) => {
          setSelectedPeriod(opt);
          closePeriodSheet();
        }}
      />

      {/* Date Picker - iOS with Modal, Android native */}
      {Platform.OS === 'ios' && whichDate !== null && (
        <Modal
          visible={true}
          transparent={true}
          animationType="slide"
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <TouchableOpacity onPress={() => setWhichDate(null)}>
                  <Text style={styles.modalCancel}>Cancel</Text>
                </TouchableOpacity>
                <Text style={styles.modalTitle}>
                  Select {whichDate === 'start' ? 'Start' : 'End'} Date
                </Text>
                <TouchableOpacity onPress={() => {
                  if (whichDate === 'start') setStartDate(tempDate);
                  else if (whichDate === 'end') setEndDate(tempDate);
                  setWhichDate(null);
                }}>
                  <Text style={styles.modalConfirm}>Done</Text>
                </TouchableOpacity>
              </View>
              <DateTimePicker
                value={tempDate}
                mode="date"
                display="spinner"
                onChange={(event, selectedDate) => {
                  if (selectedDate) setTempDate(selectedDate);
                }}
              />
            </View>
          </View>
        </Modal>
      )}
      {(Platform.OS === 'android' || Platform.OS === 'web') && whichDate !== null && (
        <DateTimePicker
          value={whichDate === 'start' ? startDate : endDate}
          mode="date"
          display="default"
          onChange={(event, selectedDate) => {
            if (event.type === 'set' && selectedDate) {
              if (whichDate === 'start') setStartDate(selectedDate);
              else if (whichDate === 'end') setEndDate(selectedDate);
            }
            setWhichDate(null);
          }}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#fff',
  },
  headerLeft: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  pillIcon: {
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 12,
    backgroundColor: '#c6040a',
  },
  pillIconText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 12,
  },
  filtersCard: {
    backgroundColor: '#fff',
    marginTop: 12,
    marginHorizontal: 16,
    borderRadius: 8,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dropdown: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: '#F0F0F0',
  },
  dropdownText: {
    fontSize: 12,
    marginRight: 4,
    color: '#000',
  },
  dateRangeWrap: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dateText: {
    fontSize: 12,
    color: '#000',
    opacity: 0.6,
    marginLeft: 4,
  },
  filterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: '#1F6FEB',
    backgroundColor: '#E8F0FF',
  },
  filterBtnText: {
    marginLeft: 6,
    color: '#1F6FEB',
    fontWeight: '600',
    fontSize: 12,
  },
  filtersAppliedLabel: {
    marginTop: 4,
    fontSize: 13,
    fontWeight: '600',
    color: '#000',
  },
  tagRow: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  tagPill: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 16,
    backgroundColor: '#F0F0F0',
  },
  tagPillText: {
    fontSize: 12,
    color: '#000',
    opacity: 0.6,
  },
  selectPartyCard: {
    backgroundColor: '#fff',
    marginTop: 10,
    marginHorizontal: 12,
    borderRadius: 8,
    padding: 10,
  },
  selectPartyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.5)',
    borderRadius: 6,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  selectPartyText: {
    color: '#000',
    opacity: 0.6,
  },
  dropdownPanel: {
    marginTop: 8,
    borderWidth: 1,
    borderColor: '#c8d7ff',
    borderRadius: 8,
    backgroundColor: '#fff',
    overflow: 'hidden',
  },
  dropdownItem: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.06)',
  },
  dropdownItemText: {
    color: '#000',
    fontSize: 14,
  },
  dropdownItemTextDim: {
    color: 'rgba(0,0,0,0.5)',
    fontSize: 14,
    fontStyle: 'italic',
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
  },
  modalCancel: {
    fontSize: 16,
    color: '#666',
  },
  modalConfirm: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F6FEB',
  },
  statementContent: {
    flex: 1,
    marginTop: 10,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    marginHorizontal: 12,
    marginBottom: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 2,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#000',
  },
  statementPaper: {
    backgroundColor: '#fff',
    marginHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#dfe4ea',
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  paperHeader: {
    alignItems: 'center',
    marginBottom: 16,
  },
  paperCompany: {
    fontSize: 16,
    fontWeight: '700',
  },
  paperContact: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  paperTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginTop: 8,
    textDecorationLine: 'underline',
  },
  infoRow: {
    flexDirection: 'row',
    marginTop: 4,
  },
  infoLabel: {
    fontSize: 13,
    fontWeight: '600',
    width: 110,
    color: '#333',
  },
  infoValue: {
    fontSize: 13,
    color: '#000',
  },
  summaryRow: {
    flexDirection: 'row',
    marginTop: 16,
    gap: 12,
  },
  summaryBlock: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 8,
    padding: 12,
    backgroundColor: '#fafafa',
  },
  summaryLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 8,
  },
  summaryValue: {
    fontSize: 16,
    fontWeight: '700',
    color: '#000',
  },
  tableWrapper: {
    marginTop: 16,
    borderWidth: 1,
    borderColor: '#e3e3e3',
    borderRadius: 8,
    overflow: 'hidden',
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#f5f5f5',
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  tableHeaderCell: {
    fontSize: 11,
    fontWeight: '600',
    color: '#555',
  },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
    alignItems: 'center',
  },
  tableCell: {
    fontSize: 12,
    color: '#000',
  },
  totalLine: {
    marginTop: 16,
    fontSize: 13,
    fontWeight: '600',
  },
  loadingContainer: {
    padding: 20,
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 14,
    color: '#666',
  },
  emptyTransactionContainer: {
    padding: 20,
    alignItems: 'center',
  },
  emptyTransactionText: {    
    fontSize: 14,
    color: '#999',
  },
});

