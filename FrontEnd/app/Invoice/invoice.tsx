import React, { useMemo } from "react";
import { View, Text, StyleSheet, FlatList, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams } from "expo-router";
import type { InvoiceItemResponseDTO, InvoiceResponseDTO } from "../../services/invoice";

export default function Invoice() {
  const params = useLocalSearchParams<{ invoice?: string }>();
  const invoice: InvoiceResponseDTO | undefined = useMemo(() => {
    if (!params.invoice) return undefined;
    try {
      return JSON.parse(params.invoice) as InvoiceResponseDTO;
    } catch {
      return undefined;
    }
  }, [params.invoice]);

  const items: InvoiceItemResponseDTO[] = useMemo(
    () => (invoice?.items ?? []),
    [invoice]
  );

  return (
    <SafeAreaView style={styles.screen} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.container}>
          <Text style={styles.title}>Tax Invoice</Text>

      {/* Header info */}
      <View style={styles.headerInfo}>
        <Text style={styles.infoText}>Invoice No: <Text style={styles.infoValue}>{invoice?.invoiceNumber ?? '-'}</Text></Text>
        <Text style={styles.infoText}>Date: <Text style={styles.infoValue}>{invoice?.invoiceDate ?? '-'}</Text></Text>
        <Text style={styles.infoText}>Status: <Text style={styles.infoValue}>{invoice?.status ?? '-'}</Text></Text>
        {invoice?.customerName ? (
          <Text style={styles.infoText}>Customer: <Text style={styles.infoValue}>{invoice.customerName}</Text></Text>
        ) : null}
        {invoice?.customerPhone ? (
          <Text style={styles.infoText}>Phone: <Text style={styles.infoValue}>{invoice.customerPhone}</Text></Text>
        ) : null}
      </View>

      {/* Table header */}
      <View style={styles.tableHeader}>
        <Text style={[styles.cell, styles.headerCell, { flex: 1 }]}>#</Text>
        <Text style={[styles.cell, styles.headerCell, { flex: 3 }]}>Item Name</Text>
        <Text style={[styles.cell, styles.headerCell, { flex: 1 }]}>Qty</Text>
        <Text style={[styles.cell, styles.headerCell, { flex: 2 }]}>Price/Unit</Text>
        <Text style={[styles.cell, styles.headerCell, { flex: 2 }]}>GST%</Text>
        <Text style={[styles.cell, styles.headerCell, { flex: 2 }]}>Amt</Text>
      </View>

      {/* Items */}
      {items.length > 0 ? (
        <FlatList
          data={items}
          keyExtractor={(_, idx) => String(idx)}
          renderItem={({ item, index }) => {
            const qty = Number(item.quantity || 0);
            const price = Number(item.price || 0);
            const amt = qty * price;
            return (
              <View style={styles.tableRow}>
                <Text style={[styles.cell, { flex: 1 }]}>{index + 1}</Text>
                <Text style={[styles.cell, { flex: 3 }]}>{item.itemName}</Text>
                <Text style={[styles.cell, { flex: 1 }]}>{qty}</Text>
                <Text style={[styles.cell, { flex: 2 }]}>₹{price.toFixed(2)}</Text>
                <Text style={[styles.cell, { flex: 2 }]}>{Number(item.tax ?? 0)}</Text>
                <Text style={[styles.cell, { flex: 2 }]}>₹{amt.toFixed(2)}</Text>
              </View>
            );
          }}
        />
      ) : (
        <View style={styles.tableRow}>
          <Text style={[styles.cell, { flex: 11, textAlign: 'center' }]}>No items</Text>
        </View>
      )}

      {/* Totals */}
      <View style={[styles.tableRow, { borderBottomWidth: 0, marginTop: 8 }]}>
        <Text style={[styles.cellFooter, { flex: 9, textAlign: "right" }]}>Total</Text>
        <Text style={[styles.cell, { flex: 2 }]}>₹{Number(invoice?.grandTotal ?? 0).toFixed(2)}</Text>
      </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#F5F5F5",
  },
  scrollContent: {
    padding: 16,
  },
  container: {
    backgroundColor: "#fff",
    padding: 20,
    borderRadius: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 3,
  },
  title: {
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 16,
    color: "#000",
  },
  headerInfo: {
    marginBottom: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#E0E0E0",
  },
  infoText: {
    fontSize: 14,
    color: "#666",
    marginBottom: 6,
  },
  infoValue: {
    fontWeight: '600',
    color: "#000",
  },
  tableHeader: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderColor: "#E0E0E0",
    paddingBottom: 8,
    marginBottom: 8,
    backgroundColor: "#F5F5F5",
    paddingHorizontal: 8,
    paddingTop: 8,
    borderRadius: 8,
    marginTop: 8,
  },
  tableRow: {
    flexDirection: "row",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderColor: "#F0F0F0",
    paddingHorizontal: 8,
  },
  cell: {
    fontSize: 14,
    paddingHorizontal: 4,
    textAlign: "center",
    color: "#333",
  },
  headerCell: {
    fontWeight: "bold",
    color: "#c6040a",
  },
  cellFooter: {
    fontWeight: "bold",
    fontSize: 14,
    paddingHorizontal: 4,
    color: "#000",
  },
});
