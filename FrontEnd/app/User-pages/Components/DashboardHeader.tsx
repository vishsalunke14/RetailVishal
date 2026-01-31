import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';

interface Props {
  title: string;
  onBack?: () => void;
  rightIcon?: React.ReactNode;
  onRightPress?: () => void;
}

const DashboardHeader: React.FC<Props> = ({ title, onBack, rightIcon, onRightPress }) => {
  return (
    <View style={styles.header}>
      <TouchableOpacity onPress={onBack || (() => router.back())} style={styles.backButton} activeOpacity={0.7}>
        <Ionicons name="arrow-back" size={22} color="#000" />
      </TouchableOpacity>
      <Text style={styles.title}>{title}</Text>
      {rightIcon ? (
        <TouchableOpacity onPress={onRightPress} disabled={!onRightPress} style={styles.rightButton} activeOpacity={0.7}>
          {rightIcon}
        </TouchableOpacity>
      ) : (
        <View style={styles.placeholder} />
      )}
    </View>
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
    padding: 6,
  },
  rightButton: {
    padding: 6,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: '#000',
  },
  placeholder: {
    width: 22,
    height: 22,
  },
});

export default DashboardHeader;

