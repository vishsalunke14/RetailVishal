import * as React from "react";
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Platform
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Icon from "react-native-vector-icons/Feather";
import { router } from "expo-router";
import Footer from "../../../components/App_Components/Footer";
import Header from "../../../components/App_Components/header";
import { getUserData, type UserData } from "../../../utils/auth";
import inventoryService from "../../../services/inventoryService";
import * as FileSystem from 'expo-file-system/legacy';
import * as XLSX from 'xlsx';
import { useAppAlert } from "@/components/App_Components/AppAlertProvider";
// Note: expo-document-picker needs to be installed: npx expo install expo-document-picker
// For now, using a workaround with file system
let DocumentPicker: any;
try {
  DocumentPicker = require('expo-document-picker');
} catch {
  // Fallback if not installed
  DocumentPicker = null;
}

const ImportItem = () => {
  const [userData, setUserData] = React.useState<UserData | null>(null);
  const [importing, setImporting] = React.useState(false);
  const { showAlert } = useAppAlert();

  // Load user data for header
  React.useEffect(() => {
    const loadUser = async () => {
      const ud = await getUserData();
      setUserData(ud || null);
    };
    loadUser();
  }, []);

  const handleImportFromLibrary = () => {
    // Item Library - This could be a search/browse feature for pre-defined items
    // For now, show a message that this feature is coming soon
    showAlert({
      type: 'info',
      title: 'Item Library',
      message: 'Item Library feature allows you to browse and add items from a database of 1 lakh+ items. This feature will be available soon.',
    });
  };

  const handleImportFromExcel = async () => {
    if (!userData?.id) {
      showAlert({
        type: 'error',
        title: 'Error',
        message: 'User not authenticated. Please login again.',
      });
      return;
    }

    if (!DocumentPicker) {
      showAlert({
        type: 'error',
        title: 'Package Required',
        message: 'expo-document-picker is required for file import. Please install it:\n\nnpx expo install expo-document-picker',
      });
      return;
    }

    try {
      setImporting(true);
      
      // Pick Excel file
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'text/csv', 'application/vnd.ms-excel'],
        copyToCacheDirectory: true,
      });

      if (result.canceled) {
        setImporting(false);
        return;
      }

      const fileUri = result.assets[0].uri;

      // Read file as base64
      const fileContent = await FileSystem.readAsStringAsync(fileUri, {
        encoding: FileSystem.EncodingType.Base64,
      });

      // Parse Excel file
      const workbook = XLSX.read(fileContent, { type: 'base64' });
      const firstSheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[firstSheetName];
      
      // Convert to JSON
      const jsonData = XLSX.utils.sheet_to_json(worksheet);
      
      if (!jsonData || jsonData.length === 0) {
        showAlert({
          type: 'error',
          title: 'Error',
          message: 'The Excel file is empty or could not be parsed.',
        });
        setImporting(false);
        return;
      }

      // Map Excel data to Item format
      // Expected columns: Item Name, Item Code, Category, HSN/SAC Code, Purchase Price, Sale Price, etc.
      const items = jsonData.map((row: any) => {
        // Map common column names (case-insensitive)
        const getValue = (keys: string[]) => {
          for (const key of keys) {
            if (row[key] !== undefined && row[key] !== null && row[key] !== '') {
              return row[key];
            }
          }
          return null;
        };

        const name = getValue(['Item Name', 'item name', 'ItemName', 'Name', 'name', 'ITEM NAME']);
        const code = getValue(['Item Code', 'item code', 'ItemCode', 'Code', 'code', 'ITEM CODE', 'Barcode', 'barcode']);
        const category = getValue(['Category', 'category', 'CATEGORY']);
        const hsnSacCode = getValue(['HSN/SAC Code', 'HSN Code', 'HSN', 'hsn', 'HSN_SAC_CODE', 'hsnSacCode']);
        const purchasePrice = getValue(['Purchase Price', 'purchase price', 'PurchasePrice', 'PURCHASE PRICE']) || 0;
        const salePrice = getValue(['Sale Price', 'sale price', 'SalePrice', 'SALE PRICE']) || 0;
        const primaryUnit = getValue(['Primary Unit', 'primary unit', 'PrimaryUnit', 'Unit', 'unit', 'UNIT']);
        const quantity = getValue(['Quantity', 'quantity', 'QUANTITY', 'Qty', 'qty']) || 1;
        const taxRate = getValue(['Tax Rate', 'tax rate', 'TaxRate', 'TAX RATE', 'Tax (%)', 'tax (%)']) || 0;
        const salePriceMode = getValue(['Sale Price Mode', 'sale price mode', 'SalePriceMode', 'Price Mode']) || 'WITHOUT_TAX';

        if (!name) {
          throw new Error('Item Name is required in Excel file');
        }

        return {
          name: String(name),
          code: code ? String(code) : undefined,
          category: category ? String(category) : undefined,
          hsnSacCode: hsnSacCode ? String(hsnSacCode) : undefined,
          expiryDate: new Date().toISOString().split('T')[0], // Default to today
          purchasePrice: parseFloat(String(purchasePrice)) || 0,
          salePrice: parseFloat(String(salePrice)) || 0,
          salePriceMode: (String(salePriceMode).toUpperCase().includes('WITH_TAX') ? 'WITH_TAX' : 'WITHOUT_TAX') as 'WITH_TAX' | 'WITHOUT_TAX',
          taxRate: parseFloat(String(taxRate)) || undefined,
          primaryUnit: primaryUnit ? String(primaryUnit) : 'pcs',
          quantity: parseInt(String(quantity)) || 1,
        };
      }).filter(item => item.name); // Filter out items without names

      if (items.length === 0) {
        showAlert({
          type: 'error',
          title: 'Error',
          message: 'No valid items found in the Excel file. Please check the file format.',
        });
        setImporting(false);
        return;
      }

      // Show confirmation
      showAlert({
        type: 'info',
        title: 'Confirm Import',
        message: `Found ${items.length} item(s) in the file. Do you want to import them?`,
        primaryLabel: 'Import',
        onPrimaryPress: async () => {
          try {
            // Import items to backend
            const importedItems = await inventoryService.importItems(items as any);
            
            showAlert({
              type: 'success',
              title: 'Success',
              message: `Successfully imported ${importedItems.length} item(s)!`,
              primaryLabel: 'OK',
              onPrimaryPress: () => {
                router.back();
              },
            });
          } catch (error: any) {
            console.error('❌ Import error:', error);
            showAlert({
              type: 'error',
              title: 'Import Error',
              message: error.response?.data?.message || error.message || 'Failed to import items. Please check the file format and try again.',
            });
          } finally {
            setImporting(false);
          }
        },
        secondaryLabel: 'Cancel',
        onSecondaryPress: () => setImporting(false),
      });
    } catch (error: any) {
      console.error('❌ Error importing from Excel:', error);
      showAlert({
        type: 'error',
        title: 'Error',
        message: error.message || 'Failed to read Excel file. Please make sure the file is in .xlsx or .csv format.',
      });
      setImporting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["left", "right", "bottom"]}>
      <View style={styles.container}>

        {/* Back Button */}
        <View style={styles.backButtonContainer}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Icon name="arrow-left" size={24} color="#333" />
            <Text style={styles.backButtonText}>Import Items</Text>
          </TouchableOpacity>
        </View>

        {/* Content */}
        <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
          <View style={styles.content}>

          {/* Item Library Option */}
          <TouchableOpacity
            style={styles.importOption}
            onPress={handleImportFromLibrary}
            disabled={importing}
          >
            <View style={[styles.importIconContainer, { backgroundColor: 'rgba(74, 144, 226, 0.1)' }]}>
              <Icon name="folder" size={32} color="#4A90E2" />
            </View>
            <Text style={styles.importOptionTitle}>Item Library</Text>
            <Text style={styles.importOptionDescription}>
              Add items from our database of 1 lakh+ items
            </Text>
          </TouchableOpacity>

          <View style={styles.divider}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>OR</Text>
            <View style={styles.dividerLine} />
          </View>

          {/* Excel Import Option */}
          <TouchableOpacity
            style={[styles.importOption, importing && styles.importOptionDisabled]}
            onPress={handleImportFromExcel}
            disabled={importing}
          >
            {importing ? (
              <View style={styles.importIconContainer}>
                <ActivityIndicator size="large" color="#4CAF50" />
              </View>
            ) : (
              <View style={[styles.importIconContainer, { backgroundColor: 'rgba(76, 175, 80, 0.1)' }]}>
                <Icon name="file-text" size={32} color="#4CAF50" />
              </View>
            )}
            <Text style={styles.importOptionTitle}>
              {importing ? 'Importing...' : 'Import from Excel'}
            </Text>
            <Text style={styles.importOptionDescription}>
              {importing 
                ? 'Please wait while we process your file...'
                : 'Upload your items from an Excel file (.xlsx, .csv)'}
            </Text>
          </TouchableOpacity>

          {/* Security Note */}
          <View style={styles.securityNote}>
            <Icon name="shield" size={16} color="#4CAF50" style={styles.securityIcon} />
            <Text style={styles.securityText}>
              Your data will be encrypted, no one can access without your permission.
            </Text>
          </View>
          </View>
        </ScrollView>
      </View>
      {/* <Footer /> */}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#eaf4ff",
  },
  container: {
    flex: 1,
    backgroundColor: "#eaf4ff",
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 180, // Leave room for footer
  },
  content: {
    padding: 16,
    paddingTop: 8,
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

  importOption: {
    padding: 20,
    borderRadius: 12,
    backgroundColor: '#fff',
    marginBottom: 16,
    marginTop: 8,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  importIconContainer: {
    width: 72,
    height: 72,
    borderRadius: 36,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  importOptionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#212529',
    marginBottom: 8,
    textAlign: 'center',
  },
  importOptionDescription: {
    fontSize: 14,
    color: '#6c757d',
    textAlign: 'center',
    lineHeight: 20,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 16,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#e0e0e0',
  },
  dividerText: {
    paddingHorizontal: 12,
    color: '#9e9e9e',
    fontSize: 14,
  },
  securityNote: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    margin: 16,
    backgroundColor: '#fff',
    borderRadius: 8,
    borderLeftWidth: 3,
    borderLeftColor: '#4CAF50',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  securityIcon: {
    marginRight: 12,
  },
  securityText: {
    flex: 1,
    fontSize: 13,
    color: '#616161',
    lineHeight: 18,
  },
  importOptionDisabled: {
    opacity: 0.6,
  },
});

export default ImportItem;
