import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import type { ItemCardProps } from '../hooks/types';

export const ItemCard: React.FC<ItemCardProps> = ({ item, onPress }) => (
  <TouchableOpacity
    style={styles.itemCard}
    onPress={() => onPress(item)}
  >
    <View style={styles.itemDetails}>
      <Text style={styles.itemName} numberOfLines={1}>{item.name}</Text>
      <Text style={styles.itemPrice}>
        Sale Price: <Text style={styles.salePrice}>₹ {item.salePrice?.toLocaleString('en-IN') || '0'}</Text>
        {' | '}
        Purchase Price: <Text style={styles.purchasePrice}>₹ {item.purchasePrice?.toLocaleString('en-IN') || '0'}</Text>
      </Text>
      <Text style={styles.itemStock}>In Stock: {item.currentStock !== undefined ? item.currentStock : item.quantity || 0}</Text>
      {item.category && (
        <Text style={styles.itemCategory}>Category: {typeof item.category === 'string' ? item.category : item.category.name}</Text>
      )}
    </View>
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  itemCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    backgroundColor: "#fff",
    borderRadius: 8,
    marginBottom: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  itemDetails: {
    flex: 1,
  },
  itemName: {
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 4,
  },
  itemPrice: {
    fontSize: 12,
    color: "#888",
  },
  salePrice: {
    color: "#28a745",
    fontWeight: "bold",
  },
  purchasePrice: {
    color: "#dc3545",
    fontWeight: "bold",
  },
  itemStock: {
    fontSize: 14,
    color: "#555",
    fontWeight: "600",
    textAlign: 'right',
    minWidth: 70,
  },
  itemCategory: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
});

