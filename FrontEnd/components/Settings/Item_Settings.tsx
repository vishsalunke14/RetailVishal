import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import ComingSoonModal from '../../components/App_Components/ComingSoonModal';

const Item_Settings: React.FC = () => {
  const [showComingSoon, setShowComingSoon] = useState(true);

  useEffect(() => {
    setShowComingSoon(true);
  }, []);

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Item Settings</Text>
        <View style={styles.placeholder} />
      </View>

      <View style={styles.topBar} />

      <View style={styles.emptyContainer}>
        <Ionicons name="cube-outline" size={64} color="#ccc" />
        <Text style={styles.emptyText}>Item Settings</Text>
        <Text style={styles.emptySubtext}>This feature will be available shortly</Text>
      </View>

      <ComingSoonModal
        visible={showComingSoon}
        onClose={() => {
          setShowComingSoon(false);
          router.back();
        }}
        message="Item Settings feature will be available shortly."
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#fff',
  },
  headerTitle: { fontSize: 18, fontWeight: '600', color: '#333' },
  placeholder: { width: 24 },
  topBar: { height: 32, backgroundColor: '#e3f2fd' },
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

export default Item_Settings;


