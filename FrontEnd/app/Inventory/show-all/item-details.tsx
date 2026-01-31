
import React from "react";
import {
  StyleSheet,
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Modal,
  FlatList, 
  Platform,
} from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker"; // <-- Import date picker
import { SafeAreaView } from "react-native-safe-area-context";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import { router } from "expo-router";
import Footer from "../../../components/App_Components/Footer";
import Header from "../../../components/App_Components/header";
import { getUserData, type UserData } from "../../../utils/auth";
import inventoryService from "../../../services/inventoryService";
import { ActivityIndicator } from "react-native";
import * as FileSystem from 'expo-file-system/legacy';
import { useAppAlert } from "@/components/App_Components/AppAlertProvider";
import * as Sharing from 'expo-sharing';
import * as XLSX from 'xlsx';
import * as Print from 'expo-print';

interface DateOption {
  id: string;
  label: string;
  range: string;
}

const dateOptions: DateOption[] = [
  { id: "1", label: "Today", range: "01/09/2025 TO 30/09/2025" },
  { id: "2", label: "This week", range: "01/08/2025 TO 31/08/2025" },
  { id: "3", label: "This month", range: "01/01/2025 TO 31/12/2025" },
  { id: "4", label: "This quarter", range: "01/01/2025 TO 31/12/2025" },
  { id: "5", label: "This year", range: "01/01/2025 TO 31/12/2025" },
  { id: "6", label: "Custom", range: "Select Date Range" },
];

type ItemDetail = {
  date: string;
  itemId: number;
  itemName: string;
  saleQty: number;
  purchaseQty: number;
  adjustQty: number;
  closingQty: number;
};

