import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { getSupplierById } from '@/services/customerSupplierService';
import { listInvoices, getInvoice, type InvoiceResponseDTO } from '@/services/invoice';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { getUserData } from '@/utils/auth';
import { formatCurrency, formatDisplayDate } from '../utils/formatters';
import { Header } from '../components/Header';
import { LoadingState } from '../components/LoadingState';
import { EmptyState } from '../components/EmptyState';
import { useLoading } from '../hooks/useLoading';
import { useModal } from '../hooks/useModal';
import { useAppAlert } from '@/components/App_Components/AppAlertProvider';

interface TransactionCard {
  id: number;
  type: 'Estimate/Quotation' | 'Sale' | 'Purchase' | 'Payment' | 'Receipt';
  refNo: string;
  date: string;
  total: number;
  balance?: number;
}

export default function PartyDetailsView() {
  const params = useLocalSearchParams<{ supplierId?: string; supplierName?: string }>();
  const supplierId = params.supplierId ? Number(params.supplierId) : null;
  const supplierName = params.supplierName || '';

  const [supplier, setSupplier] = useState<any | null>(null);
  const [invoices, setInvoices] = useState<InvoiceResponseDTO[]>([]);
  const [transactions, setTransactions] = useState<TransactionCard[]>([]);
  const { loading, withLoading } = useLoading(true);
  const { visible: showMoreOptions, open: openMoreOptions, close: closeMoreOptions } = useModal();
  const [isGeneratingPdf, setIsGeneratingPdf] = useState<number | null>(null);
  const [isPrinting, setIsPrinting] = useState<number | null>(null);
  const [businessName, setBusinessName] = useState('');
  const [businessEmail, setBusinessEmail] = useState('');
  const [selectedTransactionId, setSelectedTransactionId] = useState<number | null>(null);
  const { showAlert } = useAppAlert();

  useEffect(() => {
    const loadData = async () => {
      if (!supplierId) return;

      await withLoading(async () => {
        try {
          // Load user data for business info
          const userData = await getUserData();
          if (userData) {
            setBusinessName(userData.businessName || userData.username || 'Retail Billing');
            setBusinessEmail(userData.email || '');
          }
          
          // Load supplier details
          const supplierData = await getSupplierById(supplierId);
          setSupplier(supplierData);

          // Load invoices for this supplier/customer
          const invoicesData = await listInvoices({ 
            customerId: supplierId, 
            size: 1000 
          });
          
          const invoicesList: InvoiceResponseDTO[] = Array.isArray(invoicesData?.content)
            ? invoicesData.content
            : Array.isArray(invoicesData)
            ? invoicesData
            : [];
          
          setInvoices(invoicesList);

          // Convert invoices to transaction cards
          const transactionCards: TransactionCard[] = invoicesList.map((inv) => ({
            id: inv.id,
            type: inv.status === 'CREDIT' ? 'Sale' : 'Sale',
            refNo: inv.invoiceNumber,
            date: formatDisplayDate(inv.invoiceDate),
            total: Number(inv.grandTotal || 0),
            balance: Number(inv.remainingAmount || 0),
          }));

          setTransactions(transactionCards);
        } catch (error: any) {
          console.error('Error loading party details:', error);
          showAlert({
            type: 'error',
            title: 'Error',
            message: 'Failed to load party details',
          });
        }
      });
    };

    loadData();
  }, [supplierId, withLoading]);

  const calculateReceivable = () => {
    if (!supplier) return 0;
    
    const openingBalance = Number(supplier.openingBalance || 0);
    const paymentStatus = (supplier.paymentStatus || '').toLowerCase();
    
    if (paymentStatus === 'receive') {
      // For suppliers with receive status, calculate from invoices
      const totalReceivable = invoices.reduce((sum, inv) => {
        return sum + Number(inv.remainingAmount || 0);
      }, 0);
      return openingBalance + totalReceivable;
    } else {
      // For payables
      return openingBalance;
    }
  };

  const receivable = calculateReceivable();
  const isReceivable = receivable >= 0;

  // Build invoice HTML for printing/sharing
  const buildInvoiceHtml = (invoice: InvoiceResponseDTO): string => {
    const formattedDate = formatDisplayDate(invoice.invoiceDate);

    const rows = (invoice.items || [])
      .map((item) => {
        const quantity = Number(item.quantity || 0);
        const price = Number(item.price || 0);
        const tax = Number(item.tax || 0);
        const itemTotal = quantity * price + tax;
        
        return `
        <tr>
          <td style="padding: 2px 0;">
            <div style="font-weight: 700;">${item.itemName || 'Item'}</div>
            <div style="font-size: 10px; color: #666;">${quantity} × ₹${price.toFixed(2)}${tax > 0 ? ` + Tax ₹${tax.toFixed(2)}` : ''}</div>
          </td>
          <td style="text-align: right; padding: 2px 0; font-weight: 700;">₹${itemTotal.toFixed(2)}</td>
        </tr>`;
      })
      .join('');

    const subtotal = Number(invoice.totalAmount || 0);
    const taxAmount = Number(invoice.taxAmount || 0);
    const grandTotal = Number(invoice.grandTotal || 0);
    const paidAmount = Number(invoice.paidAmount || 0);
    const remainingAmount = Number(invoice.remainingAmount || 0);
    const isCredit = invoice.status === 'CREDIT';

    return `<!DOCTYPE html>
    <html>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <meta charset="UTF-8" />
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          
          @media screen {
            body { 
              font-family: Arial, sans-serif;
              width: 100%;
              max-width: 300px;
              margin: 0 auto;
              padding: 16px;
              font-size: 12px;
              line-height: 1.4;
              color: #000;
              background: #fff;
            }
          }
          
          @media print {
            @page {
              size: 58mm auto;
              margin: 0;
              padding: 0;
            }
            * {
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
              color-adjust: exact !important;
            }
            body { 
              font-family: Arial, sans-serif;
              width: 58mm !important;
              max-width: 58mm !important;
              padding: 8px;
              font-size: 11px;
              line-height: 1.3;
              color: #000;
              background: #fff;
              margin: 0 auto;
              display: block;
            }
            .header { page-break-inside: avoid; page-break-after: avoid; }
            .totals { page-break-inside: avoid; page-break-before: avoid; }
            .footer { page-break-inside: avoid; page-break-before: avoid; }
            table { page-break-inside: avoid; }
          }
          
          body { 
            font-family: Arial, sans-serif;
            width: 100%;
            max-width: 300px;
            margin: 0 auto;
            padding: 16px;
            font-size: 12px;
            line-height: 1.4;
            color: #000;
            background: #fff;
            display: block;
            overflow-x: hidden;
          }
          
          .header { text-align: center; border-bottom: 1px dashed #000; padding-bottom: 8px; margin-bottom: 8px; }
          .business-name { font-size: 16px; font-weight: bold; margin-bottom: 4px; word-wrap: break-word; }
          .business-info { font-size: 10px; color: #333; word-wrap: break-word; }
          .divider { border-top: 1px dashed #000; margin: 8px 0; }
          .section { margin: 6px 0; }
          .section-title { font-weight: bold; font-size: 11px; margin-bottom: 4px; }
          .invoice-info { display: flex; justify-content: space-between; margin: 4px 0; font-size: 11px; flex-wrap: wrap; }
          table { width: 100%; border-collapse: collapse; margin: 8px 0; }
          table td { padding: 4px 0; border-bottom: 1px dashed #ccc; word-wrap: break-word; }
          table td:first-child { width: 60%; }
          table td:last-child { width: 40%; text-align: right; }
          .totals { margin-top: 8px; border-top: 2px solid #000; padding-top: 8px; }
          .total-row { display: flex; justify-content: space-between; margin: 4px 0; font-size: 12px; }
          .total-row.final { font-weight: bold; font-size: 14px; border-top: 1px dashed #000; padding-top: 8px; margin-top: 8px; }
          .footer { text-align: center; margin-top: 12px; font-size: 10px; border-top: 1px dashed #000; padding-top: 8px; }
          .payment-info { margin-top: 8px; padding-top: 8px; border-top: 1px dashed #000; }
          .payment-row { display: flex; justify-content: space-between; margin: 3px 0; font-size: 11px; }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="business-name">${businessName || "Retail Billing"}</div>
          <div class="business-info">${businessEmail || ""}</div>
        </div>

        <div class="divider"></div>

        <div class="section">
          <div class="section-title">TAX INVOICE</div>
          <div class="invoice-info">
            <span>Invoice #: ${invoice.invoiceNumber || "-"}</span>
            <span>Date: ${formattedDate}</span>
          </div>
        </div>

        <div class="divider"></div>

        <div class="section">
          <div class="section-title">Bill To:</div>
          <div style="font-size: 11px;">${invoice.customerName || "Cash Sale"}</div>
          ${invoice.customerPhone ? `<div style="font-size: 10px; color: #666;">Ph: ${invoice.customerPhone}</div>` : ''}
        </div>

        <div class="divider"></div>

        <table>
          <thead>
            <tr>
              <td style="font-weight: 700; border-bottom: 1px solid #000;">Item</td>
              <td style="text-align: right; font-weight: 700; border-bottom: 1px solid #000;">Amount</td>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>

        <div class="totals">
          <div class="total-row">
            <span>Subtotal:</span>
            <span>₹${subtotal.toFixed(2)}</span>
          </div>
          ${taxAmount > 0 ? `
          <div class="total-row">
            <span>Tax:</span>
            <span>₹${taxAmount.toFixed(2)}</span>
          </div>
          ` : ''}
          <div class="total-row final">
            <span>Total:</span>
            <span>₹${grandTotal.toFixed(2)}</span>
          </div>
        </div>

        ${isCredit ? `
        <div class="payment-info">
          <div class="payment-row">
            <span>Paid:</span>
            <span>₹${paidAmount.toFixed(2)}</span>
          </div>
          <div class="payment-row" style="font-weight: 700;">
            <span>Balance:</span>
            <span>₹${Math.abs(remainingAmount).toFixed(2)}</span>
          </div>
        </div>
        ` : `
        <div class="payment-info">
          <div class="payment-row" style="font-weight: 700;">
            <span>Payment Mode:</span>
            <span>CASH</span>
          </div>
        </div>
        `}

        <div class="footer">
          <div style="margin-bottom: 4px;">Thank you for your business!</div>
          <div>${new Date().toLocaleString()}</div>
        </div>
      </body>
    </html>`;
  };

  // Handle print invoice
  const handlePrintInvoice = async (transactionId: number) => {
    try {
      setIsPrinting(transactionId);
      const invoice = invoices.find(inv => inv.id === transactionId);
      if (!invoice) {
        // Fetch full invoice details if not in cache
        const fullInvoice = await getInvoice(transactionId);
        const html = buildInvoiceHtml(fullInvoice);
        await Print.printAsync({ html });
      } else {
        const html = buildInvoiceHtml(invoice);
        await Print.printAsync({ html });
      }
    } catch (error: any) {
      console.error('Error printing invoice:', error);
      showAlert({
        type: 'error',
        title: 'Error',
        message: 'Failed to print invoice. Please try again.',
      });
    } finally {
      setIsPrinting(null);
    }
  };

  // Handle share/export invoice as PDF
  const handleShareInvoice = async (transactionId: number) => {
    try {
      setIsGeneratingPdf(transactionId);
      const invoice = invoices.find(inv => inv.id === transactionId);
      if (!invoice) {
        // Fetch full invoice details if not in cache
        const fullInvoice = await getInvoice(transactionId);
        const html = buildInvoiceHtml(fullInvoice);
        const { uri } = await Print.printToFileAsync({ html });
        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(uri, {
            mimeType: 'application/pdf',
            dialogTitle: 'Share Invoice PDF',
          });
        } else {
          showAlert({
            type: 'success',
            title: 'Success',
            message: `PDF saved at: ${uri}`,
          });
        }
      } else {
        const html = buildInvoiceHtml(invoice);
        const { uri } = await Print.printToFileAsync({ html });
        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(uri, {
            mimeType: 'application/pdf',
            dialogTitle: 'Share Invoice PDF',
          });
        } else {
          showAlert({
            type: 'success',
            title: 'Success',
            message: `PDF saved at: ${uri}`,
          });
        }
      }
    } catch (error: any) {
      console.error('Error generating PDF:', error);
      showAlert({
        type: 'error',
        title: 'Error',
        message: 'Failed to generate PDF. Please try again.',
      });
    } finally {
      setIsGeneratingPdf(null);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <Header title="Party Details" />
        <LoadingState message="Loading party details..." />
      </SafeAreaView>
    );
  }

  if (!supplier) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <Header title="Party Details" />
        <EmptyState icon="alert-circle-outline" title="Party not found" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <Header
        title="Party Details"
        rightComponent={
          <TouchableOpacity onPress={() => router.push(`/Party Details/Details?supplierId=${supplierId}` as any)}>
            <Ionicons name="pencil" size={20} color="#333" />
          </TouchableOpacity>
        }
      />

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Party Information Card */}
        <View style={styles.partyCard}>
          <Text style={styles.partyName}>{supplier.name || supplierName}</Text>
          
          {supplier.phone ? (
            <Text style={styles.partyPhone}>{supplier.phone}</Text>
          ) : (
            <TouchableOpacity onPress={() => router.push(`/Party Details/Details?supplierId=${supplierId}` as any)}>
              <Text style={styles.addPhoneText}>Add Phone</Text>
            </TouchableOpacity>
          )}

          <View style={styles.balanceContainer}>
            <View style={styles.balanceLeft}>
              <Ionicons 
                name={isReceivable ? "checkmark-circle" : "close-circle"} 
                size={20} 
                color={isReceivable ? "#16A34A" : "#DC2626"} 
              />
              <Text style={[styles.balanceLabel, { color: isReceivable ? "#16A34A" : "#DC2626" }]}>
                {isReceivable ? 'Receivable' : 'Payable'}: {formatCurrency(Math.abs(receivable))}
              </Text>
            </View>
          </View>

          <Text style={styles.creditLimitText}>
            {supplier.creditLimit ? `Credit Limit: ${formatCurrency(Number(supplier.creditLimit))}` : 'No Credit Limit Set'}
          </Text>

          <View style={styles.actionButtonsContainer}>
            <TouchableOpacity 
              style={styles.actionButton}
              onPress={() => {
                showAlert({
                  type: 'info',
                  title: 'Coming Soon',
                  message: 'Send Reminder feature will be available soon.',
                });
              }}
            >
              <Ionicons name="notifications-outline" size={18} color="#333" />
              <Text style={styles.actionButtonText}>Send Reminder</Text>
            </TouchableOpacity>
            <View style={styles.actionButtonDivider} />
            <TouchableOpacity 
              style={styles.actionButton}
              onPress={() => {
                showAlert({
                  type: 'info',
                  title: 'Coming Soon',
                  message: 'Send Statement feature will be available soon.',
                });
              }}
            >
              <Ionicons name="document-text-outline" size={18} color="#333" />
              <Text style={styles.actionButtonText}>Send Statement</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Transaction Cards */}
        {transactions.length > 0 ? (
          transactions.map((transaction) => (
            <View key={transaction.id} style={styles.transactionCard}>
              <View style={styles.transactionHeader}>
                <Text style={styles.transactionType}>{transaction.type}</Text>
                <View style={styles.transactionHeaderRight}>
                  <Text style={styles.transactionRef}>#{transaction.refNo}</Text>
                  <Text style={styles.transactionDate}>{transaction.date}</Text>
                </View>
              </View>
              
              <View style={styles.transactionDetails}>
                <View>
                  <Text style={styles.transactionLabel}>Total</Text>
                  <Text style={styles.transactionAmount}>{formatCurrency(transaction.total)}</Text>
                </View>
                {transaction.balance !== undefined && transaction.balance > 0 && (
                  <>
                    <View>
                      <Text style={styles.transactionLabel}>Balance</Text>
                      <Text style={[styles.transactionAmount, { color: '#DC2626' }]}>
                        {formatCurrency(transaction.balance)}
                      </Text>
                    </View>
                  </>
                )}
              </View>

              <View style={styles.transactionActions}>
                <TouchableOpacity 
                  style={styles.transactionActionButton}
                  onPress={() => handlePrintInvoice(transaction.id)}
                  disabled={isPrinting === transaction.id}
                >
                  {isPrinting === transaction.id ? (
                    <ActivityIndicator size="small" color="#c6040a" />
                  ) : (
                    <Ionicons name="print-outline" size={18} color="#666" />
                  )}
                </TouchableOpacity>
                <TouchableOpacity 
                  style={styles.transactionActionButton}
                  onPress={() => handleShareInvoice(transaction.id)}
                  disabled={isGeneratingPdf === transaction.id}
                >
                  {isGeneratingPdf === transaction.id ? (
                    <ActivityIndicator size="small" color="#c6040a" />
                  ) : (
                    <Ionicons name="share-outline" size={18} color="#666" />
                  )}
                </TouchableOpacity>
                <TouchableOpacity 
                  style={styles.transactionActionButton}
                  onPress={() => setSelectedTransactionId(transaction.id)}
                >
                  <Ionicons name="ellipsis-vertical" size={18} color="#666" />
                </TouchableOpacity>
              </View>
            </View>
          ))
        ) : (
          <EmptyState icon="document-outline" title="No transactions found" />
        )}
      </ScrollView>

      {/* Bottom Action Bar */}
      <SafeAreaView style={styles.bottomBar} edges={['bottom']}>
        <TouchableOpacity 
          style={styles.bottomButtonBlue}
          onPress={() => {
            if (supplier) {
              router.push({
                pathname: '/Homepage/Add_Transaction/Sale_Transaction/Payment-In',
                params: {
                  partyName: supplier.name || supplierName,
                  partyPhone: supplier.phone || '',
                  partyEmail: supplier.email || '',
                  supplierId: supplierId?.toString() || '',
                },
              } as any);
            }
          }}
        >
          <Text style={styles.bottomButtonText}>Take Payment</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.bottomButtonCircle}>
          <Ionicons name="add" size={24} color="#fff" />
        </TouchableOpacity>
        <TouchableOpacity 
          style={styles.bottomButtonRed}
          onPress={() => {
            if (supplier) {
              router.push({
                pathname: '/DuplicateCredit',
                params: {
                  customerName: supplier.name || supplierName,
                  customerPhone: supplier.phone || '',
                  customerEmail: supplier.email || '',
                  supplierId: supplierId?.toString() || '',
                },
              } as any);
            }
          }}
        >
          <Text style={styles.bottomButtonText}>Add Sale</Text>
        </TouchableOpacity>
      </SafeAreaView>

      {/* More Options Modal for Party */}
      <Modal
        visible={showMoreOptions}
        transparent={true}
        animationType="fade"
        onRequestClose={closeMoreOptions}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={closeMoreOptions}
        >
          <View style={styles.modalContent}>
            <TouchableOpacity
              style={styles.modalOption}
              onPress={() => {
                closeMoreOptions();
                router.push(`/Party Details/PartyStatement/Statement?supplierId=${supplierId}&supplierName=${supplier.name}` as any);
              }}
            >
              <Ionicons name="document-text-outline" size={20} color="#333" />
              <Text style={styles.modalOptionText}>View Statement</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.modalOption}
              onPress={() => {
                closeMoreOptions();
                router.push(`/Party Details/Details?supplierId=${supplierId}` as any);
              }}
            >
              <Ionicons name="pencil-outline" size={20} color="#333" />
              <Text style={styles.modalOptionText}>Edit Party</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* More Options Modal for Transaction */}
      <Modal
        visible={selectedTransactionId !== null}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setSelectedTransactionId(null)}
      >
        <TouchableOpacity
          style={styles.transactionModalOverlay}
          activeOpacity={1}
          onPress={() => setSelectedTransactionId(null)}
        >
          <View style={styles.transactionModalContent} onStartShouldSetResponder={() => true}>
            <View style={styles.transactionModalHeader}>
              <Text style={styles.transactionModalTitle}>More Options</Text>
              <TouchableOpacity onPress={() => setSelectedTransactionId(null)}>
                <Ionicons name="close" size={24} color="#333" />
              </TouchableOpacity>
            </View>
            
            {selectedTransactionId && (() => {
              const invoice = invoices.find(inv => inv.id === selectedTransactionId);
              const transaction = transactions.find(t => t.id === selectedTransactionId);
              
              return (
                <>
                  <TouchableOpacity
                    style={styles.transactionModalOption}
                    onPress={async () => {
                      setSelectedTransactionId(null);
                      if (invoice && supplier) {
                        // Navigate to DuplicateCredit with invoice data
                        router.push({
                          pathname: '/DuplicateCredit',
                          params: {
                            customerName: invoice.customerName || supplier.name || supplierName,
                            customerPhone: invoice.customerPhone || supplier.phone || '',
                            supplierId: supplierId?.toString() || '',
                            invoiceId: invoice.id.toString(),
                          },
                        } as any);
                      }
                    }}
                  >
                    <Ionicons name="copy-outline" size={20} color="#333" />
                    <Text style={styles.transactionModalOptionText}>Duplicate</Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity
                    style={styles.transactionModalOption}
                    onPress={() => {
                      setSelectedTransactionId(null);
                      if (invoice && supplier) {
                        // Navigate to Sale page (DuplicateCredit)
                        router.push({
                          pathname: '/DuplicateCredit',
                          params: {
                            customerName: invoice.customerName || supplier.name || supplierName,
                            customerPhone: invoice.customerPhone || supplier.phone || '',
                            supplierId: supplierId?.toString() || '',
                          },
                        } as any);
                      }
                    }}
                  >
                    <Ionicons name="cash-outline" size={20} color="#333" />
                    <Text style={styles.transactionModalOptionText}>Sale</Text>
                  </TouchableOpacity>
                  
                  {/* <TouchableOpacity
                    style={styles.transactionModalOption}
                    onPress={() => {
                      setSelectedTransactionId(null);
                      if (supplier) {
                        // Navigate to Sale Order page
                        router.push({
                          pathname: '/Homepage/Add_Transaction/Sale_Transaction/Sale_Order',
                          params: {
                            customerName: supplier.name || supplierName,
                            customerPhone: supplier.phone || '',
                            customerEmail: supplier.email || '',
                            supplierId: supplierId?.toString() || '',
                          },
                        } as any);
                      }
                    }}
                  >
                    <Ionicons name="document-text-outline" size={20} color="#333" />
                    <Text style={styles.transactionModalOptionText}>Sale Order</Text>
                  </TouchableOpacity>
                   */}
                  <TouchableOpacity
                    style={styles.transactionModalOption}
                    onPress={async () => {
                      if (selectedTransactionId) {
                        setSelectedTransactionId(null);
                        await handleShareInvoice(selectedTransactionId);
                      }
                    }}
                  >
                    <Ionicons name="share-outline" size={20} color="#333" />
                    <Text style={styles.transactionModalOptionText}>Share as PDF</Text>
                  </TouchableOpacity>
                </>
              );
            })()}
          </View>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#E3F2FD',
  },
  scrollView: {
    flex: 1,
  },
  partyCard: {
    backgroundColor: '#fff',
    margin: 16,
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  partyName: {
    fontSize: 20,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  partyPhone: {
    fontSize: 14,
    color: '#666',
    marginBottom: 12,
  },
  addPhoneText: {
    fontSize: 14,
    color: '#2576e0',
    marginBottom: 12,
  },
  balanceContainer: {
    marginBottom: 8,
  },
  balanceLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  balanceLabel: {
    fontSize: 16,
    fontWeight: '600',
  },
  creditLimitText: {
    fontSize: 12,
    color: '#666',
    marginBottom: 16,
  },
  actionButtonsContainer: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
    paddingTop: 12,
    marginTop: 8,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  actionButtonDivider: {
    width: 1,
    backgroundColor: '#e0e0e0',
    marginHorizontal: 8,
  },
  actionButtonText: {
    fontSize: 14,
    color: '#333',
  },
  transactionCard: {
    backgroundColor: '#fff',
    marginHorizontal: 16,
    marginBottom: 12,
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  transactionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  transactionType: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  transactionHeaderRight: {
    alignItems: 'flex-end',
  },
  transactionRef: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
  },
  transactionDate: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  transactionDetails: {
    flexDirection: 'row',
    gap: 24,
    marginBottom: 12,
  },
  transactionLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 4,
  },
  transactionAmount: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  transactionActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  transactionActionButton: {
    padding: 4,
  },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: -30,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
    gap: 12,
  },
  bottomButtonBlue: {
    flex: 1,
    backgroundColor: '#2576e0',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
  },
  bottomButtonCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#2576e0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  bottomButtonRed: {
    flex: 1,
    backgroundColor: '#DC2626',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
  },
  bottomButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingVertical: 8,
  },
  modalOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  modalOptionText: {
    fontSize: 16,
    color: '#333',
  },
  transactionModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  transactionModalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: 20,
    maxHeight: '50%',
  },
  transactionModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  transactionModalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  transactionModalOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    paddingHorizontal: 20,
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  transactionModalOptionText: {
    fontSize: 16,
    color: '#333',
  },
});

