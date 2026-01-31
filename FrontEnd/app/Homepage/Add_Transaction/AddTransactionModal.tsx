import React from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Pressable,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';

interface AddTransactionModalProps {
  visible: boolean;
  onClose: () => void;
}

interface TransactionItem {
  id: string;
  title: string;
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
}

const AddTransactionModal: React.FC<AddTransactionModalProps> = ({
  visible,
  onClose,
}) => {
  const sections: { title: string; itemsPerRow?: number; items: Array<TransactionItem> }[] = [
    {
      title: 'Sale Transactions',
      items: [
        { id: 'payment-in', title: 'Payment-In', icon: 'arrow-down-circle-outline', onPress: () => router.push('/Homepage/Add_Transaction/Sale_Transaction/Payment-In' as any) },
        { id: 'sale-return', title: 'Sale Return', icon: 'arrow-undo-outline', onPress: () => router.push('/Homepage/Add_Transaction/Sale_Transaction/Sale_Return' as any) },
        { id: 'delivery-challan', title: 'Delivery Challan', icon: 'car-outline', onPress: () => router.push({ pathname: '/Homepage/Add_Transaction/Sale_Transaction/UnifiedTransaction', params: { type: 'Delivery Challan' } } as any) },
        { id: 'estimate-quotation', title: 'Estimate/Quotation', icon: 'grid-outline', onPress: () => router.push('/Homepage/Add_Transaction/Sale_Transaction/Estimate_Quotation' as any) },
        { id: 'sale-order', title: 'Sale Order', icon: 'document-outline', onPress: () => router.push({ pathname: '/Homepage/Add_Transaction/Sale_Transaction/UnifiedTransaction', params: { type: 'Sale Order' } } as any) },
        { id: 'sale-invoice', title: 'Sale Invoice', icon: 'receipt-outline', onPress: () => router.push({ pathname: '/Homepage/Add_Transaction/Sale_Transaction/UnifiedTransaction', params: { type: 'Sale Invoice' } } as any) },
      ],
    },
    {
      title: 'Purchase Transactions',
      items: [
        { id: 'purchase', title: 'Purchase', icon: 'cart-outline', onPress: () => router.push('/Homepage/Add_Transaction/Purchase_Transactions/Purchase' as any) },
        { id: 'payment-out', title: 'Payment-Out', icon: 'arrow-up-circle-outline', onPress: () => router.push('/Homepage/Add_Transaction/Purchase_Transactions/Payment-Out' as any) },
        { id: 'purchase-return', title: 'Purchase Return', icon: 'arrow-undo-outline', onPress: () => router.push('/Homepage/Add_Transaction/Purchase_Transactions/Purchase_Return' as any) },
        { id: 'purchase-order', title: 'Purchase Order', icon: 'bag-outline', onPress: () => router.push('/Homepage/Add_Transaction/Purchase_Transactions/Purchase_Order' as any) },
      ],
    },
    {
      title: 'Other Transactions',
      itemsPerRow: 2,
      items: [
        { id: 'expenses', title: 'Expenses', icon: 'wallet-outline', onPress: () => router.push('/Menu-section/expenses/expenses-main' as any) },
        // { id: 'p2p-transfer', title: 'P2P Transfer', icon: 'people-outline', onPress: () => router.push('/Homepage/Add_Transaction/Other_Transactions/P2P_Transfer' as any) },
      ],
    },
  ];

  const renderTransactionSection = (section: { title: string; itemsPerRow?: number; items: Array<TransactionItem> }) => {
    const itemsPerRow = section.itemsPerRow ?? 3;
    return (
      <View key={section.title} style={styles.sectionContainer}>
        <Text style={styles.sectionTitle}>{section.title}</Text>
        <View style={styles.transactionGrid}>
          {section.items.map((item) => (
            <TouchableOpacity
              key={item.id}
              style={[styles.transactionItem, { width: `${100 / itemsPerRow}%` }]}
              onPress={() => {
                onClose();
                item.onPress();
              }}
            >
              <View style={styles.iconContainer}>
                <Ionicons name={item.icon} size={20} color="#333" />
              </View>
              <Text style={styles.itemTitle}>{item.title}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    );
  };

  return (
    <Modal
      animationType="slide"
      transparent={true}
      visible={visible}
      onRequestClose={onClose}
      statusBarTranslucent={true}
    >
      <View style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <SafeAreaView style={styles.modalContainer} edges={['bottom']}>
          <View style={styles.header}>
            <Text style={styles.modalTitle}>Add Transaction</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color="#333" />
            </TouchableOpacity>
          </View>
          <ScrollView 
            style={styles.scrollView}
            contentContainerStyle={styles.scrollViewContent}
            showsVerticalScrollIndicator={true}
            bounces={false}
          >
            {sections.map(renderTransactionSection)}
          </ScrollView>
        </SafeAreaView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'transparent',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '85%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#f5f5f5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollView: {
    flex: 1,
  },
  scrollViewContent: {
    paddingBottom: 30,
  },
  sectionContainer: {
    paddingHorizontal: 20,
    paddingTop: 15,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
  },
  transactionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  transactionItem: {
    alignItems: 'center',
    marginBottom: 25,
    paddingHorizontal: 5,
  },
  iconContainer: {
    width: 50,
    height: 50,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  itemTitle: {
    fontSize: 12,
    color: '#333',
    textAlign: 'center',
    fontWeight: '500',
    lineHeight: 16,
  },
});

export default AddTransactionModal;