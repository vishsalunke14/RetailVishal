import * as React from "react";
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Platform
} from "react-native";
import { SafeAreaView as RNSafeAreaView } from "react-native-safe-area-context";
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { router } from "expo-router";
import Footer from "../../../components/App_Components/Footer";
import Header from "../../../components/App_Components/header";
import { getUserData, type UserData } from "../../../utils/auth";
import inventoryService from "../../../services/inventoryService";
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import * as XLSX from 'xlsx';
import { useAppAlert } from "@/components/App_Components/AppAlertProvider";


type Item = {
  id?: number;
  code?: string;
  name: string;
  salePrice: number;
  purchasePrice: number;
  salePriceMode?: 'WITH_TAX' | 'WITHOUT_TAX';
  hsnSacCode?: string;
  category?: any;
  primaryUnit?: string;
  quantity?: number;
  taxRate?: number;
  taxType?: string;
};

const ExportItems = () => {
  const [userData, setUserData] = React.useState<UserData | null>(null);
  const [items, setItems] = React.useState<Item[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [exporting, setExporting] = React.useState(false);
  const { showAlert } = useAppAlert();

  // Load user data and items from backend
  React.useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        const [ud, itemsData] = await Promise.all([
          getUserData(),
          inventoryService.getItems()
        ]);
        setUserData(ud || null);
        setItems(itemsData || []);
      } catch (error: any) {
        console.error('Error loading data:', error);
        showAlert({
          type: 'error',
          title: 'Error',
          message: 'Failed to load items. Please try again.',
        });
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);



  const handleBack = () => {
    router.push('/Inventory/show-all');
  };

  // Create Excel file from items
  const createExcelFile = async (): Promise<string> => {
    try {
      // Prepare data for Excel
      const excelData = items.map((item, index) => ({
        'S.No': index + 1,
        'Item Code': item.code || 'N/A',
        'Item Name': item.name || 'N/A',
        'Purchase Price': item.purchasePrice || 0,
        'Sale Price': item.salePrice || 0,
        'Tax Inclusive': item.salePriceMode === 'WITH_TAX' ? 'Yes' : 'No',
        'HSN/SAC Code': item.hsnSacCode || 'N/A',
        'Category': item.category?.name || 'N/A',
        'Primary Unit': item.primaryUnit || 'N/A',
        'Quantity': item.quantity || 0,
        'Tax Rate (%)': item.taxRate || 0,
        'Tax Type': item.taxType || 'N/A',
      }));

      // Create workbook and worksheet
      const worksheet = XLSX.utils.json_to_sheet(excelData);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Items');

      // Generate Excel file buffer
      const excelBuffer = XLSX.write(workbook, { 
        type: 'base64', 
        bookType: 'xlsx' 
      });

      // Create file name with timestamp
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
      const fileName = `Items_Export_${timestamp}.xlsx`;
      
      // Get document directory (handle different API versions)
      const documentDir = (FileSystem as any).documentDirectory || 
                         (FileSystem as any).cacheDirectory ||
                         (Platform.OS === 'ios' 
                           ? ((FileSystem as any).cacheDirectory || '/tmp/')
                           : '/storage/emulated/0/Download/');
      const fileUri = `${documentDir}${fileName}`;

      // Write file to local storage
      await FileSystem.writeAsStringAsync(fileUri, excelBuffer, {
        encoding: 'base64' as any,
      });

      return fileUri;
    } catch (error: any) {
      console.error('Error creating Excel file:', error);
      throw new Error('Failed to create Excel file: ' + error.message);
    }
  };

  const handleExportToEmail = async () => {
    if (items.length === 0) {
      showAlert({
        type: 'info',
        title: 'No Items',
        message: 'There are no items to export.',
      });
      return;
    }

    try {
      setExporting(true);
      const fileUri = await createExcelFile();
      
      // Check if sharing is available
      const isAvailable = await Sharing.isAvailableAsync();
      if (!isAvailable) {
        showAlert({
          type: 'error',
          title: 'Error',
          message: 'Sharing is not available on this device.',
        });
        return;
      }

      // Share the file (opens share dialog)
      await Sharing.shareAsync(fileUri, {
        mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        dialogTitle: 'Export Items to Excel',
      });

      showAlert({
        type: 'success',
        title: 'Success',
        message: 'Items exported successfully!',
      });
    } catch (error: any) {
      console.error('Error exporting to email:', error);
      showAlert({
        type: 'error',
        title: 'Error',
        message: `Failed to export items: ${error.message}`,
      });
    } finally {
      setExporting(false);
    }
  };

  const handleExportToSD = async () => {
    if (items.length === 0) {
      showAlert({
        type: 'info',
        title: 'No Items',
        message: 'There are no items to export.',
      });
      return;
    }

    try {
      setExporting(true);
      const fileUri = await createExcelFile();
      
      // Extract filename from URI
      const fileName = fileUri.split('/').pop() || 'Items_Export.xlsx';
      
      // File is already saved, show success message
      showAlert({
        type: 'success',
        title: 'Success',
        message: `Items exported successfully!\n\nFile: ${fileName}\n\n${Platform.OS === 'android' 
          ? 'File saved to device storage. You can access it from your file manager.' 
          : 'File saved. You can access it from the Files app.'}`,
      });
    } catch (error: any) {
      console.error('Error exporting to device:', error);
      showAlert({
        type: 'error',
        title: 'Error',
        message: `Failed to export items: ${error.message}`,
      });
    } finally {
      setExporting(false);
    }
  };

  const formatPrice = (price: number | undefined): string => {
    if (price === undefined || price === null) return '₹ 0.00';
    return `₹ ${price.toFixed(2)}`;
  };

  return (
    <RNSafeAreaView style={styles.safeArea} edges={["left", "right", "bottom"]}>
      <View style={styles.container}>
        {/* Back Button */}
        <View style={styles.backButtonContainer}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Icon name="arrow-left" size={24} color="#333" />
            <Text style={styles.backButtonText}>Export Items</Text>
          </TouchableOpacity>
        </View>

        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#4A90E2" />
            <Text style={styles.loadingText}>Loading items...</Text>
          </View>
        ) : (
          <ScrollView
            style={styles.scrollView}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.content}>
              <Text style={styles.sectionTitle}>Items for Export</Text>

              {items.length === 0 ? (
                <View style={styles.emptyContainer}>
                  <Icon name="package-variant" size={48} color="#999" />
                  <Text style={styles.emptyText}>No items found</Text>
                  <Text style={styles.emptySubtext}>Add items to your inventory to export them</Text>
                </View>
              ) : (
                items.map((item, index) => (
                  <View key={item.id || index} style={styles.itemCard}>
                    <View style={styles.itemHeader}>
                      <View style={styles.itemCodeContainer}>
                        <Text style={styles.label}>Item Code</Text>
                        <Text style={styles.value} numberOfLines={1} ellipsizeMode="tail">
                          {item.code || 'N/A'}
                        </Text>
                      </View>
                      <View style={styles.spacer} />
                      <View style={styles.itemNameContainer}>
                        <Text style={styles.label}>Item Name</Text>
                        <Text
                          style={[styles.value, styles.itemName]}
                          numberOfLines={1}
                          ellipsizeMode="tail"
                        >
                          {item.name}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.divider} />

                    <View style={styles.detailsRow}>
                      <View style={styles.detailGroup}>
                        <Text style={styles.detailLabel}>Sale Price</Text>
                        <Text style={styles.detailValue}>{formatPrice(item.salePrice)}</Text>
                      </View>
                      <View style={styles.detailGroup}>
                        <Text style={styles.detailLabel}>Purchase Price</Text>
                        <Text style={styles.detailValue}>{formatPrice(item.purchasePrice)}</Text>
                      </View>
                    </View>

                    <View style={styles.detailsRow}>
                      <View style={styles.detailGroup}>
                        <Text style={styles.detailLabel}>Tax Inclusive</Text>
                        <Text style={styles.detailValue}>
                          {item.salePriceMode === 'WITH_TAX' ? 'Yes' : 'No'}
                        </Text>
                      </View>
                      <View style={styles.detailGroup}>
                        <Text style={styles.detailLabel}>HSN/SAC</Text>
                        <Text style={styles.detailValue}>
                          {item.hsnSacCode || 'N/A'}
                        </Text>
                      </View>
                    </View>

                    {index < items.length - 1 && <View style={styles.itemDivider} />}
                  </View>
                ))
              )}

              {items.length > 0 && (
                <View style={styles.infoBox}>
                  <Icon name="information-outline" size={20} color="#4A90E2" style={styles.infoIcon} />
                  <Text style={styles.infoText}>
                    {items.length} item{items.length !== 1 ? 's' : ''} ready for export
                  </Text>
                </View>
              )}
            </View>
          </ScrollView>
        )}

        {/* Action Buttons */}
        <View style={styles.footer}>
          <TouchableOpacity
            style={[styles.actionButton, styles.emailButton, (loading || exporting || items.length === 0) && styles.disabledButton]}
            onPress={handleExportToEmail}
            activeOpacity={0.8}
            disabled={loading || exporting || items.length === 0}
          >
            {exporting ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <>
                <Icon name="email-outline" size={20} color="#fff" style={styles.buttonIcon} />
                <Text style={styles.actionButtonText}>EXPORT & SHARE</Text>
              </>
            )}
          </TouchableOpacity>

          <View style={styles.buttonSpacer} />

          <TouchableOpacity
            style={[styles.actionButton, styles.sdButton, (loading || exporting || items.length === 0) && styles.disabledButton]}
            onPress={handleExportToSD}
            activeOpacity={0.8}
            disabled={loading || exporting || items.length === 0}
          >
            {exporting ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <>
                <Icon name="sd" size={20} color="#fff" style={styles.buttonIcon} />
                <Text style={styles.actionButtonText}>SAVE TO DEVICE</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </View>
      {/* <Footer /> */}
    </RNSafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#F5F5F5",
  },
  container: {
    flex: 1,
    backgroundColor: "#F5F5F5",
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 20,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  backButtonContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#E0E0E0",
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButtonText: {
    fontSize: 18,
    fontWeight: "600",
    color: "#333",
    marginLeft: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 16,
  },
  itemCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  itemHeader: {
    flexDirection: 'row',
    marginBottom: 12,
    alignItems: 'flex-start',
  },
  itemCodeContainer: {
    flex: 1,
    marginRight: 8,
  },
  itemNameContainer: {
    flex: 2,
    marginLeft: 8,
  },
  label: {
    fontSize: 12,
    color: '#666',
    marginBottom: 4,
    fontFamily: 'Inter-Medium',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  value: {
    fontSize: 15,
    color: '#1a1a1a',
    fontFamily: 'Inter-Medium',
    lineHeight: 22,
  },
  itemName: {
    fontSize: 15,
    fontWeight: '500',
  },
  spacer: {
    width: 16,
  },
  divider: {
    height: 1,
    backgroundColor: '#f0f0f0',
    marginVertical: 12,
  },
  detailsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  detailGroup: {
    flex: 1,
  },
  detailLabel: {
    fontSize: 13,
    color: '#666',
    marginBottom: 4,
    fontFamily: 'Inter-Regular',
  },
  detailValue: {
    fontSize: 15,
    color: '#1a1a1a',
    fontFamily: 'Inter-Medium',
  },
  itemDivider: {
    height: 1,
    backgroundColor: '#f5f5f5',
    marginVertical: 12,
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f0f7ff',
    padding: 12,
    borderRadius: 8,
    marginTop: 8,
    marginBottom: 16,
    borderLeftWidth: 3,
    borderLeftColor: '#4A90E2',
  },
  infoIcon: {
    marginRight: 12,
  },
  infoText: {
    flex: 1,
    fontSize: 14,
    color: '#1a1a1a',
    lineHeight: 20,
  },
  footer: {
    padding: 16,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
    flexDirection: 'row',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 5,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  emailButton: {
    backgroundColor: '#4A90E2',
  },
  sdButton: {
    backgroundColor: '#34C759',
  },
  buttonSpacer: {
    width: 12,
  },
  buttonIcon: {
    marginRight: 8,
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    fontFamily: 'Inter-SemiBold',
    letterSpacing: 0.5,
  },
  disabledButton: {
    opacity: 0.5,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#666',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
    minHeight: 300,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#666',
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#999',
    marginTop: 8,
    textAlign: 'center',
  },
});

export default ExportItems;