import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Alert,
  StatusBar,
} from 'react-native';
import { Appbar, Button, Divider, Card, Portal, Provider as PaperProvider } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import LoadingSpinner from '@/components/App_Components/LoadingSpinner';
import { useFocusEffect } from '@react-navigation/native';
import { useItemDetails } from '../hooks/useItemDetails';

type StockTransaction = {
  id: string;
  type: 'Opening stock' | 'Purchase' | 'Sales' | 'Stock Adjustment';
  date: string;
  quantity: number;
  amount: number;
  balance: number;
};

export default function ItemDetails() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id: string; item?: string }>();
  const { id } = params;

  const { item, transactions, loading, error, loadItemDetails } = useItemDetails(id);

  type XlsOption = {
    id: string;
    label: string;
  };

  const xlsOptions: XlsOption[] = [
    { id: '1', label: 'Open XLS' },
    { id: '2', label: 'Download XLS' },
    { id: '3', label: 'Share XLS' },
  ];

  const [xlsDropdownVisible, setXlsDropdownVisible] = useState(false);
  const [selectedXlsOption, setSelectedXlsOption] = useState<XlsOption>(xlsOptions[0]);

  const toggleXlsDropdown = () => {
    setXlsDropdownVisible(!xlsDropdownVisible);
  };

  const onSelectXlsOption = (option: XlsOption) => {
    setSelectedXlsOption(option);
    setXlsDropdownVisible(false);
  };

  useFocusEffect(
    React.useCallback(() => {
      if (id || params.item) {
        loadItemDetails(params.item);
      }
    }, [id, params.item])
  );

  if (loading) {
    return (
      <PaperProvider>
        <SafeAreaView style={styles.loadingContainer} edges={["top", "bottom"]}>
          <View style={styles.loadingContainerInner}>
            <LoadingSpinner size={100} />
            <Text style={styles.loadingText}>Loading item details...</Text>
          </View>
        </SafeAreaView>
      </PaperProvider>
    );
  }

  if (error || !item) {
    return (
      <PaperProvider>
        <View style={styles.loadingContainer}>
          <Icon name="alert-circle" size={48} color="#d32f2f" />
          <Text style={styles.errorText}>{error || 'Item not found'}</Text>
          <TouchableOpacity 
            style={styles.retryButton} 
            onPress={loadItemDetails}
          >
            <Text style={styles.retryButtonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      </PaperProvider>
    );
  }

  const stock = item.currentStock || item.stock || item.quantity || 0;
  const stockValue = stock * item.purchasePrice;

  return (
    <PaperProvider>
      <View style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="#c6040a" />
        
        <SafeAreaView style={styles.headerSafeArea} edges={["top"]}>
          <View style={styles.header}>
            <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
              <Icon name="arrow-left" size={24} color="#fff" />
            </TouchableOpacity>
            
            <Text style={styles.headerTitle}>Item Details</Text>

            <View style={styles.headerRightContainer}>
              <View style={styles.exportButtonContainer}>
                 {/* Export button placeholder */}
              </View>

              <TouchableOpacity 
                style={styles.editButton}
                onPress={() => {
                  router.push({
                    pathname: '/Inventory/add_items',
                    params: {
                      editMode: 'true',
                      item: JSON.stringify(item),
                    },
                  } as any);
                }}
              >
                <Icon name="pencil" size={20} color="#fff" />
              </TouchableOpacity>
            </View>
          </View>
        </SafeAreaView>

        <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
          <Text style={styles.itemName}>{item.name}</Text>

          {/* FIX 1: Use boolean check (!!) to handle empty strings */}
          {!!(item.code || item.itemCode) && (
            <Text style={styles.itemCode}>Code: {item.code || item.itemCode}</Text>
          )}
          
          {!!item.category && (
            <Text style={styles.itemCategory}>Category: {typeof item.category === 'string' ? item.category : (item.category.name || 'Uncategorized')}</Text>
          )}

          <Card style={styles.card}>
            <Card.Content>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Sale Price</Text>
                <Text style={styles.detailValue}>₹{item.salePrice.toFixed(2)}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Purchase Price</Text>
                <Text style={styles.detailValue}>₹{item.purchasePrice.toFixed(2)}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>In Stock</Text>
                <Text style={[styles.detailValue, styles.stockValue]}>
                  {String(stock)} {item.unit || item.primaryUnit || 'pcs'}
                </Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Stock Value</Text>
                <Text style={styles.detailValue}>₹{stockValue.toFixed(2)}</Text>
              </View>
              
              {/* FIX 2: Use boolean check (!!) for strings */}
              {!!(item.hsnCode || item.hsnSacCode) && (
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>HSN/SAC Code</Text>
                  <Text style={styles.detailValue}>{item.hsnCode || item.hsnSacCode}</Text>
                </View>
              )}

              {/* FIX 3: CRITICAL - Handle 0 value properly. item.taxRate && ... fails for 0 */}
              {(item.taxRate !== null && item.taxRate !== undefined) && (
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Tax Rate</Text>
                  <Text style={styles.detailValue}>
                    {typeof item.taxRate === 'number' ? `GST ${item.taxRate}%` : (typeof item.taxRate === 'string' ? item.taxRate : String(item.taxRate))}
                  </Text>
                </View>
              )}
            </Card.Content>
          </Card>

          <Text style={styles.sectionTitle}>Stock Transactions</Text>
          {transactions.length > 0 ? (
            <View style={styles.tableContainer}>
              <View style={styles.tableHeader}>
                <Text style={[styles.headerText, { flex: 2 }]}>Transactions</Text>
                <Text style={[styles.headerText, { flex: 1, textAlign: 'center' }]}>Quantity</Text>
                <Text style={[styles.headerText, { flex: 1, textAlign: 'right' }]}>Total Amount</Text>
              </View>
              
              <View style={styles.tableBody}>
                {transactions.map((txn) => (
                  <View key={txn.id} style={styles.tableRow}>
                    <View style={styles.transactionCell}>
                      <Text style={styles.transactionType}>{txn.type}</Text>
                      <Text style={styles.transactionDate}>{txn.date}</Text>
                    </View>
                    <Text style={[styles.quantityCell, styles.textCenter]}>{String(txn.quantity)} {item.unit || item.primaryUnit || 'pcs'}</Text>
                    <Text style={[styles.amountCell, styles.textRight]}>₹{txn.amount.toFixed(2)}</Text>
                  </View>
                ))}
              </View>
            </View>
          ) : (
            <View style={styles.noTransactions}>
              <Icon name="file-document-outline" size={40} color="#ccc" />
              <Text style={styles.noTransactionsText}>You have not made any stock transactions yet.</Text>
            </View>
          )}
        </ScrollView>

        <SafeAreaView style={styles.bottomButtonSafeArea} edges={["bottom"]}>
          <View style={styles.bottomButton}>
            <Button
              mode="contained"
              onPress={() => {
                const idParam = (item.id as any)?.toString ? (item.id as any).toString() : String(item.id);
                router.push({
                  pathname: '/Inventory/item-details/adjust-stock',
                  params: { itemId: idParam },
                });
              }}
              style={styles.adjustStockButton}
              labelStyle={styles.buttonLabel}
            >
              Adjust Stock
            </Button>
          </View>
        </SafeAreaView>

        <Portal>
          {xlsDropdownVisible && (
            <>
              <TouchableWithoutFeedback onPress={() => setXlsDropdownVisible(false)}>
                <View style={StyleSheet.absoluteFillObject} />
              </TouchableWithoutFeedback>

              <View style={[styles.dropdown, styles.xlsDropdown, { top: 60, right: 20 }]}>
                {xlsOptions.map((option) => (
                  <TouchableOpacity
                    key={option.id}
                    style={styles.dropdownItem}
                    onPress={() => onSelectXlsOption(option)}
                  >
                    <Text style={styles.dropdownItemText}>{option.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </>
          )}
        </Portal>
      </View>
    </PaperProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: '#fff',
  },
  loadingContainerInner: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#666',
  },
  errorText: {
    marginTop: 12,
    fontSize: 16,
    color: '#d32f2f',
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  retryButton: {
    marginTop: 20,
    backgroundColor: '#c6040a',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  itemCode: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  itemCategory: {
    fontSize: 14,
    color: '#666',
    marginBottom: 16,
  },
  headerSafeArea: {
    backgroundColor: '#c6040a',
    zIndex: 10,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#c6040a',
    paddingVertical: 12,
    paddingHorizontal: 16,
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
    color: '#fff',
    textAlign: 'center',
    marginHorizontal: 16,
  },
  headerRightContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    minWidth: 100,
  },
  exportButtonContainer: {
    position: 'relative',
    zIndex: 1000,
    marginRight: 8,
  },
  exportIconXls: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    backgroundColor: "#bdfcbf",
    borderRadius: 4,
    borderWidth: 1,
    borderColor: "#28c72d",
    marginLeft: 10,
    zIndex: 1001,
  },
  xls: {
    color: "#0e9c13",
    fontWeight: "bold",
    fontSize: 12,
  },
  dropdown: {
    position: 'absolute',
    top: 30,
    right: 0,
    backgroundColor: '#fff',
    borderRadius: 4,
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    zIndex: 1002,
    minWidth: 160,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  xlsDropdown: {
    borderColor: '#28c72d',
  },
  dropdownItem: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  dropdownItemText: {
    fontSize: 14,
    color: '#333',
  },
  editButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 100,
  },
  itemName: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 16,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 8,
    marginBottom: 16,
    elevation: 1,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  detailLabel: {
    fontSize: 15,
    color: '#666',
  },
  detailValue: {
    fontSize: 15,
    fontWeight: '500',
    color: '#333',
  },
  stockValue: {
    color: '#4caf50',
    fontWeight: '600',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginTop: 8,
    marginBottom: 12,
  },
  tableContainer: {
    marginBottom: 20,
    borderRadius: 8,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#f5f5f5',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  headerText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  tableBody: {
    backgroundColor: '#fff',
  },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
    alignItems: 'center',
  },
  transactionCell: {
    flex: 2,
  },
  quantityCell: {
    flex: 1,
    textAlign: 'center',
  },
  amountCell: {
    flex: 1,
    textAlign: 'right',
  },
  transactionType: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
  },
  transactionDate: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  textCenter: {
    textAlign: 'center',
  },
  textRight: {
    textAlign: 'right',
  },
  noTransactions: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
    backgroundColor: '#fff',
    borderRadius: 8,
    elevation: 1,
  },
  noTransactionsText: {
    marginTop: 16,
    fontSize: 15,
    color: '#999',
    textAlign: 'center',
  },
  bottomButtonSafeArea: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 10,
    backgroundColor: '#fff'
  },
  bottomButton: {
    backgroundColor: '#fff',
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
  },
  adjustStockButton: {
    backgroundColor: '#c6040a',
    borderRadius: 8,
    paddingVertical: 10,
  },
  buttonLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
});