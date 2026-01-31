import React, { useState, useEffect, useMemo } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Modal,
  FlatList,
  Platform,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import DateTimePicker from "@react-native-community/datetimepicker";
import { WebView } from "react-native-webview";
import { useRouter, useLocalSearchParams } from "expo-router";
import { setItemSaveCallback, clearItemSaveCallback } from "./hooks/itemCallbackStore";
import * as Print from "expo-print";
import { SaleItem, useInvoiceCalculations } from "./hooks/useInvoiceCalculations";
import { useInvoiceCreation } from "./hooks/useInvoiceCreation";
import { useCustomerValidation } from "./hooks/useCustomerValidation";
import { useUserData } from "./hooks/useUserData";
import { buildInvoiceHtml } from "./utils/invoiceHtmlBuilder";
import { sharePDF } from "./utils/pdfUtils";
import { formatDate, toLocalDateString, formatAmount, parseCurrency, toTaxPercent } from "./utils/invoiceUtils";
import { indianStates } from "./utils/indianStates";
import { useAppAlert } from "@/components/App_Components/AppAlertProvider";

export default function DuplicateCredit() {
  const { showAlert } = useAppAlert();
  const router = useRouter();
  const params = useLocalSearchParams<{ 
    customerName?: string; 
    customerPhone?: string; 
    customerEmail?: string;
    supplierId?: string;
  }>();

  const [paymentMode, setPaymentMode] = useState<"Credit" | "Cash">("Credit");
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);
  const [invoiceNo, setInvoiceNo] = useState("Auto");
  const [newInvoiceNo, setNewInvoiceNo] = useState("");
  const [showStateModal, setShowStateModal] = useState(false);
  const [selectedState, setSelectedState] = useState("Select State");
  const [showCalendar, setShowCalendar] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [items, setItems] = useState<SaleItem[]>([]);
  const [autoFillReceived, setAutoFillReceived] = useState(false);
  const [customerName, setCustomerName] = useState(params.customerName || "");
  const [customerPhone, setCustomerPhone] = useState(params.customerPhone || "");
  const [customerEmail, setCustomerEmail] = useState(params.customerEmail || "");
  const [receivedAmount, setReceivedAmount] = useState("");
  const [showInvoicePreview, setShowInvoicePreview] = useState(false);
  const [description, setDescription] = useState("");
  const [supplyState, setSupplyState] = useState("");

  const { businessName, businessEmail, userId } = useUserData();
  const { nameError, phoneError, emailError, validateCustomer, clearErrors } = useCustomerValidation();
  const { createInvoiceData, isSaving: isSavingInvoice } = useInvoiceCreation();
  const calculations = useInvoiceCalculations(items, "0", receivedAmount);
  
  const totalAmount = useMemo(() => calculations.grandTotal.toFixed(2), [calculations.grandTotal]);
  const balanceDue = useMemo(() => {
    if (paymentMode === "Credit") {
      return Math.abs(calculations.balanceDue).toFixed(2);
    }
    return totalAmount;
  }, [paymentMode, calculations.balanceDue, totalAmount]);

  // Add item from another screen
  const handleAddItem = () => {
    setItemSaveCallback((item: SaleItem) => {
      setItems(prev => [...prev, item]);
    });
    router.push("/Invoice/addItems");
  };

  // Listen for when returning from AddItemToSale
  useEffect(() => {
    return () => {
      clearItemSaveCallback();
    };
  }, []);

  const removeItem = (index: number) => {
    const newItems = items.filter((_, i) => i !== index);
    setItems(newItems);
  };

  const handleAmountChange = (value: string) => {
    setReceivedAmount(formatAmount(value));
  };

  const handleStateSelect = (state: string) => {
    setSelectedState(state);
    setSupplyState(state);
    setShowStateModal(false);
  };

  const handleDatePickerChange = (event: any, selected?: Date) => {
    if (Platform.OS === 'android') setShowCalendar(false);
    if (event?.type === 'dismissed') return;
    if (selected) setSelectedDate(selected);
  };

  // Helper function to share PDF via WhatsApp with customer phone number
 
  

  // Date formatting helpers and create-invoice handler
  const formatDate = (d: Date) => {
    const dd = String(d.getDate()).padStart(2, "0");
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const yyyy = d.getFullYear();
    return `${dd}/${mm}/${yyyy}`;
  };

  const toLocalDateString = (d: Date) => d.toISOString().slice(0, 10); // yyyy-MM-dd

  // Basic validators
  const validateName = (name: string) => name.trim().length > 0;
  const validatePhone = (phone: string) => /^\d{10,}$/.test(phone); // digits only, min length 10
  const validateEmail = (email: string) => {
    if (!email) return true; // optional
    // very light email check
    return /.+@.+\..+/.test(email);
  };

  const saveInvoiceData = async (showSuccessAlert = true) => {
    if (items.length === 0) {
      showAlert({
        type: 'error',
        title: 'Add items',
        message: 'Please add at least one item to create an invoice.',
      });
      return null;
    }

    if (!validateCustomer({ name: customerName, phone: customerPhone, email: customerEmail }, paymentMode, paymentMode === "Cash")) {
      return null;
    }

    const result = await createInvoiceData({
      date: toLocalDateString(selectedDate),
      customerName: customerName || undefined,
      customerPhone: customerPhone || undefined,
      customerEmail: customerEmail || undefined,
      status: paymentMode.toUpperCase(),
      paidAmount: paymentMode === "Credit" ? parseCurrency(receivedAmount || "0") : undefined,
      totalAmount: calculations.subtotal,
      taxAmount: calculations.taxAmount,
      grandTotal: calculations.grandTotal,
      items: items.map((it) => ({
        itemId: it.itemId ?? undefined,
        itemName: it.itemName,
        hsnCode: it.hsnCode,
        // Send taxType so backend can apply correct GST formula
        taxType: it.taxType || "TAX_EXCLUSIVE",
        quantity: parseCurrency(it.quantity || "0"),
        unitPrice: parseCurrency(it.rate || "0"),
        taxRate: parseCurrency(it.taxRate || "0"),
      })),
      description: description,
      supplyState: supplyState || selectedState !== "Select State" ? selectedState : undefined,
    }, {
      userId: userId?.toString() || "1",
    });

    if (result?.success && result.invoice) {
      setInvoiceNo(result.invoice.invoiceNumber || "");
      if (showSuccessAlert) {
        showAlert({
          type: 'success',
          title: 'Sale created',
          message: `Sale #${result.invoice.invoiceNumber || ""} created successfully.`,
        });
      }
      return result.invoice;
    }
    return null;
  };

  const handleCreateInvoice = async () => {
    const created = await saveInvoiceData(true);
    if (created) {
      router.push("/User-pages/HomePage");
      setItems([]);
      setReceivedAmount("");
      setCustomerName("");
      setCustomerPhone("");
      setCustomerEmail("");
      setShowInvoicePreview(false);
      clearErrors();
    }
  };

  const [showPrintOptions, setShowPrintOptions] = useState(false);
  const openPrintOptions = () => {
    if (items.length === 0) {
      showAlert({
        type: 'error',
        title: 'Add items',
        message: 'Please add at least one item to generate invoice.',
      });
      return;
    }
    setShowInvoicePreview(true);
  };

  const invoiceHtml = useMemo(() => buildInvoiceHtml({
    items,
    invoiceNo,
    selectedDate,
    customerName,
    customerPhone,
    customerEmail,
    businessName,
    businessEmail,
    paymentMode,
    receivedAmount,
    balanceDue,
    totalAmount,
  }), [items, invoiceNo, selectedDate, customerName, customerPhone, customerEmail, businessName, businessEmail, paymentMode, receivedAmount, balanceDue, totalAmount]);


  return (
    <View style={styles.container}>
      {/* Header */}
      <SafeAreaView style={styles.headerSafeArea} edges={["top"]}>
        <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#1a1a1a" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Sale</Text>
        <View style={styles.toggle}>
          <TouchableOpacity
            style={[styles.toggleBtn, paymentMode === "Credit" && styles.activeToggle]}
            onPress={() => setPaymentMode("Credit")}
          >
            <Text
              style={[styles.toggleText, paymentMode === "Credit" && styles.activeToggleText]}
            >
              Credit
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.toggleBtn, paymentMode === "Cash" && styles.activeToggle]}
            onPress={() => setPaymentMode("Cash")}
          >
            <Text
              style={[styles.toggleText, paymentMode === "Cash" && styles.activeToggleText]}
            >
              Cash
            </Text>
          </TouchableOpacity>
        </View>
        {/* <Ionicons name="settings-outline" size={22} color="#1a1a1a" /> */}
        </View>
      </SafeAreaView>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.content}>
          {/* Customer & Invoice Info */}
          <View style={styles.card}>
            <View style={styles.row}>
              <View style={styles.inputBox}>
                <Text style={styles.label}>Invoice No.</Text>
                <Text style={styles.value}>{invoiceNo}</Text>
              </View>

              <TouchableOpacity style={styles.inputBox} onPress={() => setShowCalendar(true)}>
                <Text style={styles.label}>Date</Text>
                <Text style={styles.value}>{formatDate(selectedDate)}</Text>
              </TouchableOpacity>
            </View>

            {/* <Text style={styles.label}>User ID</Text>
            <TextInput
              style={styles.input}
              placeholder="User ID"
              value={userIdStr}
              onChangeText={setUserIdStr}
              keyboardType="numeric"
            /> */}

            <Text style={styles.label}>Customer Name (required for Credit)</Text>
            <TextInput
              style={[styles.input, nameError ? styles.inputError : null]}
              placeholder="Customer Name"
              value={customerName}
              onChangeText={(v) => {
                setCustomerName(v);
                clearErrors();
              }}
            />
            {nameError ? <Text style={styles.errorText}>{nameError}</Text> : null}
            <TextInput
              style={[styles.input, phoneError ? styles.inputError : null]}
              placeholder="Phone Number"
              value={customerPhone}
              onChangeText={(v) => {
                const onlyDigits = v.replace(/[^0-9]/g, "");
                const limitedDigits = onlyDigits.slice(0, 10);
                setCustomerPhone(limitedDigits);
                clearErrors();
              }}
              keyboardType="phone-pad"
            />
            {phoneError ? <Text style={styles.errorText}>{phoneError}</Text> : null}

            <TextInput
              style={[styles.input, emailError ? styles.inputError : null]}
              placeholder="Email (optional)"
              keyboardType="email-address"
              autoCapitalize="none"
              value={customerEmail}
              onChangeText={(v) => {
                setCustomerEmail(v);
                clearErrors();
              }}
            />
            {emailError ? <Text style={styles.errorText}>{emailError}</Text> : null}

            <TouchableOpacity style={styles.addItems} onPress={handleAddItem}>
              <Ionicons name="add-circle-outline" size={18} color="#2576e0" />
              <Text style={styles.addItemsText}>Add Items</Text>
            </TouchableOpacity>

            {/* Items Table */}
            {items.length > 0 && (
              <View style={styles.tableContainer}>
                <View style={styles.tableHeader}>
                  <Text style={[styles.tableHeaderText, { flex: 2 }]}>Item</Text>
                  <Text style={[styles.tableHeaderText, { flex: 1, textAlign: "center" }]}>Qty</Text>
                  <Text style={[styles.tableHeaderText, { flex: 1, textAlign: "right" }]}>Rate</Text>
                  <Text style={[styles.tableHeaderText, { flex: 1, textAlign: "right" }]}>Amount</Text>
                  <View style={{ width: 30 }} />
                </View>

                {items.map((item, index) => {
                  const itemTotal = (parseFloat(item.quantity) * parseFloat(item.rate)).toFixed(2);
                  return (
                    <View key={index} style={styles.tableRow}>
                      <Text style={[styles.tableCell, { flex: 2 }]} numberOfLines={1}>
                        {item.itemName}
                      </Text>
                      <Text style={[styles.tableCell, { flex: 1, textAlign: "center" }]}>
                        {item.quantity} {item.unit}
                      </Text>
                      <Text style={[styles.tableCell, { flex: 1, textAlign: "right" }]}>
                        ₹{parseFloat(item.rate).toFixed(2)}
                      </Text>
                      <Text style={[styles.tableCell, { flex: 1, textAlign: "right", fontWeight: "bold" }]}>
                        ₹{itemTotal}
                      </Text>
                      <TouchableOpacity style={styles.removeButton} onPress={() => removeItem(index)}>
                        <Ionicons name="close-circle" size={20} color="#ff4444" />
                      </TouchableOpacity>
                    </View>
                  );
                })}

                <View style={styles.tableFooter}>
                  <Text style={styles.totalText}>Total</Text>
                  <Text style={styles.totalAmount}>₹{totalAmount}</Text>
                </View>
              </View>
            )}
          </View>

          {/* Amount Section */}
          {items.length > 0 && (
            <View style={[styles.card, { backgroundColor: "#f0f8ff" }]}>
              <View style={styles.amountInputContainer}>
                <Text style={styles.label}>Total Amount</Text>
                <TextInput
                  style={[styles.input, styles.amountInput]}
                  value={totalAmount}
                  editable={false}
                  keyboardType="decimal-pad"
                  placeholder="0.00"
                  placeholderTextColor="#999"
                />
              </View>

              {paymentMode === "Credit" && (
                <>
                  <View style={[styles.amountInputContainer]}>
                    {/* Auto-fill Checkbox */}
                    <TouchableOpacity
                      style={[styles.checkbox, autoFillReceived && styles.checkboxActive]}
                      onPress={() => {
                        const newState = !autoFillReceived;
                        setAutoFillReceived(newState);
                        if (newState) {
                          setReceivedAmount(totalAmount);
                        } else {
                          setReceivedAmount("");
                        }
                      }}
                    >
                      {autoFillReceived && <MaterialIcons name="check" size={16} color="#fff" />}
                    </TouchableOpacity>
                    <Text style={{ marginRight: 120, fontSize: 14 }}>Received</Text>

                    <TextInput
                      style={[styles.input, styles.amountInput]}
                      value={receivedAmount}
                      onChangeText={handleAmountChange}
                      keyboardType="decimal-pad"
                      placeholder="0.00"
                      placeholderTextColor="#999"
                    />
                  </View>

                  <View
                    style={[
                      styles.rowBetween,
                      { marginTop: 8, paddingTop: 8, borderTopWidth: 1, borderTopColor: "#d0e8ff" },
                    ]}
                  >
                    <Text style={[styles.label, { color: parseFloat(balanceDue) > 0 ? "#028a06" : "#d32f2f" }]}>
                      Balance Due
                    </Text>
                    <Text style={[styles.value, { color: parseFloat(balanceDue) > 0 ? "#028a06" : "#d32f2f" }]}>
                      ₹ {Math.abs(parseFloat(balanceDue)).toFixed(2)}
                    </Text>
                  </View>
                </>
              )}
            </View>
          )}

          {/* Payment & State Section */}
          {items.length > 0 && (
            <>
              <View style={styles.card}>
                <Text style={styles.label}>Payment Type</Text>
                <Text style={styles.value}>{paymentMode}</Text>
                <TouchableOpacity>
                  <Text style={styles.link}>+ Add Payment Type</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.card}>
                <Text style={styles.label}>State of Supply</Text>
                <TouchableOpacity onPress={() => setShowStateModal(true)}>
                  <Text style={styles.value}>{selectedState}</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.card}>
                <Text style={styles.label}>Description</Text>
                <TextInput style={styles.textArea} 
                placeholder="Add Note" 
                value={description}
                onChangeText={setDescription}
                />
                <TouchableOpacity style={styles.uploadBox}>
                  <Ionicons name="document-text-outline" size={20} color="gray" />
                  <Text style={styles.uploadText}>Add Document</Text>
                </TouchableOpacity>
                <Text style={styles.helperText}>Internet is required to upload</Text>
              </View>

              <View style={styles.footer}>
                <TouchableOpacity style={styles.btnSecondary} onPress={handleCreateInvoice}>
                  <Text style={styles.btnText}>Save & New</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.btnPrimary} onPress={openPrintOptions}>
                  <Text style={styles.btnTextWhite}>Generate Invoice</Text>
                </TouchableOpacity>
              </View>

              {/* Invoice Preview Section */}
              {showInvoicePreview && (
                <View style={styles.previewContainer}>
                  <View style={styles.previewHeader}>
                    <Text style={styles.previewTitle}>Invoice Preview</Text>
                    <TouchableOpacity onPress={() => setShowInvoicePreview(false)}>
                      <Ionicons name="close-circle" size={24} color="#c6040a" />
                    </TouchableOpacity>
                  </View>
                  
                  <View style={styles.previewScrollView}>
                    <WebView
                      source={{ html: invoiceHtml }}
                      style={styles.webView}
                      scrollEnabled={true}
                      showsVerticalScrollIndicator={true}
                      showsHorizontalScrollIndicator={false}
                      originWhitelist={['*']}
                      scalesPageToFit={true}
                      bounces={false}
                      nestedScrollEnabled={true}
                    />
                  </View>

                  <View style={styles.previewActions}>
                    <TouchableOpacity 
                      style={[styles.previewButton, styles.pdfButton, isSavingInvoice && styles.previewButtonDisabled]} 
                      disabled={isSavingInvoice}
                      onPress={async () => {
                        try {
                          // Save invoice first if not already saved
                          if (!invoiceNo || invoiceNo === "Auto") {
                            const saved = await saveInvoiceData(false);
                            if (!saved) {
                              showAlert({
                                type: 'error',
                                title: 'Error',
                                message: 'Please save the invoice first before sharing PDF.',
                              });
                              return;
                            }
                          }
                          
                          const file = await Print.printToFileAsync({
                            html: invoiceHtml,
                          });
                          // Share via WhatsApp with customer phone number
                          await sharePDF(file.uri, showAlert);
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
                      {isSavingInvoice ? (
                        <ActivityIndicator color="#fff" size="small" />
                      ) : (
                        <>
                          <Ionicons name="share-outline" size={20} color="#fff" />
                          <Text style={styles.previewButtonText}>Share PDF</Text>
                        </>
                      )}
                    </TouchableOpacity>
                    
                    <TouchableOpacity 
                      style={[styles.previewButton, styles.printButton, isSavingInvoice && styles.previewButtonDisabled]} 
                      disabled={isSavingInvoice}
                      onPress={async () => {
                        try {
                          // Save invoice first if not already saved
                          if (!invoiceNo || invoiceNo === "Auto") {
                            const saved = await saveInvoiceData(false);
                            if (!saved) {
                              showAlert({
                                type: 'error',
                                title: 'Error',
                                message: 'Please save the invoice first before printing.',
                              });
                              return;
                            }
                          }
                          
                          await Print.printAsync({
                            html: invoiceHtml,
                          });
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
                      {isSavingInvoice ? (
                        <ActivityIndicator color="#fff" size="small" />
                      ) : (
                        <>
                          <Ionicons name="print-outline" size={20} color="#fff" />
                          <Text style={styles.previewButtonText}>Print</Text>
                        </>
                      )}
                    </TouchableOpacity>
                  </View>
                </View>
              )}
            </>
          )}
        </View>
      </ScrollView>

      {/* Modals */}
      <Modal visible={false} transparent animationType="fade" onRequestClose={() => setShowInvoiceModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Invoice Number</Text>
            <TextInput
              style={styles.modalInput}
              value={newInvoiceNo}
              onChangeText={setNewInvoiceNo}
              placeholder="Auto-generated"
              keyboardType="numeric"
              autoFocus
            />
            <View style={styles.modalButtonContainer}>
              <TouchableOpacity style={[styles.modalButton, styles.cancelButton]} onPress={() => setShowInvoiceModal(false)}>
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.modalButton, styles.saveButton]} onPress={() => setShowInvoiceModal(false)}>
                <Text style={styles.saveButtonText}>OK</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={showStateModal} transparent animationType="slide" onRequestClose={() => setShowStateModal(false)}>
        <View style={styles.stateModalContainer}>
          <View style={styles.stateModal}>
            <FlatList
              data={indianStates}
              keyExtractor={(item) => item}
              renderItem={({ item }) => (
                <TouchableOpacity onPress={() => handleStateSelect(item)} style={styles.stateItem}>
                  <Text style={styles.stateText}>{item}</Text>
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
      </Modal>

      <Modal visible={showCalendar} transparent animationType="fade" onRequestClose={() => setShowCalendar(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <DateTimePicker
              value={selectedDate}
              mode="date"
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              onChange={handleDatePickerChange}
            />
          </View>
        </View>
      </Modal>

      <Modal visible={showPrintOptions} transparent animationType="fade" onRequestClose={() => setShowPrintOptions(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Generate Invoice</Text>
            <View style={{ flexDirection: 'row', marginTop: 8 }}>
              <TouchableOpacity style={[styles.modalButton, styles.saveButton]} onPress={async () => {
                try {
                  const file = await Print.printToFileAsync({ html: invoiceHtml });
                  await sharePDF(file.uri);
                } catch {}
                setShowPrintOptions(false);
              }}>
                <Text style={styles.saveButtonText}>PDF</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.modalButton, styles.cancelButton]} onPress={async () => {
                try {
                  await Print.printAsync({ html: invoiceHtml });
                } catch {}
                setShowPrintOptions(false);
              }}>
                <Text style={styles.cancelButtonText}>Print</Text>
              </TouchableOpacity>
            </View>
            <TouchableOpacity style={[styles.modalButton, { alignSelf: 'flex-end', marginTop: 10 }]} onPress={() => setShowPrintOptions(false)}>
              <Text style={styles.cancelButtonText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

// ... keep your styles as-is from your original code
const styles = StyleSheet.create({
  // Container
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  scroll: {
    flexGrow: 1,
    padding: 15,
  },
  content: {
    flex: 1,
  },

  // Header
  headerSafeArea: {
    backgroundColor: '#fff',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#000',
  },

  // Toggle
  toggle: {
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: '#fff',
  },
  toggleBtn: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    backgroundColor: 'white',
  },
  activeToggle: {
    backgroundColor: '#c6040a',
  },
  toggleText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#444',
  },
  activeToggleText: {
    color: 'white',
  },

  // Card
  card: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginTop: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 3,
  },

  // Row
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },

  // Labels and values
  label: {
    fontSize: 14,
    color: '#333',
    fontWeight: '500',
  },
  value: {
    fontSize: 16,
    fontWeight: 'bold',
    marginTop: 4,
  },

  // Inputs
  inputBox: {
    flex: 1,
    marginRight: 12,
    marginBottom: 4,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    backgroundColor: '#fff',
  },
  input: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginTop: 6,
    fontSize: 16,
    backgroundColor: '#fff',
  },
  inputError: {
    borderColor: '#c6040a',
  },
  errorText: {
    color: '#c6040a',
    fontSize: 12,
    marginTop: 4,
  },
  textArea: {
    height: 80,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    padding: 10,
    marginTop: 6,
    textAlignVertical: 'top',
    backgroundColor: '#fff',
  },

  // Table
  tableContainer: {
    marginTop: 16,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    overflow: 'hidden',
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#f5f5f5',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  tableHeaderText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#555',
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
    backgroundColor: '#fff',
  },
  tableCell: {
    fontSize: 14,
    color: '#333',
  },
  removeButton: {
    padding: 4,
    marginLeft: 4,
  },
  tableFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#f9f9f9',
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
  },
  totalText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  totalAmount: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#c6040a',
  },

  // Add items
  addItems: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
  },
  addItemsText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#c6040a',
    marginLeft: 6,
  },

  // Amount inputs
  amountInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  amountInput: {
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    paddingVertical: 6,
    paddingHorizontal: 10,
    width: 120,
    backgroundColor: '#fff',
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  // Checkbox for auto-fill
  checkbox: {
    width: 20,
    height: 20,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 4,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxActive: {
    backgroundColor: '#c6040a',
    borderColor: '#c6040a',
  },

  // Upload box
  uploadBox: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
  },
  uploadText: {
    marginLeft: 6,
    color: 'gray',
    fontSize: 14,
  },
  helperText: {
    fontSize: 12,
    color: '#999',
    marginTop: 6,
  },

  // Footer buttons
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 20,
  },
  btnPrimary: {
    flex: 1,
    backgroundColor: '#c6040a',
    paddingVertical: 12,
    borderRadius: 8,
    marginLeft: 10,
    alignItems: 'center',
    shadowColor: '#c6040a',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 3,
  },
  btnSecondary: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#c6040a',
    paddingVertical: 12,
    borderRadius: 8,
    marginRight: 10,
    alignItems: 'center',
  },
  btnText: {
    color: '#c6040a',
    fontWeight: '600',
    fontSize: 16,
  },
  btnTextWhite: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 16,
  },
  link: {
    color: '#c6040a',
    marginTop: 8,
    fontWeight: '600',
  },

  // Modals
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    width: '100%',
    backgroundColor: 'white',
    borderRadius: 10,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  modalInput: {
    borderWidth: 1,
    borderColor: '#ccc',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
    marginBottom: 20,
  },
  modalButtonContainer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  modalButton: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 6,
    marginLeft: 10,
  },
  cancelButton: {
    backgroundColor: '#ddd',
  },
  saveButton: {
    backgroundColor: '#c6040a',
  },
  cancelButtonText: {
    color: '#555',
  },
  saveButtonText: {
    color: '#fff',
    fontWeight: 'bold',
  },

  // State modal
  stateModalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.3)',
    justifyContent: 'center',
  },
  stateModal: {
    backgroundColor: '#fff',
    marginHorizontal: 40,
    borderRadius: 10,
    maxHeight: '70%',
    paddingVertical: 10,
  },
  stateItem: {
    padding: 12,
    borderBottomColor: '#ddd',
    borderBottomWidth: 1,
  },
  stateText: {
    fontSize: 16,
  },
  // Preview styles
  previewContainer: {
    backgroundColor: '#fff',
    borderRadius: 12,
    marginTop: 20,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  previewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  previewTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1a1a1a',
  },
  previewScrollView: {
    height: 600,
    backgroundColor: '#f9f9f9',
    borderRadius: 8,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    overflow: 'hidden',
  },
  previewContent: {
    padding: 8,
  },
  webView: {
    backgroundColor: 'transparent',
    width: '100%',
    minHeight: 500,
  },
  previewActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 12,
  },
  previewButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 8,
    gap: 8,
  },
  pdfButton: {
    backgroundColor: '#2576e0',
  },
  printButton: {
    backgroundColor: '#c6040a',
  },
  previewButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  previewButtonDisabled: {
    opacity: 0.6,
  },
});