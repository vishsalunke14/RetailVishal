import * as React from 'react';
import { StyleSheet, View, Modal, Pressable, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

export type PeriodOption =
  | 'Today'
  | 'This Week'
  | 'This Month'
  | 'This Quarter'
  | 'This Financial Year'
  | 'Custom';

export interface DaysProps {
  visible: boolean;
  selected?: PeriodOption;
  onSelect: (value: PeriodOption) => void;
  onClose: () => void;
}

const OPTIONS: PeriodOption[] = [
  'Today',
  'This Week',
  'This Month',
  'This Quarter',
  'This Financial Year',
  'Custom',
];

export default function Days({ visible, selected = 'This Month', onSelect, onClose }: DaysProps) {
  // On web, when opening the modal, ensure any previously focused element
  // is blurred to avoid keeping focus inside an aria-hidden ancestor.
  React.useEffect(() => {
    if (visible) {
      try {
        // @ts-ignore: document may not exist in native
        const active = typeof document !== 'undefined' ? (document.activeElement as any) : null;
        active?.blur?.();
      } catch {}
    }
  }, [visible]);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      {/* Scrim */}
      <Pressable style={styles.scrim} onPress={onClose} />

      {/* Bottom Sheet */}
      <SafeAreaView style={styles.container} edges={["bottom"]}>
        <View style={styles.sheet}>
          {/* Header */}
          <View style={styles.headerRow}>
            <Text style={styles.headerTitle}>Select</Text>
            <Pressable onPress={onClose} hitSlop={12}>
              <Ionicons name="close" size={24} color="#444" />
            </Pressable>
          </View>

          {/* Options */}
          {OPTIONS.map((opt) => (
            <Pressable
              key={opt}
              style={({ pressed }) => [styles.itemRow, pressed && { opacity: 0.7 }]}
              onPress={() => onSelect(opt)}
            >
              <Text style={styles.itemText}>{opt}</Text>
              {selected === opt ? <View style={styles.dot} /> : <View style={{ width: 12 }} />}
            </Pressable>
          ))}
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  container: {
    justifyContent: 'flex-end',
  },
  sheet: {
    width: '100%',
    borderTopLeftRadius: 25,
    borderTopRightRadius: 25,
    backgroundColor: '#fff',
    paddingBottom: 8,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(0,0,0,0.1)',
  },
  itemText: {
    fontSize: 15,
    color: '#000',
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#1F6FEB',
  },
});