const ItemDetailsReport = () => {
  const [userData, setUserData] = React.useState<UserData | null>(null);
  const [itemDetails, setItemDetails] = React.useState<ItemDetail[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [itemNameFilter, setItemNameFilter] = React.useState("");
  const { showAlert } = useAppAlert();

  // Load user data for header
  React.useEffect(() => {
    const loadUser = async () => {
      const ud = await getUserData();
      setUserData(ud || null);
    };
    loadUser();
  }, []);

  
  // Calculate date range from selected option
  const getDateRange = (): { start: Date; end: Date } => {
    const now = new Date();
    let start: Date;
    let end: Date = new Date(now);

    if (custom && startDate && endDate) {
      start = startDate;
      end = endDate;
    } else {
      switch (selectedDateOption.label) {
        case "Today":
          start = new Date(now);
          end = new Date(now);
          break;
        case "This week":
          start = new Date(now);
          start.setDate(now.getDate() - 7);
          break;
        case "This month":
          start = new Date(now.getFullYear(), now.getMonth(), 1);
          end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
          break;
        case "This quarter":
          const quarter = Math.floor(now.getMonth() / 3);
          start = new Date(now.getFullYear(), quarter * 3, 1);
          end = new Date(now.getFullYear(), (quarter + 1) * 3, 0);
          break;
        case "This year":
          start = new Date(now.getFullYear(), 0, 1);
          end = new Date(now.getFullYear(), 11, 31);
          break;
        default:
          start = new Date(now.getFullYear(), now.getMonth(), 1);
          end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      }
    }

    return { start, end };
  };

  // Fetch item details from backend
  const fetchItemDetails = async () => {
    if (!userData?.id) return;

    try {
      setLoading(true);
      const { start, end } = getDateRange();
      const startDateStr = start.toISOString().split('T')[0];
      const endDateStr = end.toISOString().split('T')[0];

      const data = await inventoryService.getItemDetails(
        startDateStr,
        endDateStr,
        itemNameFilter || undefined
      );

      // Convert data to proper format
      const formattedData = data.map((item: any) => ({
        date: item.date,
        itemId: item.itemId,
        itemName: item.itemName,
        saleQty: typeof item.saleQty === 'number' ? item.saleQty : parseFloat(String(item.saleQty || '0')),
        purchaseQty: typeof item.purchaseQty === 'number' ? item.purchaseQty : parseFloat(String(item.purchaseQty || '0')),
        adjustQty: typeof item.adjustQty === 'number' ? item.adjustQty : parseFloat(String(item.adjustQty || '0')),
        closingQty: typeof item.closingQty === 'number' ? item.closingQty : parseFloat(String(item.closingQty || '0')),
      }));

      setItemDetails(formattedData);
    } catch (error: any) {
      console.error('Error fetching item details:', error);
      showAlert({
        type: 'error',
        title: 'Error',
        message: 'Failed to load item details. Please try again.',
      });
    } finally {
      setLoading(false);
    }
  };

  // Calculate totals
  const calculateTotals = () => {
    const totals = itemDetails.reduce(
      (acc, item) => ({
        saleQty: acc.saleQty + item.saleQty,
        purchaseQty: acc.purchaseQty + item.purchaseQty,
        adjustQty: acc.adjustQty + item.adjustQty,
      }),
      { saleQty: 0, purchaseQty: 0, adjustQty: 0 }
    );
    return totals;
  };

  const [hideInactive, setHideInactive] = React.useState(false);
  const [dropdownVisible, setDropdownVisible] = React.useState(false);
  const [selectedDateOption, setSelectedDateOption] = React.useState<DateOption>(
    dateOptions[0]
  );
  const [custom, setCustom] = React.useState(false);

  // Date range state for custom
  const [startDate, setStartDate] = React.useState<Date | undefined>();
  const [endDate, setEndDate] = React.useState<Date | undefined>();

  // Date picker state
  const [showPicker, setShowPicker] = React.useState(false);
  const [pickerMode, setPickerMode] = React.useState<"start" | "end">("start");

  // Fetch item details when date range or filter changes
  React.useEffect(() => {
    if (userData?.id) {
      fetchItemDetails();
    }
  }, [userData, selectedDateOption, startDate, endDate, itemNameFilter]);    

  // Toggle dropdown visibility
  const toggleDropdown = () => {
    setDropdownVisible(!dropdownVisible);
  };

  // Select option handler
  const onSelectOption = (option: DateOption) => {
    setSelectedDateOption(option);
    setDropdownVisible(false);

    // Enable custom if "Custom" is selected, else disable
    setCustom(option.label === "Custom");

    // Reset custom dates on selection change
    if (option.label !== "Custom") {
      setStartDate(undefined);
      setEndDate(undefined);
    }
  };

  // Open date picker when calendar icon pressed, only if custom is true
  const onCalendarPress = () => {
    if (custom) {
      setPickerMode("start");
      setShowPicker(true);
    }
  };

  // Handle date change from picker
  const onDateChange = (event: any, selectedDate?: Date) => {
    if (event.type === "dismissed") {
      setShowPicker(false);
      return;
    }
    if (selectedDate) {
      if (pickerMode === "start") {
        setStartDate(selectedDate);
        setPickerMode("end"); // Open end date picker next
        // Keep picker open for next selection
        if (Platform.OS === "android") {
          // On Android, show end picker after first closes
          setShowPicker(false);
          setTimeout(() => setShowPicker(true), 100);
        }
      } else if (pickerMode === "end") {
        setEndDate(selectedDate);
        setShowPicker(false);
      }
    }
  };

  // Format selected date range for display
  const formatDateRange = () => {
    if (custom) {
      if (startDate && endDate) {
        return `${startDate.toLocaleDateString()} TO ${endDate.toLocaleDateString()}`;
      }
      return "Select Date Range";
    }
    return selectedDateOption.range;
  };

  // Generate PDF HTML content
  const generatePdfHtml = (): string => {
    const totals = calculateTotals();
    const dateRange = formatDateRange();
    const currentDate = new Date().toLocaleDateString('en-GB');
    
    const tableRows = itemDetails.map((item, index) => `
      <tr>
        <td style="text-align: center;">${index + 1}</td>
        <td>${new Date(item.date).toLocaleDateString('en-GB')}</td>
        <td>${item.itemName}</td>
        <td style="text-align: right;">${item.saleQty.toFixed(2)}</td>
        <td style="text-align: right;">${item.purchaseQty.toFixed(2)}</td>
        <td style="text-align: right;">${item.adjustQty.toFixed(2)}</td>
        <td style="text-align: right;">${item.closingQty.toFixed(2)}</td>
      </tr>
    `).join('');

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <style>
          body {
            font-family: Arial, sans-serif;
            padding: 20px;
            color: #333;
          }
                        .header {
                            text-align: center;
                            margin-bottom: 30px;
                            border-bottom: 2px solid #c6040a;
                            padding-bottom: 15px;
                        }
                        .header h1 {
                            margin: 0;
                            color: #c6040a;
                            font-size: 24px;
                        }
          .header p {
            margin: 5px 0;
            color: #666;
            font-size: 12px;
          }
          .info-section {
            margin: 15px 0;
            padding: 10px;
            background-color: #f5f5f5;
            border-radius: 5px;
            font-size: 12px;
          }
          .info-section strong {
            color: #2576E0;
          }
          table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 20px;
            font-size: 11px;
          }
                        thead {
                            background-color: #c6040a;
                            color: white;
                        }
          th, td {
            padding: 8px;
            text-align: left;
            border: 1px solid #ddd;
          }
          th {
            font-weight: bold;
            text-align: center;
          }
          tbody tr:nth-child(even) {
            background-color: #f9f9f9;
          }
          .totals {
            margin-top: 20px;
            padding: 15px;
            background-color: #f0f7ff;
            border-radius: 5px;
            font-size: 14px;
          }
          .totals-row {
            display: flex;
            justify-content: space-between;
            margin: 5px 0;
          }
          .footer {
            margin-top: 30px;
            padding-top: 15px;
            border-top: 1px solid #ddd;
            text-align: center;
            font-size: 10px;
            color: #666;
          }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>Item Details Report</h1>
          <p>Generated on: ${currentDate}</p>
          <p>Date Range: ${dateRange}</p>
          ${itemNameFilter ? `<p>Filter: ${itemNameFilter}</p>` : ''}
        </div>
        
        <div class="info-section">
          <strong>Total Records:</strong> ${itemDetails.length} items
        </div>
        
        <table>
          <thead>
            <tr>
              <th>S.No</th>
              <th>Date</th>
              <th>Item Name</th>
              <th>Sale Qty</th>
              <th>Purchase Qty</th>
              <th>Adjust Qty</th>
              <th>Closing Qty</th>
            </tr>
          </thead>
          <tbody>
            ${tableRows}
          </tbody>
        </table>
        
        <div class="totals">
          <div class="totals-row">
            <strong>Total Sale Qty:</strong>
            <span>${totals.saleQty.toFixed(2)}</span>
          </div>
          <div class="totals-row">
            <strong>Total Purchase Qty:</strong>
            <span>${totals.purchaseQty.toFixed(2)}</span>
          </div>
          <div class="totals-row">
            <strong>Total Adjust Qty:</strong>
            <span>${totals.adjustQty.toFixed(2)}</span>
          </div>
        </div>
        
        <div class="footer">
          <p>This report contains ${itemDetails.length} record(s) based on applied filters.</p>
        </div>
      </body>
      </html>
    `;
  };

  // Generate and share PDF
  const generatePDF = async () => {
    if (itemDetails.length === 0) {
      showAlert({
        type: 'info',
        title: 'No Data',
        message: 'There are no item details to export.',
      });
      return;
    }

    try {
      const html = generatePdfHtml();
      const { uri } = await Print.printToFileAsync({ html });
      
      // Share the PDF
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, {
          mimeType: 'application/pdf',
          dialogTitle: 'Share Item Details PDF',
        });
      } else {
        showAlert({
          type: 'success',
          title: 'Success',
          message: `PDF generated successfully at: ${uri}`,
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
  };

  // Generate and share XLS
  const generateXLS = async () => {
    if (itemDetails.length === 0) {
      showAlert({
        type: 'info',
        title: 'No Data',
        message: 'There are no item details to export.',
      });
      return;
    }

    try {
      // Prepare worksheet data
      const worksheetData = [
        // Header row
        ['S.No', 'Date', 'Item Name', 'Sale Qty', 'Purchase Qty', 'Adjust Qty', 'Closing Qty'],
        // Data rows
        ...itemDetails.map((item, index) => [
          index + 1,
          new Date(item.date).toLocaleDateString('en-GB'),
          item.itemName,
          item.saleQty,
          item.purchaseQty,
          item.adjustQty,
          item.closingQty,
        ]),
        // Summary row
        [],
        ['Summary'],
        ['Total Sale Qty', calculateTotals().saleQty],
        ['Total Purchase Qty', calculateTotals().purchaseQty],
        ['Total Adjust Qty', calculateTotals().adjustQty],
      ];

      // Create workbook and worksheet
      const workbook = XLSX.utils.book_new();
      const worksheet = XLSX.utils.aoa_to_sheet(worksheetData);

      // Set column widths
      worksheet['!cols'] = [
        { wch: 8 },  // S.No
        { wch: 12 }, // Date
        { wch: 20 }, // Item Name
        { wch: 12 }, // Sale Qty
        { wch: 14 }, // Purchase Qty
        { wch: 12 }, // Adjust Qty
        { wch: 12 }, // Closing Qty
      ];

      // Add worksheet to workbook
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Item Details');

      // Generate file using base64 encoding
      const currentDate = new Date().toISOString().split('T')[0];
      const fileName = `ItemDetails_${currentDate}.xlsx`;
      
      // Write file - XLSX returns base64 string
      const base64 = XLSX.write(workbook, { type: 'base64', bookType: 'xlsx' });
      
      // Get appropriate directory path
      let fileUri: string;
      
      try {
        const dir = (FileSystem as any).documentDirectory || 
                   (FileSystem as any).cacheDirectory || 
                   (Platform.OS === 'ios' ? '/var/mobile/Containers/Data/Application/' : '/storage/emulated/0/Download/');
        fileUri = `${dir}${fileName}`;
        
        await FileSystem.writeAsStringAsync(fileUri, base64, {
          encoding: 'base64' as any,
        });
      } catch (writeError: any) {
        const tempFileName = `temp_${Date.now()}_${fileName}`;
        fileUri = (Platform.OS === 'android' 
          ? '/storage/emulated/0/Download/'
          : '/tmp/') + tempFileName;
        
        try {
          await FileSystem.writeAsStringAsync(fileUri, base64, {
            encoding: 'base64' as any,
          });
        } catch (finalError: any) {
          showAlert({
            type: 'error',
            title: 'Error',
            message: 'Unable to create Excel file. Please check storage permissions.',
          });
          console.error('File creation error:', finalError);
          return;
        }
      }

      // Share the file
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(fileUri, {
          mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          dialogTitle: 'Share Item Details Excel',
        });
      } else {
        showAlert({
          type: 'success',
          title: 'Success',
          message: `Excel file generated successfully at: ${fileUri}`,
        });
      }
    } catch (error: any) {
      console.error('Error generating XLS:', error);
      showAlert({
        type: 'error',
        title: 'Error',
        message: 'Failed to generate Excel file. Please try again.',
      });
    }
  };


  return (
    <SafeAreaView style={styles.safeArea} edges={["left", "right", "bottom"]}>
      <View style={styles.container}>
        
        {/* Back Button */}
        <View style={styles.backButtonContainer}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Icon name="arrow-left" size={24} color="#333" />
            <Text style={styles.backButtonText}>Item Details</Text>
          </TouchableOpacity>
        </View>

        {/* Header Bar with Export Options */}
        <View style={styles.header}>
          <View style={styles.headerRight} />
          <View style={styles.headerIcons}>
            <TouchableOpacity 
              style={styles.exportIcon} 
              onPress={generatePDF}
              disabled={itemDetails.length === 0}
            >
              <Text style={styles.pdf}>Pdf</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.exportIcon} 
              onPress={generateXLS}
              disabled={itemDetails.length === 0}
            >
              <Text style={styles.xls}>xls</Text>
            </TouchableOpacity>
          </View>
        </View>

      {/* Filter Bar */}
      <View style={styles.filterBar}>
        {/* Dropdown trigger */}
        <TouchableOpacity onPress={toggleDropdown} style={styles.thisMonthButton}>
          <Text style={styles.thisMonthLabel}>{selectedDateOption.label}</Text>
          <Icon name={dropdownVisible ? "chevron-up" : "chevron-down"} size={20} color="#2576E0" />
        </TouchableOpacity>

        <View style={styles.dividerLine} />

        <View style={styles.dateRangeContainer}>
          <TouchableOpacity onPress={onCalendarPress} style={{ flexDirection: "row", alignItems: "center" }}>
            <Icon name="calendar" size={20} color={custom ? "#d32f2f" : "#2576e0"} />
            <Text style={styles.dateRangeText}>{formatDateRange()}</Text>
          </TouchableOpacity>
        </View>

        
      </View>

      {/* Dropdown Modal */}
      <Modal
        transparent={true}
        visible={dropdownVisible}
        animationType="fade"
        onRequestClose={() => setDropdownVisible(false)}
      >
        <TouchableWithoutFeedback onPress={() => setDropdownVisible(false)}>
          <View style={styles.modalOverlay}>
            <View style={styles.dropdownContainer}>
              <FlatList
                data={dateOptions}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={styles.dropdownOption}
                    onPress={() => onSelectOption(item)}
                  >
                    <Text
                      style={[
                        styles.dropdownOptionText,
                        item.id === selectedDateOption.id && styles.dropdownOptionSelected,
                      ]}
                    >
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                )}
              />
            </View>
          </View>
        </TouchableWithoutFeedback>
      </Modal>

      {/* Date Picker Modal */}
      {showPicker && (
        <DateTimePicker
          value={pickerMode === "start" ? startDate || new Date() : endDate || new Date()}
          mode="date"
          display="default"
          onChange={onDateChange}
          maximumDate={new Date()}
        />
      )}

      {/* Content Area */}
      <ScrollView style={styles.contentScroll} contentContainerStyle={styles.contentPadding}>
        <TouchableOpacity style={styles.checkboxRow} onPress={() => setHideInactive(!hideInactive)}>
          <View style={[styles.checkbox, hideInactive && styles.checkboxActive]}>
            {hideInactive && <Icon name="check" size={18} color="#fff" />}
          </View>
          <Text style={styles.checkboxLabel}>Hide inactive dates</Text>
        </TouchableOpacity>

        <View style={styles.itemFilterRow}>
          <Text style={styles.itemNameHeader}>Items Name</Text>
          <TextInput
            style={styles.enterNameInput}
            placeholder="Enter Name"
            placeholderTextColor="rgba(0, 0, 0, 0.5)"
            value={itemNameFilter}
            onChangeText={setItemNameFilter}
          />
        </View>

        <View style={styles.separatorLine1} />

        <View style={styles.tableHeaderRow}>
          <Text style={[styles.tableHeader, styles.dateHeader]}>Date</Text>
          <Text style={[styles.tableHeader, styles.saleQtyHeader]}>Sale qty</Text>
          <Text style={[styles.tableHeader, styles.purchaseQtyHeader]}>Purchase qty</Text>
          <Text style={[styles.tableHeader, styles.adjustQtyHeader]}>Adjust qty</Text>
          <Text style={[styles.tableHeader, styles.closingQtyHeader]}>Closing qty</Text>
        </View>

        <View style={styles.separatorLine2} />

        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#2576E0" />
            <Text style={styles.loadingText}>Loading item details...</Text>
          </View>
        ) : itemDetails.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Icon name="package-variant" size={48} color="#999" />
            <Text style={styles.emptyText}>No item details found</Text>
            <Text style={styles.emptySubtext}>Try adjusting your date range or filters</Text>
          </View>
        ) : (
          itemDetails.map((item, index) => (
            <View key={`${item.date}_${item.itemId}_${index}`} style={styles.tableRow}>
              <Text style={[styles.tableCell, styles.dateCell]}>
                {new Date(item.date).toLocaleDateString('en-GB', {
                  day: '2-digit',
                  month: '2-digit',
                  year: 'numeric'
                })}
              </Text>
              <Text style={[styles.tableCell, styles.saleQtyCell]}>
                {item.saleQty.toFixed(2)}
              </Text>
              <Text style={[styles.tableCell, styles.purchaseQtyCell]}>
                {item.purchaseQty.toFixed(2)}
              </Text>
              <Text style={[styles.tableCell, styles.adjustQtyCell]}>
                {item.adjustQty.toFixed(2)}
              </Text>
              <Text style={[styles.tableCell, styles.closingQtyCell]}>
                {item.closingQty.toFixed(2)}
              </Text>
            </View>
          ))
        )}
      </ScrollView>

        <View style={styles.totalBar}>
          <Text style={styles.totalLabel}>Total</Text>
          <View style={styles.totalDetails}>
            <Text style={styles.totalText}>
              Sale: {calculateTotals().saleQty.toFixed(2)} | 
              Purchase: {calculateTotals().purchaseQty.toFixed(2)} | 
              Adjust: {calculateTotals().adjustQty.toFixed(2)}
            </Text>
          </View>
        </View>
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
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#E0E0E0",
    elevation: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  headerTitle: {
    flex: 1,
    textAlign: "center",
    fontSize: 20,
    fontWeight: "700",
    color: "#fff",
    letterSpacing: 0.5,
  },
  headerRight: { width: 32 },
  headerIcons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  exportIcon: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    backgroundColor: '#f5f5f5',
    borderRadius: 4,
  },
  pdf: {
    color: '#c6040a',
    fontWeight: 'bold',
    fontSize: 12,
  },
  xls: {
    color: '#388e3c',
    fontWeight: 'bold',
    fontSize: 12,
  },
  filterBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#E0E0E0",
  },

  thisMonthButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingRight: 15,
  },
  thisMonthLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: "#2576E0",
    marginRight: 5,
  },
  dividerLine: {
    height: "80%",
    width: 1,
    backgroundColor: "#ccc",
    marginRight: 15,
  },
  dateRangeContainer: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  dateRangeText: {
    paddingHorizontal: 5,
    fontSize: 12,
    fontWeight: "600",
    color: "#000",
  },
 
  

  contentScroll: {
    flex: 1,
    backgroundColor: "#eaf4ff",
  },
  contentPadding: {
    paddingHorizontal: 16,
    paddingBottom: 100,
  },

  checkboxRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 15,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: "#ccc",
    marginRight: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  checkboxActive: {
    backgroundColor: "#2576e0",
    borderColor: "#2576e0",
  },
  checkboxLabel: {
    fontSize: 16,
    color: "#000",
    opacity: 0.7,
  },

  itemFilterRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 5,
  },
  itemNameHeader: {
    fontSize: 16,
    fontWeight: "700",
    color: "#2576e0",
    marginRight: 5,
  },
  enterNameInput: {
    flex: 1,
    fontSize: 16,
    fontWeight: "500",
    color: "#000",
    opacity: 0.8,
  },
  separatorLine1: {
    height: 1,
    backgroundColor: "rgba(0, 0, 0, 0.3)",
    marginBottom: 15,
  },

  tableHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingBottom: 5,
  },
  tableHeader: {
    fontSize: 11,
    fontWeight: "500",
    color: "#000",
    opacity: 0.6,
    textAlign: "right",
  },
  dateHeader: {
    flex: 1.5,
    textAlign: "left",
  },
  saleQtyHeader: { flex: 1 },
  purchaseQtyHeader: { flex: 1.5 },
  adjustQtyHeader: { flex: 1.2 },
  closingQtyHeader: { flex: 1.5 },
  separatorLine2: {
    height: 1,
    backgroundColor: "rgba(0, 0, 0, 0.1)",
    marginBottom: 10,
  },

  totalBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
    backgroundColor: "#fff",
    borderTopWidth: 1,
    borderTopColor: "#eee",
    elevation: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 5,
  },
  totalLabel: {
    fontSize: 20,
    fontWeight: "600",
    color: "#000",
  },
  totalAmount: {
    fontSize: 20,
    color: "#028a06",
    fontWeight: "700",
  },
  totalDetails: {
    flex: 1,
    alignItems: 'flex-end',
  },
  totalText: {
    fontSize: 14,
    color: "#333",
    fontWeight: "500",
  },
  tableRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  tableCell: {
    fontSize: 12,
    color: "#000",
    opacity: 0.8,
    textAlign: "right",
  },
  dateCell: {
    flex: 1.5,
    textAlign: "left",
  },
  saleQtyCell: { flex: 1 },
  purchaseQtyCell: { flex: 1.5 },
  adjustQtyCell: { flex: 1.2 },
  closingQtyCell: { flex: 1.5 },
  loadingContainer: {
    padding: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#666',
  },
  emptyContainer: {
    padding: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    fontSize: 16,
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

  // Dropdown styles
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.3)",
    justifyContent: "center",
    alignItems: "center",
  },
  dropdownContainer: {
    width: 200,
    backgroundColor: "#fff",
    borderRadius: 8,
    paddingVertical: 8,
    elevation: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
  },
  dropdownOption: {
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  dropdownOptionText: {
    fontSize: 16,
    color: "#333",
  },
  dropdownOptionSelected: {
    fontWeight: "700",
    color: "#2576E0",
  },
});

export default ItemDetailsReport;
