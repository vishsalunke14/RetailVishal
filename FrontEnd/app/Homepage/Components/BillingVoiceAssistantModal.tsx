import React from 'react';
import { View, Text, Modal, TouchableOpacity, ScrollView, StyleSheet, Dimensions } from 'react-native';
import MaterialIcon from 'react-native-vector-icons/MaterialCommunityIcons';
import Ionicons from '@expo/vector-icons/Ionicons';

interface CollectedBillingData {
  cart: any[];
  currentItem?: any;
  total?: number;
  invoiceNumber?: string;
}

interface BillingVoiceAssistantModalProps {
  visible: boolean;
  isRecording: boolean;
  isListening: boolean;
  currentQuestion: string;
  lastRecognized: string;
  collectedBillingData: CollectedBillingData;
  onClose: () => void;
}

export const BillingVoiceAssistantModal: React.FC<BillingVoiceAssistantModalProps> = ({
  visible,
  isRecording,
  isListening,
  currentQuestion,
  lastRecognized,
  collectedBillingData,
  onClose,
}) => {
  return (
    <Modal 
      visible={visible} 
      transparent 
      animationType="slide"
      onRequestClose={() => {}}
    >
      <View style={styles.overlay}>
        <View style={styles.content}>
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <View style={[styles.statusIndicator, isRecording && styles.statusRecording]}>
                <MaterialIcon 
                  name={isRecording ? "microphone" : "microphone-off"} 
                  size={20} 
                  color="#fff" 
                />
              </View>
              <View style={styles.headerText}>
                <Text style={styles.title}>Voice Billing Assistant</Text>
                <Text style={styles.subtitle}>
                  {isRecording ? 'Listening...' : isListening ? 'Processing...' : 'Ready'}
                </Text>
              </View>
            </View>
            <TouchableOpacity
              onPress={onClose}
              style={styles.closeButton}
            >
              <Ionicons name="close" size={24} color="#666" />
            </TouchableOpacity>
          </View>

          {currentQuestion && (
            <View style={styles.questionContainer}>
              <Text style={styles.questionLabel}>Assistant:</Text>
              <Text style={styles.questionText}>{currentQuestion}</Text>
            </View>
          )}

          {lastRecognized && (
            <View style={styles.responseContainer}>
              <Text style={styles.responseLabel}>You said:</Text>
              <Text style={styles.responseText}>{lastRecognized}</Text>
            </View>
          )}

          <ScrollView style={styles.infoContainer} showsVerticalScrollIndicator={false}>
            <Text style={styles.infoTitle}>Billing Cart</Text>
            
            {collectedBillingData.cart.length === 0 ? (
              <View style={styles.emptyInfoContainer}>
                <Ionicons name="cart-outline" size={48} color="#ccc" />
                <Text style={styles.emptyInfoText}>No items in cart yet...</Text>
              </View>
            ) : (
              <View>
                {collectedBillingData.cart.map((item, index) => (
                  <View key={index} style={styles.cartItem}>
                    <View style={styles.cartItemLeft}>
                      <Ionicons name="cube-outline" size={20} color="#4CAF50" />
                      <View style={styles.cartItemDetails}>
                        <Text style={styles.cartItemName}>{item.name}</Text>
                        <Text style={styles.cartItemMeta}>
                          {item.qty} × ₹{item.unit_price} = ₹{item.amount}
                        </Text>
                      </View>
                    </View>
                  </View>
                ))}
                
                {collectedBillingData.total && (
                  <View style={styles.totalContainer}>
                    <Text style={styles.totalLabel}>Total:</Text>
                    <Text style={styles.totalAmount}>₹{collectedBillingData.total.toFixed(2)}</Text>
                  </View>
                )}
                
                {collectedBillingData.invoiceNumber && (
                  <View style={styles.invoiceContainer}>
                    <Text style={styles.invoiceLabel}>Invoice #:</Text>
                    <Text style={styles.invoiceNumber}>{collectedBillingData.invoiceNumber}</Text>
                  </View>
                )}
              </View>
            )}
          </ScrollView>

          <View style={styles.footer}>
            <View style={styles.statusBar}>
              {isRecording && (
                <View style={styles.recordingIndicator}>
                  <View style={styles.recordingDot} />
                  <Text style={styles.statusText}>Recording...</Text>
                </View>
              )}
              {isListening && !isRecording && (
                <Text style={styles.statusText}>Processing your response...</Text>
              )}
              {!isListening && !isRecording && (
                <Text style={styles.statusText}>Ready to listen</Text>
              )}
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    backgroundColor: '#fff',
    borderRadius: 20,
    width: Dimensions.get('window').width - 32,
    maxHeight: Dimensions.get('window').height * 0.85,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 10,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  statusIndicator: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#4CAF50',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  statusRecording: {
    backgroundColor: '#c6040a',
  },
  headerText: {
    flex: 1,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: '#000',
  },
  subtitle: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  closeButton: {
    padding: 4,
  },
  questionContainer: {
    backgroundColor: '#F0F7FF',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    borderLeftWidth: 3,
    borderLeftColor: '#2196F3',
  },
  questionLabel: {
    fontSize: 11,
    color: '#666',
    fontWeight: '600',
    marginBottom: 4,
  },
  questionText: {
    fontSize: 14,
    color: '#333',
    fontWeight: '500',
  },
  responseContainer: {
    backgroundColor: '#F5F5F5',
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
    borderLeftWidth: 3,
    borderLeftColor: '#4CAF50',
  },
  responseLabel: {
    fontSize: 11,
    color: '#666',
    fontWeight: '600',
    marginBottom: 4,
  },
  responseText: {
    fontSize: 14,
    color: '#333',
    fontStyle: 'italic',
  },
  infoContainer: {
    maxHeight: Dimensions.get('window').height * 0.4,
    marginBottom: 12,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#000',
    marginBottom: 12,
  },
  emptyInfoContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  emptyInfoText: {
    fontSize: 14,
    color: '#999',
    marginTop: 8,
  },
  cartItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  cartItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  cartItemDetails: {
    marginLeft: 12,
    flex: 1,
  },
  cartItemName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#000',
    marginBottom: 4,
  },
  cartItemMeta: {
    fontSize: 13,
    color: '#666',
  },
  totalContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 2,
    borderTopColor: '#E0E0E0',
  },
  totalLabel: {
    fontSize: 18,
    fontWeight: '700',
    color: '#000',
  },
  totalAmount: {
    fontSize: 20,
    fontWeight: '700',
    color: '#4CAF50',
  },
  invoiceContainer: {
    marginTop: 12,
    padding: 12,
    backgroundColor: '#E8F5E9',
    borderRadius: 8,
  },
  invoiceLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 4,
  },
  invoiceNumber: {
    fontSize: 16,
    fontWeight: '700',
    color: '#4CAF50',
  },
  footer: {
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
  },
  statusBar: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
  },
  recordingIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  recordingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#c6040a',
  },
  statusText: {
    fontSize: 12,
    color: '#666',
    fontWeight: '500',
  },
});

