import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { type SaleData } from "../../../../services/salesStorage";

type Props = {
  sale: SaleData;
  isFirst?: boolean;
  onPress?: () => void;
  formatDate: (value: string) => string;
};

const SalesListItem: React.FC<Props> = ({ sale, isFirst, onPress, formatDate }) => {
  const isCredit = sale.paymentMode === "Credit";
  const bg = isCredit ? "#FFF4E6" : "#E8F5E9";
  const color = isCredit ? "#FF9800" : "#4CAF50";

  return (
    <TouchableOpacity
      style={[styles.saleItem, isFirst && styles.firstSaleItem]}
      activeOpacity={0.7}
      onPress={onPress}
    >
      <View style={styles.saleItemLeft}>
        <View style={[styles.saleIconContainer, { backgroundColor: bg }]}>
          <Ionicons
            name={isCredit ? "card-outline" : "cash-outline"}
            size={20}
            color={color}
          />
        </View>
        <View style={styles.saleItemDetails}>
          <Text style={styles.saleItemName}>{sale.customerName}</Text>
          <View style={styles.saleItemMeta}>
            <Text style={styles.saleItemInfo}>{isCredit ? "Credit Sale" : "Cash Sale"}</Text>
            <Text style={styles.saleItemDate}> • {formatDate(sale.date)}</Text>
          </View>
          {sale.invoiceNumber && (
            <Text style={styles.invoiceNumber}>Invoice: {sale.invoiceNumber}</Text>
          )}
        </View>
      </View>
      <View style={styles.saleItemRight}>
        <Text style={styles.saleItemAmount}>₹ {parseFloat(sale.totalAmount).toFixed(2)}</Text>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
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
});

export default SalesListItem;

