import React, { useState, useEffect } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import ComingSoonModal from '../../../../components/App_Components/ComingSoonModal';

const PRIMARY = '#DC2626';
const LIGHT_BLUE = '#E5F0F8';
const BORDER = '#E2E2E2';
const TEXT_PRIMARY = '#1F2933';
const TEXT_MUTED = '#9FA4AA';

const Print_settings: React.FC = () => {
  const [showComingSoon, setShowComingSoon] = useState(true);

  useEffect(() => {
    setShowComingSoon(true);
  }, []);

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Ionicons name="arrow-back" size={22} color="#ffffff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Print Settings</Text>
        </View>
        <TouchableOpacity style={styles.searchButton} onPress={() => {}}>
          <Ionicons name="search" size={22} color="#ffffff" />
        </TouchableOpacity>
      </View>

      <View style={styles.emptyContainer}>
        <Ionicons name="print-outline" size={64} color="#ccc" />
        <Text style={styles.emptyText}>Print Settings</Text>
        <Text style={styles.emptySubtext}>This feature will be available shortly</Text>
      </View>

      <ComingSoonModal
        visible={showComingSoon}
        onClose={() => {
          setShowComingSoon(false);
          router.back();
        }}
        message="Print Settings feature will be available shortly."
      />
    </SafeAreaView>
  );
};

export default Print_settings;

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: PRIMARY,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: {
    marginRight: 12,
    padding: 4,
  },
  headerTitle: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: '700',
  },
  searchButton: {
    padding: 4,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 20,
    fontWeight: '600',
    color: '#333',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
  },
});


