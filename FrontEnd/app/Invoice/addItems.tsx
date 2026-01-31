import React, { useState } from "react";
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
  KeyboardAvoidingView,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { TextInput, Button, Text } from "react-native-paper";
import { Picker } from "@react-native-picker/picker";
import { useRouter } from "expo-router";
import { getItemSaveCallback } from "./hooks/itemCallbackStore";
import { Icon } from "react-native-elements";
import { useItemSuggestions } from "./hooks/useItemSuggestions";
import { useItemTotals } from "./hooks/useItemTotals";
import { useInventoryStock } from "./hooks/useInventoryStock";
import { useUserData } from "./hooks/useUserData";
import { useAppAlert } from "@/components/App_Components/AppAlertProvider";

export default function AddItemToSale() {
  const { showAlert } = useAppAlert();
  const router = useRouter();
  const [itemName, setItemName] = useState("");
  const [quantity, setQuantity] = useState("");
  const [unit, setUnit] = useState("pcs");
  const [rate, setRate] = useState("");
  // Tax type for Vyapar-style GST handling
  const [taxType, setTaxType] = useState<"WITHOUT_TAX" | "TAX_EXCLUSIVE" | "TAX_INCLUSIVE">("TAX_EXCLUSIVE");
  const [discountPercent, setDiscountPercent] = useState("");
  const [selectedItemId, setSelectedItemId] = useState<number | null>(null);
  const [selectedHsnCode, setSelectedHsnCode] = useState<string | undefined>(undefined);
  const [selectedGstRate, setSelectedGstRate] = useState<number | undefined>(undefined);

  const { businessName, businessEmail, userId } = useUserData();
  const { suggestions, showSuggestions, isLoading: isLoadingSuggestions, selectSuggestion } = useItemSuggestions(itemName);
  const { subtotal, discountValue, taxAmount, total, taxableAmount, cgst, sgst } = useItemTotals({
    quantity,
    rate,
    discountPercent,
    taxType,
    gstRate: selectedGstRate,
  });
  const { getAvailableStock, reduceLocalStock } = useInventoryStock(userId);

  const handleSelectSuggestion = (s: typeof suggestions[0]) => {
    const selected = selectSuggestion(s);
    setItemName(selected.name);
    setSelectedItemId(selected.id);
    if (selected.unitPrice != null) setRate(String(selected.unitPrice));
    // Capture HSN and GST from inventory item for invoice use (read-only)
    setSelectedHsnCode(selected.hsnSacCode || undefined);
    setSelectedGstRate(selected.taxRate ?? undefined);
  };

  const handleSaveCommon = (): boolean => {
    if (!itemName || !quantity || !rate) {
      alert("Please fill in all required fields");
      return false;
    }

    const desiredQty = parseFloat(quantity) || 0;
    if (desiredQty <= 0) {
      showAlert({
        type: 'error',
        title: 'Validation Error',
        message: 'Quantity must be greater than 0',
      });
      return false;
    }

    const availableStock = getAvailableStock(selectedItemId, itemName);
    if (availableStock !== undefined) {
      if (availableStock <= 0) {
        showAlert({
          type: 'error',
          title: 'Stock Alert',
          message: 'Stock is 0 please re fill stock',
        });
        return false;
      }
      if (desiredQty > availableStock) {
        showAlert({
          type: 'error',
          title: 'Stock Alert',
          message: 'Stock is 0 please re fill stock',
        });
        return false;
      }
    }

    // Build the payload that will be passed back to the invoice screen.
    // NOTE: HSN and GST come from inventory and are not editable here.
    const itemData = {
      itemId: selectedItemId,
      itemName,
      hsnCode: selectedHsnCode,
      gstRate: selectedGstRate,
      taxType,
      quantity,
      unit,
      rate,
      subtotal,
      discountPercent,
      discountValue,
      taxableAmount,
      cgst,
      sgst,
      taxAmount,
      total,
    };

    // Get callback from store and execute it
    const callback = getItemSaveCallback();
    if (callback) {
      try {
        callback(itemData);
        if (availableStock !== undefined) {
          reduceLocalStock(selectedItemId, itemName, desiredQty);
        }
        return true;
      } catch (e) {
        alert("Could not add item. Please try again.");
        return false;
      }
    } else {
      alert("Unable to add item to invoice. Please go back and try again.");
      return false;
    }
  };

  const resetForm = () => {
    setItemName("");
    setQuantity("");
    setRate("");
    setUnit("pcs");
    setTaxType("TAX_EXCLUSIVE");
    setDiscountPercent("");
    setSelectedItemId(null);
    setSelectedHsnCode(undefined);
    setSelectedGstRate(undefined);
  };

  const handleSaveAndStay = () => {
    const ok = handleSaveCommon();
    if (ok) {
      resetForm();
      alert("Item added");
    }
  };

  const handleSaveAndClose = () => {
    const ok = handleSaveCommon();
    if (ok) {
      router.back();
    }
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <SafeAreaView style={styles.headerSafeArea} edges={["top"]}>
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.backButton}
          >
            <Icon name="arrow-back" size={24} color="#1a1a1a" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Add Items to Sale</Text>
          <View style={{ width: 40 }} />
        </View>
      </SafeAreaView>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          {/* Item Name */}
          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Item Name</Text>
              <TextInput
              mode="outlined"
              value={itemName}
              onChangeText={(txt) => {
                setItemName(txt);
                setSelectedItemId(null);
              }}
              style={styles.input}
              outlineStyle={styles.inputOutline}
              activeOutlineColor="#c6040a"
              placeholder="Enter item name"
              placeholderTextColor="#999"
              autoCapitalize="words"
            />
            {showSuggestions && (
              <View style={styles.suggestionsContainer}>
                {isLoadingSuggestions ? (
                  <View style={styles.loadingContainer}>
                    <ActivityIndicator size="small" color="#c6040a" />
                    <Text style={styles.suggestionHint}>Searching...</Text>
                  </View>
                ) : suggestions.length === 0 ? (
                  <Text style={styles.suggestionHint}>No items found</Text>
                ) : (
                  <ScrollView 
                    style={styles.suggestionsScrollView}
                    keyboardShouldPersistTaps="handled"
                    nestedScrollEnabled
                  >
                    {suggestions.map((s) => (
                      <TouchableOpacity
                        key={s.id}
                        style={styles.suggestionItem}
                        onPress={() => handleSelectSuggestion(s)}
                      >
                        <View style={styles.suggestionContent}>
                          <Text style={styles.suggestionText}>{s.name}</Text>
                          {s.unitPrice != null && (
                            <Text style={styles.suggestionPrice}>₹ {Number(s.unitPrice).toFixed(2)}</Text>
                          )}
                        </View>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                )}
              </View>
            )}
          </View>

          {/* Quantity & Unit */}
          <View style={styles.row}>
            <View style={[styles.inputContainer, { flex: 1, marginRight: 8 }]}>
              <Text style={styles.inputLabel}>Quantity</Text>
              <TextInput
                mode="outlined"
                value={quantity}
                onChangeText={setQuantity}
                keyboardType="numeric"
                style={styles.input}
                outlineStyle={styles.inputOutline}
                activeOutlineColor="#c6040a"
                placeholder="Quantity"
                placeholderTextColor="#999"
              />
            </View>

            <View style={[styles.inputContainer, { flex: 1 }]}>
              <Text style={styles.inputLabel}>Unit</Text>
              <Picker
                selectedValue={unit}
                onValueChange={setUnit}
                dropdownIconColor="#666"
                style={styles.picker}
              >
                <Picker.Item label="Unit" value="Unit" />
                <Picker.Item label="BAGS (bag)" value="BAGS (bag)" />
                <Picker.Item label="BOTTLES (btl)" value="BOTTLES (btl)" />
                <Picker.Item label="BOX (box)" value="BOX (box)" />
                <Picker.Item label="CANS (can)" value="CANS (can)" />
                <Picker.Item label="BUNDLES (bdl)" value="BUNDLES (bdl)" />
                <Picker.Item label="CARTONS (ctn)" value="CARTONS (ctn)" />
                <Picker.Item label="DOZENS (dz)" value="DOZENS (dz)" />
                <Picker.Item label="GRAMMES (gm)" value="GRAMMES (gm)" />
                <Picker.Item label="KILOGRAMS (kg)" value="KILOGRAMS (kg)" />
                <Picker.Item label="LITRES (ltr)" value="LITRES (ltr)" />
                <Picker.Item label="MILLILITRES (ml)" value="MILLILITRES (ml)" />
                <Picker.Item label="METERS (mtr)" value="METERS (mtr)" />
                <Picker.Item label="NUMBERS (Nos)" value="NUMBERS (Nos)" />
                <Picker.Item label="PACKS (pac)" value="PACKS (pac)" />
                <Picker.Item label="PAIRS (prs)" value="PAIRS (prs)" />
                <Picker.Item label="PIECES (pcs)" value="PIECES (pcs)" />
                <Picker.Item label="QUINTALS (qtl)" value="QUINTALS (qtl)" />

              </Picker>
            </View>
          </View>

          {/* Rate & Tax Type */}
          <View style={styles.row}>
            <View style={[styles.inputContainer, { flex: 1, marginRight: 8 }]}>
              <Text style={styles.inputLabel}>Rate (Price/Unit)</Text>
              <TextInput
                mode="outlined"
                value={rate}
                onChangeText={setRate}
                keyboardType="numeric"
                style={styles.input}
                outlineStyle={styles.inputOutline}
                activeOutlineColor="#c6040a"
                placeholder="0.00"
                placeholderTextColor="#999"
                left={<TextInput.Affix text="₹" />}
              />
            </View>

            <View style={[styles.inputContainer, { flex: 1 }]}>
              <Text style={styles.inputLabel}>Tax Type</Text>
              <Picker
                selectedValue={taxType}
                onValueChange={(val: "WITHOUT_TAX" | "TAX_EXCLUSIVE" | "TAX_INCLUSIVE") => setTaxType(val)}
                dropdownIconColor="#666"
                style={styles.picker}
              >
                <Picker.Item label="Without Tax" value="WITHOUT_TAX" />
                <Picker.Item label="Tax Exclusive" value="TAX_EXCLUSIVE" />
                <Picker.Item label="Tax Inclusive" value="TAX_INCLUSIVE" />
              </Picker>
            </View>
          </View>

          {/* --- Totals & Taxes Section --- */}
          {itemName && quantity && rate ? (
            <View style={styles.totalsBox}>
              <Text style={styles.sectionTitle}>Totals & Taxes</Text>

              {/* Subtotal */}
              <View style={styles.totalRow}>
                <Text style={styles.label}>Subtotal (Rate × Qty)</Text>
                <Text style={styles.value}>₹ {subtotal.toFixed(2)}</Text>
              </View>

              {/* Discount Row */}
              <View style={[styles.totalRow, { alignItems: "center" }]}>
                <Text style={styles.label}>Discount</Text>
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    flex: 1,
                    marginLeft: 10,
                  }}
                >
                  {/* % input */}
                  <View style={styles.discountBox}>
                    <TextInput
                      mode="outlined"
                      value={discountPercent}
                      onChangeText={setDiscountPercent}
                      keyboardType="numeric"
                      style={styles.discountInput}
                      outlineStyle={styles.inputOutline}
                      placeholder="0.0"
                    />
                    <Text style={styles.discountSuffix}>%</Text>
                  </View>

                  {/* ₹ value */}
                  <View style={styles.rupeeBox}>
                    <Text style={styles.rupeePrefix}>₹</Text>
                    <Text style={styles.rupeeValue}>
                      {discountValue.toFixed(2)}
                    </Text>
                  </View>
                </View>
              </View>

              {/* GST & Total Row (Taxable + GST breakup) */}
              <View style={[styles.totalRowColumn, { marginTop: 6 }]}>
                <Text style={styles.label}>Taxable Amount</Text>
                <Text style={[styles.value, { fontWeight: "700", fontSize: 15, marginTop: 2 }]}>
                  ₹ {taxableAmount.toFixed(2)}
                </Text>
                {selectedGstRate != null && (
                  <Text style={[styles.label, { marginTop: 4, lineHeight: 18 }]}>
                    GST @ {selectedGstRate}% ({taxType.replace("_", " ")})
                  </Text>
                )}
                <View style={{ marginTop: 6 }}>
                  <Text style={styles.label}>GST Amount</Text>
                  <Text style={[styles.value, { fontWeight: "700", fontSize: 15, marginTop: 2 }]}>
                    ₹ {taxAmount.toFixed(2)}
                  </Text>
                  {taxType !== "WITHOUT_TAX" && (
                    <Text style={[styles.label, { marginTop: 4, fontSize: 12, lineHeight: 16 }]}>
                      CGST: ₹ {cgst.toFixed(2)} | SGST: ₹ {sgst.toFixed(2)}
                    </Text>
                  )}
                </View>
              </View>

              {/* Total Amount (Taxable + GST) */}
              <View
                style={[
                  styles.totalRow,
                  {
                    borderTopWidth: 1,
                    borderTopColor: "#ccc",
                    marginTop: 8,
                    paddingTop: 8,
                  },
                ]}
              >
                <Text style={[styles.label, { fontWeight: "bold" }]}>
                  Total Amount
                </Text>
                <Text style={[styles.value, { fontWeight: "bold" }]}>
                  ₹ {total.toFixed(2)}
                </Text>
              </View>
            </View>
          ) : null}
        </ScrollView>

      </KeyboardAvoidingView>
      
      {/* Footer */}
      <SafeAreaView style={styles.footerSafeArea} edges={["bottom"]}>
        <View style={styles.footer}>
          <Button
            mode="outlined"
            onPress={handleSaveAndStay}
            style={[styles.button, { borderColor: "#c6040a" }]}
            textColor="#c6040a"
            contentStyle={styles.buttonContent}
          >
            Save & New
          </Button>
          <Button
            mode="contained"
            onPress={handleSaveAndClose}
            style={[styles.button, { backgroundColor: "#c6040a" }]}
            contentStyle={styles.buttonContent}
          >
            Save
          </Button>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F5F5F5" },
  headerSafeArea: {
    backgroundColor: "#fff",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#E0E0E0",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  backButton: { padding: 8, marginRight: 8 },
  headerTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#000",
    flex: 1,
    textAlign: "center",
  },
  content: { padding: 16, paddingBottom: 90 },
  inputContainer: { marginBottom: 16 },
  inputLabel: { fontSize: 14, color: "#333", marginBottom: 8, marginLeft: 4, fontWeight: "500" },
  input: { backgroundColor: "#fff", height: 48 },
  inputOutline: {
    borderWidth: 1,
    borderColor: "#E0E0E0",
    borderRadius: 8,
    backgroundColor: "#fff",
  },
  row: { flexDirection: "row", marginBottom: 8 },
  picker: {
    borderWidth: 1,
    borderColor: "#E0E0E0",
    borderRadius: 8,
    backgroundColor: "#fff",
    height: 48,
    justifyContent: "center",
  },
  totalsBox: {
    marginTop: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: "#E0E0E0",
    borderRadius: 12,
    backgroundColor: "#fff",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  sectionTitle: { fontSize: 16, fontWeight: "600", marginBottom: 12, color: "#000" },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  label: { fontSize: 14, color: "#555" },
  value: { fontSize: 14, color: "#333" },
  totalRowColumn: {
    flexDirection: "column",
    alignItems: "flex-start",
    gap: 2,
  },

  // Discount Box
  discountBox: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#f90",
    borderRadius: 4,
    marginRight: 10,
    height: 40,
    flex: 1,
  },
  discountInput: {
    flex: 1,
    height: 40,
    backgroundColor: "#fff",
    paddingHorizontal: 8,
  },
  discountSuffix: {
    paddingHorizontal: 8,
    color: "#f90",
    fontWeight: "600",
  },

  // ₹ Value Box
  rupeeBox: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 4,
    height: 40,
    paddingHorizontal: 10,
    minWidth: 100,
    justifyContent: "space-between",
  },
  rupeePrefix: { color: "#666" },
  rupeeValue: { fontSize: 14, color: "#333", fontWeight: "500" },

  // Tax Picker
  taxBox: {
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 4,
    marginRight: 10,
    height: 40,
    justifyContent: "center",
  },

  footerSafeArea: {
    backgroundColor: "#fff",
    borderTopWidth: 1,
    borderTopColor: "#E0E0E0",
  },
  footer: {
    flexDirection: "row",
    justifyContent: "space-between",
    padding: 16,
    paddingHorizontal: 16,
    backgroundColor: "#fff",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 4,
  },
  button: { flex: 1, marginHorizontal: 4, borderRadius: 8 },
  buttonContent: { height: 48, justifyContent: "center" },
  // Suggestions dropdown styles
  suggestionsContainer: {
    borderWidth: 1,
    borderColor: "#E0E0E0",
    borderRadius: 8,
    backgroundColor: "#fff",
    marginTop: 4,
    maxHeight: 150,
    overflow: "hidden",
    elevation: 3,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    zIndex: 10,
  },
  suggestionsScrollView: {
    maxHeight: 150,
  },
  suggestionHint: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    color: "#777",
  },
  loadingContainer: {
    paddingVertical: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  suggestionItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
  suggestionContent: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  suggestionText: {
    color: "#333",
    fontSize: 14,
    flex: 1,
    paddingRight: 8,
  },
  suggestionPrice: {
    color: "#c6040a",
    fontWeight: "600",
  },
});

