import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';

interface HeaderProps {
  title: string;
  onBack?: () => void;
  rightComponent?: React.ReactNode;
  showSeparator?: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  title,
  onBack,
  rightComponent,
  showSeparator = true,
}) => {
  return (
    <>
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack || (() => router.back())} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.title}>{title}</Text>
        <View style={styles.right}>
          {rightComponent || <View style={{ width: 32 }} />}
        </View>
      </View>
      {showSeparator && <View style={styles.separator} />}
    </>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#fff',
  },
  backButton: {
    padding: 4,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    flex: 1,
    textAlign: 'center',
  },
  right: {
    minWidth: 32,
    alignItems: 'flex-end',
  },
  separator: {
    height: 1,
    backgroundColor: '#e3f2fd',
  },
});

