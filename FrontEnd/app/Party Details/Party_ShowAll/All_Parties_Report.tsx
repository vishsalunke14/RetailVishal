import React, { useEffect, useState } from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ScrollView,
  ActivityIndicator,
  Platform,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { getSuppliers, getCustomers } from '@/services/customerSupplierService';
import { listInvoices } from '@/services/invoice';
import DateTimePicker from '@react-native-community/datetimepicker';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { formatCurrency, formatDate } from '../utils/formatters';
import { Header } from '../components/Header';
import { LoadingState } from '../components/LoadingState';
import { EmptyState } from '../components/EmptyState';
import { DropdownModal } from '../components/DropdownModal';
import { useLoading } from '../hooks/useLoading';
import { useModal } from '../hooks/useModal';
import { useAppAlert } from '@/components/App_Components/AppAlertProvider';

interface Party {
  id: number;
  name: string;
  creditLimit?: number | null;
  balance: number;
}

type ShowFilter = 'All parties' | 'Customers' | 'Suppliers';
type SortBy = 'Name' | 'Balance' | 'Credit Limit';

export default function AllPartiesReport() {
  const [dateFilterEnabled, setDateFilterEnabled] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const { visible: showDatePicker, open: openDatePicker, close: closeDatePicker } = useModal();
  const [showFilter, setShowFilter] = useState<ShowFilter>('All parties');
  const [sortBy, setSortBy] = useState<SortBy>('Name');
  const [showZeroBalance, setShowZeroBalance] = useState(true);
  const { visible: showFilterDropdown, open: openFilterDropdown, close: closeFilterDropdown } = useModal();
  const { visible: showSortDropdown, open: openSortDropdown, close: closeSortDropdown } = useModal();
  const [parties, setParties] = useState<Party[]>([]);
  const { loading, withLoading } = useLoading();
  const { loading: isGeneratingPdf, withLoading: withPdfLoading } = useLoading();
  const { showAlert } = useAppAlert();

  useEffect(() => {
    loadParties();
  }, [dateFilterEnabled, selectedDate, showFilter, showZeroBalance, sortBy]);

  const loadParties = async () => {
    await withLoading(async () => {
      try {
        const [suppliersData, customersData, invoicesData] = await Promise.all([
          getSuppliers().catch(() => []),
          getCustomers().catch(() => []),
          listInvoices({ size: 1000 }).catch(() => ({ content: [] })),
        ]);

      const invoices = Array.isArray(invoicesData?.content)
        ? invoicesData.content
        : Array.isArray(invoicesData)
        ? invoicesData
        : [];

      // Build balance map for customers
      const customerBalanceMap: Record<number, number> = {};
      invoices.forEach((inv: any) => {
        const cid = inv.customerId as number | null;
        if (!cid) return;
        const remaining = Number(inv.remainingAmount ?? 0);
        if (!customerBalanceMap[cid]) customerBalanceMap[cid] = 0;
        customerBalanceMap[cid] += remaining;
      });

      // Combine suppliers and customers
      const allParties: Party[] = [];

      if (showFilter === 'All parties' || showFilter === 'Suppliers') {
        const suppliers = Array.isArray(suppliersData) ? suppliersData : [];
        suppliers.forEach((s: any) => {
          allParties.push({
            id: s.id,
            name: s.name,
            creditLimit: s.creditLimit ?? null,
            balance: Number(s.openingBalance ?? 0),
          });
        });
      }

      if (showFilter === 'All parties' || showFilter === 'Customers') {
        const customers = Array.isArray(customersData) ? customersData : [];
        customers.forEach((c: any) => {
          allParties.push({
            id: c.id,
            name: c.name,
            creditLimit: c.creditLimit ?? null,
            balance: Number(customerBalanceMap[c.id] ?? 0),
          });
        });
      }

      // Filter zero balance if needed
      let filtered = allParties;
      if (!showZeroBalance) {
        filtered = allParties.filter((p) => Math.abs(p.balance) > 0.01);
      }

      // Sort parties
      const sorted = [...filtered].sort((a, b) => {
        switch (sortBy) {
          case 'Name':
            return a.name.localeCompare(b.name);
          case 'Balance':
            return Math.abs(b.balance) - Math.abs(a.balance);
          case 'Credit Limit':
            const aLimit = a.creditLimit ?? 0;
            const bLimit = b.creditLimit ?? 0;
            return bLimit - aLimit;
          default:
            return 0;
        }
      });

      setParties(sorted);
      } catch (error: any) {
        console.error('Failed to load parties:', error);
        showAlert({
          type: 'error',
          title: 'Error',
          message: 'Failed to load party data',
        });
      }
    });
  };


  const handleSharePdf = async () => {
    await withPdfLoading(async () => {
      try {
        const tableRows = parties.map((party) => {
        const balanceColor = party.balance >= 0 ? '#16A34A' : '#DC2626';
        return `
          <tr>
            <td style="padding: 8px; border-bottom: 1px solid #e0e0e0; text-decoration: underline;">${party.name}</td>
            <td style="padding: 8px; border-bottom: 1px solid #e0e0e0; text-align: center; text-decoration: underline;">${party.creditLimit ? formatCurrency(party.creditLimit) : '-'}</td>
            <td style="padding: 8px; border-bottom: 1px solid #e0e0e0; text-align: right; text-decoration: underline; color: ${balanceColor};">${formatCurrency(party.balance)}</td>
          </tr>
        `;
      }).join('');

      const html = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <title>Party Report</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 20px; }
            h1 { color: #c6040a; margin-bottom: 20px; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            th { background-color: #f8f9fa; font-weight: 600; color: #333; padding: 10px; text-align: left; border-bottom: 2px solid #e0e0e0; }
            td { padding: 8px; }
            .footer { margin-top: 30px; text-align: center; color: #666; font-size: 12px; }
          </style>
        </head>
        <body>
          <h1>Party Report</h1>
          <p><strong>Date:</strong> ${formatDate(selectedDate)}</p>
          <p><strong>Show:</strong> ${showFilter}</p>
          <p><strong>Sort by:</strong> ${sortBy}</p>
          <p><strong>Show 0 balance party:</strong> ${showZeroBalance ? 'Yes' : 'No'}</p>
          <table>
            <thead>
              <tr>
                <th style="text-align: left;">Party name</th>
                <th style="text-align: center;">Credit Limit</th>
                <th style="text-align: right;">Balance</th>
              </tr>
            </thead>
            <tbody>
              ${tableRows}
            </tbody>
          </table>
          <div class="footer">
            <p>Generated on ${new Date().toLocaleString()}</p>
          </div>
        </body>
        </html>
      `;

      const { uri } = await Print.printToFileAsync({ html });

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, {
          mimeType: 'application/pdf',
          dialogTitle: 'Share Party Report PDF',
        });
      } else {
        showAlert({
          type: 'success',
          title: 'Success',
          message: `PDF saved at: ${uri}`,
        });
      }
      } catch (error: any) {
        console.error('Error generating PDF:', error);
        showAlert({
          type: 'error',
          title: 'Error',
          message: 'Failed to generate PDF. Please try again.',
        });
      }
    });
  };

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      <StatusBar backgroundColor="#fff" barStyle="dark-content" />
      
      <Header
        title="Party Report"
        rightComponent={
          <View style={styles.headerActions}>
          <TouchableOpacity
            style={[styles.actionBtn, styles.pdfBtn]}
            onPress={handleSharePdf}
            disabled={isGeneratingPdf}
          >
            {isGeneratingPdf ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <Text style={styles.actionBtnText}>Pdf</Text>
            )}
          </TouchableOpacity>
          {/* <TouchableOpacity style={[styles.actionBtn, styles.xlsBtn]}>
            <Text style={styles.actionBtnText}>xls</Text>
          </TouchableOpacity> */}
          </View>
        }
      />

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Filters Section */}
        <View style={styles.filtersSection}>
          {/* Date Filter */}
          <View style={styles.filterRow}>
            <TouchableOpacity
              style={styles.checkboxContainer}
              onPress={() => setDateFilterEnabled(!dateFilterEnabled)}
            >
              <View style={[styles.checkbox, dateFilterEnabled && styles.checkboxChecked]}>
                {dateFilterEnabled && <Ionicons name="checkmark" size={14} color="#fff" />}
              </View>
              <Text style={styles.checkboxLabel}>Date Filter</Text>
            </TouchableOpacity>
            {dateFilterEnabled && (
              <TouchableOpacity
                style={styles.dateField}
                onPress={openDatePicker}
              >
                <Text style={styles.dateText}>Date {formatDate(selectedDate)}</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Show and Sort by */}
          <View style={styles.filterRow}>
            <View style={styles.dropdownContainer}>
              <Text style={styles.dropdownLabel}>Show</Text>
              <TouchableOpacity
                style={styles.dropdown}
                onPress={() => {
                  openFilterDropdown();
                  closeSortDropdown();
                }}
              >
                <Text style={styles.dropdownText}>{showFilter}</Text>
                <Ionicons name="chevron-down" size={16} color="#c6040a" />
              </TouchableOpacity>
            </View>

            <View style={styles.dropdownContainer}>
              <Text style={styles.dropdownLabel}>Sort by</Text>
              <TouchableOpacity
                style={styles.dropdown}
                onPress={() => {
                  openSortDropdown();
                  closeFilterDropdown();
                }}
              >
                <Text style={styles.dropdownText}>{sortBy}</Text>
                <Ionicons name="chevron-down" size={16} color="#c6040a" />
              </TouchableOpacity>
            </View>
          </View>

          {/* Show 0 balance party checkbox */}
          <View style={styles.filterRow}>
            <TouchableOpacity
              style={styles.checkboxContainer}
              onPress={() => setShowZeroBalance(!showZeroBalance)}
            >
              <View style={[styles.checkbox, showZeroBalance && styles.checkboxChecked]}>
                {showZeroBalance && <Ionicons name="checkmark" size={14} color="#fff" />}
              </View>
              <Text style={styles.checkboxLabel}>Show 0 balance party</Text>
            </TouchableOpacity>
          </View>
        </View>

      <DropdownModal
        visible={showFilterDropdown}
        options={[
          { label: 'All parties', value: 'All parties' as ShowFilter },
          { label: 'Customers', value: 'Customers' as ShowFilter },
          { label: 'Suppliers', value: 'Suppliers' as ShowFilter },
        ]}
        selected={showFilter}
        onSelect={(value) => setShowFilter(value)}
        onClose={closeFilterDropdown}
      />

      <DropdownModal
        visible={showSortDropdown}
        options={[
          { label: 'Name', value: 'Name' as SortBy },
          { label: 'Balance', value: 'Balance' as SortBy },
          { label: 'Credit Limit', value: 'Credit Limit' as SortBy },
        ]}
        selected={sortBy}
        onSelect={(value) => setSortBy(value)}
        onClose={closeSortDropdown}
      />

        {/* Party List Table */}
        <View style={styles.tableContainer}>
          {loading ? (
            <LoadingState message="Loading parties..." />
          ) : (
            <>
              {/* Table Header */}
              <View style={styles.tableHeader}>
                <Text style={[styles.tableHeaderText, { flex: 2, textAlign: 'left' }]}>
                  Party name
                </Text>
                <Text style={[styles.tableHeaderText, { flex: 1, textAlign: 'center' }]}>
                  Credit Limit
                </Text>
                <Text style={[styles.tableHeaderText, { flex: 1, textAlign: 'right' }]}>
                  Balance
                </Text>
              </View>

              {/* Table Rows */}
              {parties.length === 0 ? (
                <EmptyState icon="people-outline" title="No parties found" />
              ) : (
                parties.map((party) => {
                  const balanceColor = party.balance >= 0 ? '#16A34A' : '#DC2626';
                  return (
                    <View key={party.id} style={styles.tableRow}>
                      <Text style={[styles.tableCell, { flex: 2, textAlign: 'left', textDecorationLine: 'underline' }]}>
                        {party.name}
                      </Text>
                      <Text style={[styles.tableCell, { flex: 1, textAlign: 'center', textDecorationLine: 'underline' }]}>
                        {party.creditLimit ? formatCurrency(party.creditLimit) : '-'}
                      </Text>
                      <Text style={[styles.tableCell, { flex: 1, textAlign: 'right', color: balanceColor, textDecorationLine: 'underline' }]}>
                        {formatCurrency(party.balance)}
                      </Text>
                    </View>
                  );
                })
              )}
            </>
          )}
        </View>

        {/* Extra spacing for bottom */}
        <View style={styles.bottomSpacing} />
      </ScrollView>

      {/* Date Picker */}
      {showDatePicker && (
        <DateTimePicker
          value={selectedDate}
          mode="date"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={(event, date) => {
            if (Platform.OS === 'android') {
              closeDatePicker();
            }
            if (event.type === 'set' && date) {
              setSelectedDate(date);
              if (Platform.OS === 'ios') {
                closeDatePicker();
              }
            } else if (event.type === 'dismissed') {
              closeDatePicker();
            }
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
  headerActions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    minWidth: 40,
    alignItems: 'center',
  },
  pdfBtn: {
    backgroundColor: '#DC2626',
  },
  xlsBtn: {
    backgroundColor: '#16A34A',
  },
  actionBtnText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  content: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  filtersSection: {
    backgroundColor: '#fff',
    margin: 16,
    borderRadius: 8,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  checkboxContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  checkbox: {
    width: 20,
    height: 20,
    borderWidth: 2,
    borderColor: '#666',
    borderRadius: 4,
    marginRight: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxChecked: {
    backgroundColor: '#c6040a',
    borderColor: '#c6040a',
  },
  checkboxLabel: {
    fontSize: 14,
    color: '#333',
  },
  dateField: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    flex: 1,
    backgroundColor: '#fff',
    height: 40,
  },
  dateText: {
    fontSize: 12,
    color: '#333',
    fontWeight: '500',
  },
  dropdownContainer: {
    flex: 1,
    marginHorizontal: 4,
  },
  dropdownLabel: {
    fontSize: 12,
    color: '#9aa0a6',
    marginBottom: 4,
    fontWeight: '500',
  },
  dropdown: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#fff',
    height: 40,
  },
  dropdownText: {
    fontSize: 12,
    color: '#333',
    flex: 1,
    fontWeight: '500',
    marginRight: 8,
  },
  tableContainer: {
    backgroundColor: '#fff',
    marginHorizontal: 16,
    marginBottom: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    overflow: 'hidden',
  },
  tableHeader: {
    flexDirection: 'row',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#f8f9fa',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  tableHeaderText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    textDecorationLine: 'underline',
  },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  tableCell: {
    fontSize: 14,
    color: '#333',
  },
  bottomSpacing: {
    height: 20,
  },
});

