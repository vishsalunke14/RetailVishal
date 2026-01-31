import * as React from "react";
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Modal,
  Platform,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { WebView } from "react-native-webview";
import { router } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import DateTimePicker from "@react-native-community/datetimepicker";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import Footer from "../../../components/App_Components/Footer";
import { getUserData, type UserData } from "../../../utils/auth";
import { getSalesByUser, type SaleData } from "../../../services/salesStorage";
import WalletHeader from "./components/WalletHeader";
import SalesListItem from "./components/SalesListItem";
import { useAppAlert } from "@/components/App_Components/AppAlertProvider";

type FilterType = "all" | "today" | "week" | "month" | "custom";

const AllSales: React.FC = () => {
  const { showAlert } = useAppAlert();
  const [userData, setUserData] = React.useState<UserData | null>(null);
  const [salesData, setSalesData] = React.useState<SaleData[]>([]);
  const [filteredSales, setFilteredSales] = React.useState<SaleData[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [activeFilter, setActiveFilter] = React.useState<FilterType>("all");
  const [showFilterModal, setShowFilterModal] = React.useState(false);
  const [showStartDatePicker, setShowStartDatePicker] = React.useState(false);
  const [showEndDatePicker, setShowEndDatePicker] = React.useState(false);
  const [startDate, setStartDate] = React.useState("");
  const [endDate, setEndDate] = React.useState("");
  const [startDateObj, setStartDateObj] = React.useState(new Date());
  const [endDateObj, setEndDateObj] = React.useState(new Date());
  const [isGeneratingPDF, setIsGeneratingPDF] = React.useState(false);
  const [showInvoicePreview, setShowInvoicePreview] = React.useState(false);
  const [selectedSale, setSelectedSale] = React.useState<SaleData | null>(null);
  const [businessName, setBusinessName] = React.useState("");
  const [businessEmail, setBusinessEmail] = React.useState("");

  React.useEffect(() => {
    const init = async () => {
      const ud = await getUserData();
      setUserData(ud || null);

      if (ud?.id) {
        const sales = await getSalesByUser(ud.id.toString());
        setSalesData(sales);
        setFilteredSales(sales);
      }

      // Load business info
      setBusinessName(ud?.username || "Retail Billing");
      setBusinessEmail(ud?.email || "");

      setLoading(false);
    };
    init();
  }, []);

  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      });
    } catch {
      return dateString;
    }
  };

  const parseCurrency = (value: string): number => {
    const cleaned = value.replace(/[₹,\s]/g, "");
    const num = parseFloat(cleaned);
    return isNaN(num) ? 0 : num;
  };

  const toTaxPercent = (tax: string): number => {
    const cleaned = tax.replace(/[%\s]/g, "");
    const num = parseFloat(cleaned);
    return isNaN(num) ? 0 : num;
  };

  const buildInvoiceHtml = (sale: SaleData): string => {
    const rows = sale.items
      .map((it) => {
        const qty = parseCurrency(it.quantity || "0");
        const rate = parseCurrency(it.rate || "0");
        const taxPercent = toTaxPercent(it.tax || "0");
        const itemSubtotal = qty * rate;
        const itemTaxAmount = (itemSubtotal * taxPercent) / 100;
        const itemTotal = itemSubtotal + itemTaxAmount;
        
        return `
        <tr>
          <td style="padding: 2px 0;">
            <div style="font-weight: bold;">${it.itemName}</div>
            <div style="font-size: 10px; color: #666;">${qty} ${it.unit || "pcs"} × ₹${rate.toFixed(2)}${taxPercent > 0 ? ` + ${taxPercent}%` : ''}</div>
          </td>
          <td style="text-align: right; padding: 2px 0; font-weight: bold;">₹${itemTotal.toFixed(2)}</td>
        </tr>`;
      })
      .join("");

    const received = sale.paymentMode === "Credit" ? (sale.receivedAmount || "0") : "0";
    const balance = sale.paymentMode === "Credit" ? (sale.balanceDue || "0") : sale.totalAmount;
    
    // Calculate totals
    let totalTaxAmount = 0;
    sale.items.forEach(item => {
      const quantity = parseCurrency(item.quantity || "0");
      const rate = parseCurrency(item.rate || "0");
      const taxPercent = toTaxPercent(item.tax || "0");
      const itemSubtotal = quantity * rate;
      const itemTaxAmount = (itemSubtotal * taxPercent) / 100;
      totalTaxAmount += itemTaxAmount;
    });
    const subtotal = parseCurrency(sale.totalAmount);
    const grandTotal = subtotal + totalTaxAmount;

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
            <span>Invoice #: ${sale.invoiceNumber || "-"}</span>
            <span>Date: ${formatDate(sale.date)}</span>
          </div>
        </div>
        <div class="divider"></div>
        <div class="section">
          <div class="section-title">Bill To:</div>
          <div style="font-size: 11px;">${sale.customerName || "Cash Sale"}</div>
          ${sale.customerPhone ? `<div style="font-size: 10px; color: #666;">Ph: ${sale.customerPhone}</div>` : ''}
          ${sale.customerEmail ? `<div style="font-size: 10px; color: #666;">${sale.customerEmail}</div>` : ''}
        </div>
        <div class="divider"></div>
        <table>
          <thead>
            <tr>
              <td style="font-weight: bold; border-bottom: 2px solid #000;">Item</td>
              <td style="text-align: right; font-weight: bold; border-bottom: 2px solid #000;">Amount</td>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
        <div class="totals">
          <div class="total-row">
            <span>Subtotal:</span>
            <span>₹${subtotal.toFixed(2)}</span>
          </div>
          ${totalTaxAmount > 0 ? `
          <div class="total-row">
            <span>Tax:</span>
            <span>₹${totalTaxAmount.toFixed(2)}</span>
          </div>
          ` : ''}
          <div class="total-row final">
            <span>Total:</span>
            <span>₹${grandTotal.toFixed(2)}</span>
          </div>
        </div>
        <div class="payment-info">
          ${sale.paymentMode === "Credit" ? `
          <div class="payment-row">
            <span>Received:</span>
            <span>₹${parseCurrency(received).toFixed(2)}</span>
          </div>
          <div class="payment-row" style="font-weight: bold;">
            <span>Balance:</span>
            <span>₹${Math.abs(parseCurrency(balance)).toFixed(2)}</span>
          </div>
          ` : `
          <div class="payment-row" style="font-weight: bold;">
            <span>Payment Mode:</span>
            <span>CASH</span>
          </div>
          `}
        </div>
        <div class="footer">
          <div style="margin-bottom: 4px;">Thank you for your business!</div>
          <div>${new Date().toLocaleString()}</div>
        </div>
      </body>
    </html>`;
  };

  const handleSalePress = (sale: SaleData) => {
    setSelectedSale(sale);
    setShowInvoicePreview(true);
  };

  const getTodayDate = () => {
    const today = new Date();
    return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(
      2,
      "0"
    )}-${String(today.getDate()).padStart(2, "0")}`;
  };

  const getWeekStartDate = () => {
    const today = new Date();
    const dayOfWeek = today.getDay();
    const diff = today.getDate() - dayOfWeek;
    const weekStart = new Date(today.setDate(diff));
    return `${weekStart.getFullYear()}-${String(weekStart.getMonth() + 1).padStart(
      2,
      "0"
    )}-${String(weekStart.getDate()).padStart(2, "0")}`;
  };

  const getMonthStartDate = () => {
    const today = new Date();
    return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(
      2,
      "0"
    )}-01`;
  };

  const parseDate = (dateString: string): Date => {
    const parts = dateString.split(/[-/]/);
    if (parts.length === 3) {
      return new Date(
        parseInt(parts[0]),
        parseInt(parts[1]) - 1,
        parseInt(parts[2])
      );
    }
    return new Date(dateString);
  };

  const isDateInRange = (dateString: string, start: string, end: string) => {
    try {
      const saleDate = parseDate(dateString);
      const startDateObj = parseDate(start);
      const endDateObj = parseDate(end);
      return saleDate >= startDateObj && saleDate <= endDateObj;
    } catch {
      return false;
    }
  };

  const applyFilter = (filter: FilterType) => {
    setActiveFilter(filter);
    let filtered: SaleData[] = [];

    const today = getTodayDate();

    switch (filter) {
      case "all":
        filtered = salesData;
        break;
      case "today":
        filtered = salesData.filter((sale) => sale.date === today);
        break;
      case "week":
        const weekStart = getWeekStartDate();
        filtered = salesData.filter((sale) => sale.date >= weekStart);
        break;
      case "month":
        const monthStart = getMonthStartDate();
        filtered = salesData.filter((sale) => sale.date >= monthStart);
        break;
      case "custom":
        if (startDate && endDate) {
          filtered = salesData.filter((sale) =>
            isDateInRange(sale.date, startDate, endDate)
          );
        } else {
          filtered = salesData;
        }
        break;
    }

    // Sort by date (newest first)
    filtered.sort((a, b) => {
      const dateA = parseDate(a.date);
      const dateB = parseDate(b.date);
      return dateB.getTime() - dateA.getTime();
    });

    setFilteredSales(filtered);
  };

  React.useEffect(() => {
    applyFilter(activeFilter);
  }, [salesData, activeFilter, startDate, endDate]);

  const handleFilterPress = (filter: FilterType) => {
    if (filter === "custom") {
      setShowFilterModal(true);
    } else {
      applyFilter(filter);
      setShowFilterModal(false);
    }
  };

  const handleApplyCustomFilter = () => {
    if (startDate && endDate) {
      applyFilter("custom");
      setShowFilterModal(false);
    }
  };

  const handleClearFilter = () => {
    setStartDate("");
    setEndDate("");
    setStartDateObj(new Date());
    setEndDateObj(new Date());
    applyFilter("all");
    setShowFilterModal(false);
  };

  const formatDateForInput = (date: Date): string => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  const handleStartDateChange = (event: any, selectedDate?: Date) => {
    const currentDate = selectedDate || startDateObj;
    setStartDateObj(currentDate);
    
    if (Platform.OS === "android") {
      setShowStartDatePicker(false);
      if (event.type === "set" && selectedDate) {
        const formattedDate = formatDateForInput(selectedDate);
        setStartDate(formattedDate);
      }
    } else {
      // iOS - keep picker open and update date
      const formattedDate = formatDateForInput(currentDate);
      setStartDate(formattedDate);
    }
  };

  const handleEndDateChange = (event: any, selectedDate?: Date) => {
    const currentDate = selectedDate || endDateObj;
    setEndDateObj(currentDate);
    
    if (Platform.OS === "android") {
      setShowEndDatePicker(false);
      if (event.type === "set" && selectedDate) {
        const formattedDate = formatDateForInput(selectedDate);
        setEndDate(formattedDate);
      }
    } else {
      // iOS - keep picker open and update date
      const formattedDate = formatDateForInput(currentDate);
      setEndDate(formattedDate);
    }
  };

  const getFilterLabel = () => {
    switch (activeFilter) {
      case "today":
        return "Today";
      case "week":
        return "This Week";
      case "month":
        return "This Month";
      case "custom":
        return startDate && endDate
          ? `${formatDate(startDate)} - ${formatDate(endDate)}`
          : "Custom";
      default:
        return "All Sales";
    }
  };

  const totalRevenue = filteredSales.reduce(
    (sum, sale) => sum + parseFloat(sale.totalAmount || "0"),
    0
  );

  const generatePDF = async () => {
    try {
      setIsGeneratingPDF(true);
      const currentDate = new Date().toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "long",
        year: "numeric",
      });
      const currentTime = new Date().toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
      });

      // Create HTML content for PDF
      const htmlContent = `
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
              border-bottom: 3px solid #c6040a;
              padding-bottom: 15px;
            }
            .header h1 {
              margin: 0;
              color: #c6040a;
              font-size: 28px;
              font-weight: bold;
            }
            .header p {
              margin: 5px 0;
              color: #666;
              font-size: 12px;
            }
            .summary {
              display: flex;
              justify-content: space-around;
              margin: 20px 0;
              padding: 15px;
              background-color: #f5f5f5;
              border-radius: 8px;
              border: 1px solid #e0e0e0;
            }
            .summary-item {
              text-align: center;
            }
            .summary-label {
              font-size: 12px;
              color: #666;
              margin-bottom: 5px;
              font-weight: 500;
            }
            .summary-value {
              font-size: 18px;
              font-weight: bold;
              color: #c6040a;
            }
            .filter-info {
              margin: 15px 0;
              padding: 12px;
              background-color: #FFF5F5;
              border-radius: 8px;
              border-left: 4px solid #c6040a;
              font-size: 12px;
            }
            .filter-info strong {
              color: #c6040a;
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
              padding: 10px;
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
            tbody tr:hover {
              background-color: #f5f5f5;
            }
            .payment-mode {
              padding: 4px 8px;
              border-radius: 4px;
              font-size: 10px;
              font-weight: 600;
              display: inline-block;
            }
            .credit {
              background-color: #FFF4E6;
              color: #FF9800;
            }
            .cash {
              background-color: #E8F5E9;
              color: #4CAF50;
            }
            .amount {
              font-weight: bold;
              color: #28a745;
              text-align: right;
            }
            .footer {
              margin-top: 30px;
              padding-top: 15px;
              border-top: 2px solid #e0e0e0;
              text-align: center;
              font-size: 10px;
              color: #666;
            }
            .no-data {
              text-align: center;
              padding: 40px;
              color: #999;
              font-size: 14px;
            }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>Sales Report</h1>
            <p>Generated on: ${currentDate} at ${currentTime}</p>
            <p>User: ${userData?.username || "User"}</p>
          </div>
          
          <div class="summary">
            <div class="summary-item">
              <div class="summary-label">Total Sales</div>
              <div class="summary-value">${filteredSales.length}</div>
            </div>
            <div class="summary-item">
              <div class="summary-label">Total Revenue</div>
              <div class="summary-value">₹ ${totalRevenue.toFixed(2)}</div>
            </div>
          </div>

          <div class="filter-info">
            <strong>Filter Applied:</strong> ${getFilterLabel()}
            ${activeFilter === "custom" && startDate && endDate 
              ? `<br><strong>Date Range:</strong> ${formatDate(startDate)} to ${formatDate(endDate)}` 
              : ""}
          </div>

          ${filteredSales.length > 0 ? `
          <table>
            <thead>
              <tr>
                <th>S.No</th>
                <th>Customer Name</th>
                <th>Payment Mode</th>
                <th>Date</th>
                <th>Invoice No.</th>
                <th>Amount</th>
              </tr>
            </thead>
            <tbody>
              ${filteredSales.map((sale, index) => `
                <tr>
                  <td style="text-align: center;">${index + 1}</td>
                  <td>${sale.customerName || "N/A"}</td>
                  <td>
                    <span class="payment-mode ${sale.paymentMode === "Credit" ? "credit" : "cash"}">
                      ${sale.paymentMode === "Credit" ? "Credit" : "Cash"}
                    </span>
                  </td>
                  <td>${formatDate(sale.date)}</td>
                  <td>${sale.invoiceNumber || "N/A"}</td>
                  <td class="amount">₹ ${parseFloat(sale.totalAmount || "0").toFixed(2)}</td>
                </tr>
              `).join("")}
            </tbody>
            <tfoot>
              <tr style="background-color: #f5f5f5; font-weight: bold;">
                <td colspan="5" style="text-align: right; padding: 12px;">Total:</td>
                <td class="amount" style="padding: 12px;">₹ ${totalRevenue.toFixed(2)}</td>
              </tr>
            </tfoot>
          </table>
          ` : `
          <div class="no-data">
            <p>No sales found for the selected filter.</p>
          </div>
          `}

          <div class="footer">
            <p>This report contains ${filteredSales.length} sale(s) based on the applied filter.</p>
            <p>Report generated by Retail Billing System</p>
          </div>
        </body>
        </html>
      `;

      // Generate PDF
      const { uri } = await Print.printToFileAsync({
        html: htmlContent,
        base64: false,
      });

      // Share the PDF
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, {
          mimeType: "application/pdf",
          dialogTitle: "Share Sales Report PDF",
        });
      } else {
        showAlert({
          type: 'success',
          title: 'PDF Generated',
          message: `PDF has been generated successfully.\nLocation: ${uri}`,
        });
      }
    } catch (error: any) {
      console.error("Error generating PDF:", error);
      showAlert({
        type: 'error',
        title: 'Error',
        message: 'Failed to generate PDF. Please try again.',
      });
    } finally {
      setIsGeneratingPDF(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <View
          style={[
            styles.container,
            { justifyContent: "center", alignItems: "center" },
          ]}
        >
          <Text>Loading...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <WalletHeader title="All Sales" onBack={() => router.back()} />

      {/* Scrollable Content */}
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Stats Card */}
        <View style={styles.statsCard}>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{filteredSales.length}</Text>
            <Text style={styles.statLabel}>Total Sales</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>
              ₹ {totalRevenue.toFixed(0)}
            </Text>
            <Text style={styles.statLabel}>Total Revenue</Text>
          </View>
        </View>

        {/* Filter and Export Section */}
        <View style={styles.filterSection}>
          <TouchableOpacity
            style={styles.filterButton}
            onPress={() => setShowFilterModal(true)}
            activeOpacity={0.7}
          >
            <Ionicons name="filter" size={20} color="#c6040a" />
            <Text style={styles.filterButtonText}>{getFilterLabel()}</Text>
            <Ionicons name="chevron-down" size={18} color="#666" />
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.exportButton,
              (isGeneratingPDF || filteredSales.length === 0) && styles.exportButtonDisabled,
            ]}
            onPress={generatePDF}
            activeOpacity={0.7}
            disabled={isGeneratingPDF || filteredSales.length === 0}
          >
            {isGeneratingPDF ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <>
                <Ionicons name="download-outline" size={20} color="#fff" />
                <Text style={styles.exportButtonText}>Export PDF</Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        {/* Sales List */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            {activeFilter === "all" ? "All Sales" : `Sales - ${getFilterLabel()}`}
          </Text>

            {filteredSales.length > 0 ? (
              <View style={styles.itemsListContainer}>
                {filteredSales.map((sale, index) => (
                  <SalesListItem
                    key={sale.id}
                    sale={sale}
                    isFirst={index === 0}
                    formatDate={formatDate}
                    onPress={() => handleSalePress(sale)}
                  />
                ))}
              </View>
            ) : (
            <View style={styles.emptyStateCard}>
              <View style={styles.emptyIconContainer}>
                <Ionicons name="document-outline" size={48} color="#ccc" />
              </View>
              <Text style={styles.emptyStateText}>No sales found</Text>
              <Text style={styles.emptyStateSubtext}>
                {activeFilter === "all"
                  ? "Create your first sale to see it here"
                  : "Try adjusting your filters"}
              </Text>
            </View>
          )}
        </View>
      </ScrollView>

      {/* Footer */}
      <Footer />

      {/* Filter Modal */}
      <Modal
        visible={showFilterModal}
        transparent
        animationType="slide"
        onRequestClose={() => {
          setShowFilterModal(false);
          setShowStartDatePicker(false);
          setShowEndDatePicker(false);
        }}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Filter Sales</Text>
              <TouchableOpacity
                onPress={() => {
                  setShowFilterModal(false);
                  setShowStartDatePicker(false);
                  setShowEndDatePicker(false);
                }}
                style={styles.closeButton}
              >
                <Ionicons name="close" size={24} color="#666" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.filterOptions}>
              <TouchableOpacity
                style={[
                  styles.filterOption,
                  activeFilter === "all" && styles.activeFilterOption,
                ]}
                onPress={() => handleFilterPress("all")}
              >
                <Text
                  style={[
                    styles.filterOptionText,
                    activeFilter === "all" &&
                      styles.activeFilterOptionText,
                  ]}
                >
                  All Sales
                </Text>
                {activeFilter === "all" && (
                  <Ionicons name="checkmark" size={20} color="#c6040a" />
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.filterOption,
                  activeFilter === "today" && styles.activeFilterOption,
                ]}
                onPress={() => handleFilterPress("today")}
              >
                <Text
                  style={[
                    styles.filterOptionText,
                    activeFilter === "today" &&
                      styles.activeFilterOptionText,
                  ]}
                >
                  Today
                </Text>
                {activeFilter === "today" && (
                  <Ionicons name="checkmark" size={20} color="#c6040a" />
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.filterOption,
                  activeFilter === "week" && styles.activeFilterOption,
                ]}
                onPress={() => handleFilterPress("week")}
              >
                <Text
                  style={[
                    styles.filterOptionText,
                    activeFilter === "week" &&
                      styles.activeFilterOptionText,
                  ]}
                >
                  This Week
                </Text>
                {activeFilter === "week" && (
                  <Ionicons name="checkmark" size={20} color="#c6040a" />
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.filterOption,
                  activeFilter === "month" && styles.activeFilterOption,
                ]}
                onPress={() => handleFilterPress("month")}
              >
                <Text
                  style={[
                    styles.filterOptionText,
                    activeFilter === "month" &&
                      styles.activeFilterOptionText,
                  ]}
                >
                  This Month
                </Text>
                {activeFilter === "month" && (
                  <Ionicons name="checkmark" size={20} color="#c6040a" />
                )}
              </TouchableOpacity>

              <View style={styles.customDateSection}>
                <Text style={styles.customDateTitle}>Custom Date Range</Text>
                <View style={styles.dateInputContainer}>
                  <View style={styles.dateInput}>
                    <Text style={styles.dateLabel}>From Date</Text>
                    <TouchableOpacity
                      style={styles.datePickerButton}
                      onPress={() => setShowStartDatePicker(true)}
                      activeOpacity={0.7}
                    >
                      <Text
                        style={[
                          styles.datePickerButtonText,
                          !startDate && styles.datePickerPlaceholder,
                        ]}
                      >
                        {startDate
                          ? formatDate(startDate)
                          : "Select start date"}
                      </Text>
                      <Ionicons
                        name="calendar-outline"
                        size={20}
                        color="#c6040a"
                      />
                    </TouchableOpacity>
                    {showStartDatePicker && (
                      <DateTimePicker
                        value={startDateObj}
                        mode="date"
                        display={Platform.OS === "ios" ? "spinner" : "default"}
                        onChange={handleStartDateChange}
                        maximumDate={endDateObj || new Date()}
                      />
                    )}
                  </View>
                  <View style={styles.dateInput}>
                    <Text style={styles.dateLabel}>To Date</Text>
                    <TouchableOpacity
                      style={styles.datePickerButton}
                      onPress={() => setShowEndDatePicker(true)}
                      activeOpacity={0.7}
                    >
                      <Text
                        style={[
                          styles.datePickerButtonText,
                          !endDate && styles.datePickerPlaceholder,
                        ]}
                      >
                        {endDate ? formatDate(endDate) : "Select end date"}
                      </Text>
                      <Ionicons
                        name="calendar-outline"
                        size={20}
                        color="#c6040a"
                      />
                    </TouchableOpacity>
                    {showEndDatePicker && (
                      <DateTimePicker
                        value={endDateObj}
                        mode="date"
                        display={Platform.OS === "ios" ? "spinner" : "default"}
                        onChange={handleEndDateChange}
                        minimumDate={startDateObj || new Date(2020, 0, 1)}
                        maximumDate={new Date()}
                      />
                    )}
                  </View>
                </View>
                <TouchableOpacity
                  style={[
                    styles.applyButton,
                    (!startDate || !endDate) && styles.applyButtonDisabled,
                  ]}
                  onPress={handleApplyCustomFilter}
                  disabled={!startDate || !endDate}
                >
                  <Text style={styles.applyButtonText}>Apply Filter</Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                style={styles.clearButton}
                onPress={handleClearFilter}
              >
                <Text style={styles.clearButtonText}>Clear Filter</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Invoice Preview Modal */}
      <Modal
        visible={showInvoicePreview}
        transparent
        animationType="slide"
        onRequestClose={() => setShowInvoicePreview(false)}
      >
        <SafeAreaView style={styles.invoiceModalOverlay} edges={['top', 'bottom']}>
          <View style={styles.invoiceModalContent}>
            <View style={styles.invoiceModalHeader}>
              <Text style={styles.invoiceModalTitle}>Invoice Preview</Text>
              <TouchableOpacity onPress={() => setShowInvoicePreview(false)}>
                <Ionicons name="close-circle" size={24} color="#c6040a" />
              </TouchableOpacity>
            </View>
            
            {selectedSale && (
              <>
                <ScrollView 
                  style={styles.invoicePreviewScrollView}
                  contentContainerStyle={styles.invoicePreviewScrollContent}
                  showsVerticalScrollIndicator={true}
                >
                  <View style={styles.invoicePreviewContainer}>
                    <WebView
                      source={{ html: buildInvoiceHtml(selectedSale) }}
                      style={styles.invoiceWebView}
                      scrollEnabled={false}
                      showsVerticalScrollIndicator={false}
                      showsHorizontalScrollIndicator={false}
                      originWhitelist={['*']}
                      scalesPageToFit={true}
                      bounces={false}
                    />
                  </View>
                </ScrollView>

                <View style={styles.invoicePreviewActions}>
                  <TouchableOpacity 
                    style={[styles.invoicePreviewButton, styles.invoicePdfButton]} 
                    onPress={async () => {
                      try {
                        if (!selectedSale) return;
                        const html = buildInvoiceHtml(selectedSale);
                        const file = await Print.printToFileAsync({ html });
                        if (await Sharing.isAvailableAsync()) {
                          await Sharing.shareAsync(file.uri, { dialogTitle: 'Share Invoice PDF' });
                        } else {
                          showAlert({
                            type: 'error',
                            title: 'Error',
                            message: 'Sharing is not available on this device',
                          });
                        }
                      } catch (error) {
                        console.error("PDF generation error:", error);
                        showAlert({
                          type: 'error',
                          title: 'Error',
                          message: 'Failed to generate PDF',
                        });
                      }
                    }}
                  >
                    <Ionicons name="share-outline" size={20} color="#fff" />
                    <Text style={styles.invoicePreviewButtonText}>Share PDF</Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity 
                    style={[styles.invoicePreviewButton, styles.invoicePrintButton]} 
                    onPress={async () => {
                      try {
                        if (!selectedSale) return;
                        const html = buildInvoiceHtml(selectedSale);
                        await Print.printAsync({ html });
                      } catch (error) {
                        console.error("Print error:", error);
                        showAlert({
                          type: 'error',
                          title: 'Error',
                          message: 'Failed to print invoice',
                        });
                      }
                    }}
                  >
                    <Ionicons name="print-outline" size={20} color="#fff" />
                    <Text style={styles.invoicePreviewButtonText}>Print</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#d3e4f4",
  },
  scrollContent: {
    paddingBottom: 100,
  },
  statsCard: {
    flexDirection: "row",
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 20,
    marginHorizontal: 16,
    marginTop: 20,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 3,
    alignItems: "center",
  },
  statItem: {
    flex: 1,
    alignItems: "center",
  },
  statDivider: {
    width: 1,
    height: 40,
    backgroundColor: "#E0E0E0",
    marginHorizontal: 16,
  },
  statNumber: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#c6040a",
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: "#666",
    fontWeight: "500",
  },
  filterSection: {
    flexDirection: "row",
    paddingHorizontal: 16,
    marginBottom: 8,
    gap: 12,
  },
  filterButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
    borderWidth: 1,
    borderColor: "#E0E0E0",
  },
  filterButtonText: {
    flex: 1,
    marginLeft: 8,
    fontSize: 14,
    fontWeight: "600",
    color: "#000",
  },
  exportButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#c6040a",
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 16,
    shadowColor: "#c6040a",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 3,
    minWidth: 120,
    opacity: 1,
  },
  exportButtonDisabled: {
    opacity: 0.5,
  },
  exportButtonText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "600",
    marginLeft: 6,
  },
  section: {
    paddingHorizontal: 16,
    paddingTop: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#000",
    marginBottom: 16,
  },
  itemsListContainer: {
    padding: 0,
  },
  saleItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
    backgroundColor: "#fff",
    borderRadius: 12,
    marginBottom: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
    borderLeftWidth: 3,
    borderLeftColor: "#c6040a",
  },
  firstSaleItem: {
    borderLeftColor: "#28a745",
    shadowOpacity: 0.12,
    elevation: 4,
  },
  saleItemLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  saleIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  saleItemDetails: {
    flex: 1,
  },
  saleItemName: {
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 6,
    color: "#000",
  },
  saleItemMeta: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 4,
  },
  saleItemInfo: {
    fontSize: 12,
    color: "#666",
    fontWeight: "500",
  },
  saleItemDate: {
    fontSize: 12,
    color: "#999",
  },
  invoiceNumber: {
    fontSize: 11,
    color: "#999",
    marginTop: 2,
  },
  saleItemRight: {
    alignItems: "flex-end",
  },
  saleItemAmount: {
    fontSize: 18,
    fontWeight: "700",
    color: "#28a745",
    marginBottom: 2,
  },
  emptyStateCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 32,
    alignItems: "center",
    marginTop: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  emptyIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "#F8F8F8",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  emptyStateText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    marginBottom: 6,
  },
  emptyStateSubtext: {
    fontSize: 13,
    color: "#999",
    textAlign: "center",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: "#fff",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: "80%",
    paddingBottom: 20,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#F0F0F0",
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#000",
  },
  closeButton: {
    padding: 4,
  },
  filterOptions: {
    padding: 16,
  },
  filterOption: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderRadius: 10,
    marginBottom: 8,
    backgroundColor: "#F8F8F8",
  },
  activeFilterOption: {
    backgroundColor: "#FFF5F5",
    borderWidth: 1,
    borderColor: "#c6040a",
  },
  filterOptionText: {
    fontSize: 15,
    fontWeight: "500",
    color: "#333",
  },
  activeFilterOptionText: {
    color: "#c6040a",
    fontWeight: "600",
  },
  customDateSection: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: "#E0E0E0",
  },
  customDateTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#000",
    marginBottom: 12,
  },
  dateInputContainer: {
    gap: 12,
  },
  dateInput: {
    marginBottom: 12,
  },
  dateLabel: {
    fontSize: 13,
    fontWeight: "500",
    color: "#666",
    marginBottom: 6,
  },
  datePickerButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#F8F8F8",
    borderRadius: 10,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: "#E0E0E0",
  },
  datePickerButtonText: {
    fontSize: 14,
    color: "#000",
    fontWeight: "500",
    flex: 1,
  },
  datePickerPlaceholder: {
    color: "#999",
  },
  applyButton: {
    backgroundColor: "#c6040a",
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 8,
  },
  applyButtonDisabled: {
    backgroundColor: "#ccc",
  },
  applyButtonText: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "700",
  },
  clearButton: {
    backgroundColor: "#F8F8F8",
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 12,
  },
  clearButtonText: {
    color: "#666",
    fontSize: 15,
    fontWeight: "600",
  },
  // Invoice Preview Modal Styles
  invoiceModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  invoiceModalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    height: '92%',
    flexDirection: 'column',
  },
  invoiceModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  invoiceModalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1a1a1a',
  },
  invoicePreviewScrollView: {
    flex: 1,
  },
  invoicePreviewScrollContent: {
    paddingBottom: 20,
  },
  invoicePreviewContainer: {
    backgroundColor: '#f9f9f9',
    borderRadius: 8,
    margin: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    overflow: 'hidden',
    minHeight: 400,
  },
  invoiceWebView: {
    backgroundColor: 'transparent',
    width: '100%',
    minHeight: 400,
  },
  invoicePreviewActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 16,
    paddingBottom: 16,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
    backgroundColor: '#fff',
  },
  invoicePreviewButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 8,
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 3,
  },
  invoicePdfButton: {
    backgroundColor: '#2576e0',
  },
  invoicePrintButton: {
    backgroundColor: '#c6040a',
  },
  invoicePreviewButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default AllSales;

