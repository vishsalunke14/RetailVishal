import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import ComingSoonModal from '../../../components/App_Components/ComingSoonModal';
import { Header } from '../components/Header';
import { EmptyState } from '../components/EmptyState';

export default function PartySetting() {
  const [showComingSoon, setShowComingSoon] = useState(true);

  useEffect(() => {
    setShowComingSoon(true);
  }, []);

  return (
    <SafeAreaView style={styles.screen} edges={["top", "left", "right"]}>
      <Header title="Party Settings" />

      <EmptyState
        icon="people-outline"
        title="Party Settings"
        message="This feature will be available shortly"
      />

      <ComingSoonModal
        visible={showComingSoon}
        onClose={() => {
          setShowComingSoon(false);
          router.back();
        }}
        message="Party Settings feature will be available shortly."
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F5F5F5' },
});
