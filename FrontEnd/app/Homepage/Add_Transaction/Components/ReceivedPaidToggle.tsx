import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';

interface ReceivedPaidToggleProps {
  isReceived: boolean;
  onToggle: (isReceived: boolean) => void;
}

export const ReceivedPaidToggle: React.FC<ReceivedPaidToggleProps> = ({
  isReceived,
  onToggle,
}) => (
  <View style={styles.segmentWrapper}>
    <TouchableOpacity
      style={[styles.segment, isReceived ? styles.segmentActiveGreen : undefined]}
      onPress={() => onToggle(true)}
    >
      <Text style={[styles.segmentText, isReceived ? styles.segmentTextActive : undefined]}>
        Received
      </Text>
    </TouchableOpacity>
    <TouchableOpacity
      style={[styles.segment, !isReceived ? styles.segmentActiveOrange : undefined]}
      onPress={() => onToggle(false)}
    >
      <Text style={[styles.segmentText, !isReceived ? styles.segmentTextActive : undefined]}>
        Paid
      </Text>
    </TouchableOpacity>
  </View>
);

const styles = StyleSheet.create({
  segmentWrapper: {
    flexDirection: 'row',
    backgroundColor: '#f0f0f0',
    borderRadius: 24,
    padding: 2,
  },
  segment: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  segmentActiveGreen: {
    backgroundColor: '#10b981',
  },
  segmentActiveOrange: {
    backgroundColor: '#ef6c57',
  },
  segmentText: {
    color: '#7a8794',
    fontWeight: '700',
    fontSize: 14,
  },
  segmentTextActive: {
    color: '#fff',
  },
});

