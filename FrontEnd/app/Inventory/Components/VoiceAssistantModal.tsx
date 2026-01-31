import React from 'react';
import { View, Text, Modal, TouchableOpacity, ScrollView, StyleSheet, Dimensions } from 'react-native';
import MaterialIcon from 'react-native-vector-icons/MaterialCommunityIcons';
import Ionicons from '@expo/vector-icons/Ionicons';
import type { CollectedItemData } from '../hooks/types';

interface VoiceAssistantModalProps {
  visible: boolean;
  isRecording: boolean;
  isListening: boolean;
  currentQuestion: string;
  lastRecognized: string;
  collectedItemData: CollectedItemData;
  onClose: () => void;
}

export const VoiceAssistantModal: React.FC<VoiceAssistantModalProps> = ({
  visible,
  isRecording,
  isListening,
  currentQuestion,
  lastRecognized,
  collectedItemData,
  onClose,
}) => {
  const renderInfoItem = (icon: string, iconColor: string, bgColor: string, label: string, value: string | number) => (
    <View style={styles.infoItem}>
      <View style={[styles.infoItemIcon, { backgroundColor: bgColor }]}>
        <Ionicons name={icon as any} size={20} color={iconColor} />
      </View>
      <View style={styles.infoItemContent}>
        <Text style={styles.infoItemLabel}>{label}</Text>
        <Text style={styles.infoItemValue}>
          {typeof value === 'number' && label.includes('Price') ? `₹ ${value.toFixed(2)}` : String(value)}
        </Text>
      </View>
    </View>
  );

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
                <Text style={styles.title}>Voice Assistant</Text>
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
            <Text style={styles.infoTitle}>Item Information</Text>
            
            {Object.keys(collectedItemData).length === 0 ? (
              <View style={styles.emptyInfoContainer}>
                <Ionicons name="information-circle-outline" size={48} color="#ccc" />
                <Text style={styles.emptyInfoText}>Collecting information...</Text>
              </View>
            ) : (
              <View style={styles.infoGrid}>
                {collectedItemData.name && renderInfoItem('cube-outline', '#4CAF50', '#E8F5E9', 'Item Name', collectedItemData.name)}
                {collectedItemData.price !== undefined && renderInfoItem('cash-outline', '#2196F3', '#E3F2FD', 'Sale Price', collectedItemData.price)}
                {collectedItemData.purchasePrice !== undefined && renderInfoItem('bag-outline', '#FF9800', '#FFF4E6', 'Purchase Price', collectedItemData.purchasePrice)}
                {collectedItemData.quantity !== undefined && renderInfoItem('layers-outline', '#4CAF50', '#E8F5E9', 'Quantity', collectedItemData.quantity)}
                {collectedItemData.category && renderInfoItem('grid-outline', '#9C27B0', '#F3E5F5', 'Category', collectedItemData.category)}
                {collectedItemData.unit && renderInfoItem('scale-outline', '#009688', '#E0F2F1', 'Unit', collectedItemData.unit)}
                {collectedItemData.hsnCode && renderInfoItem('barcode-outline', '#FFC107', '#FFF9E6', 'HSN Code', collectedItemData.hsnCode)}
                
                {Object.entries(collectedItemData).map(([key, value]) => {
                  if (['name', 'price', 'purchasePrice', 'quantity', 'category', 'unit', 'hsnCode'].includes(key)) {
                    return null;
                  }
                  if (!value || value === '') return null;
                  
                  return (
                    <View key={key} style={styles.infoItem}>
                      <View style={styles.infoItemIcon}>
                        <Ionicons name="information-circle-outline" size={20} color="#607D8B" />
                      </View>
                      <View style={styles.infoItemContent}>
                        <Text style={styles.infoItemLabel}>
                          {key.charAt(0).toUpperCase() + key.slice(1).replace(/([A-Z])/g, ' $1')}
                        </Text>
                        <Text style={styles.infoItemValue}>{String(value)}</Text>
                      </View>
                    </View>
                  );
                })}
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
  infoGrid: {
    // gap: 12, // Not supported in StyleSheet
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  infoItemIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#E8F5E9',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  infoItemContent: {
    flex: 1,
  },
  infoItemLabel: {
    fontSize: 11,
    color: '#666',
    fontWeight: '500',
    marginBottom: 2,
  },
  infoItemValue: {
    fontSize: 15,
    color: '#000',
    fontWeight: '600',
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

