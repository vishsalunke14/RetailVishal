import React from 'react';
import { Modal, Animated, View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useBottomSheetAnimation } from '../Hooks/useBottomSheetAnimation';

type Option = { label: string; icon: React.ReactNode; onPress: () => void };

type Props = {
  title: string;
  visible: boolean;
  options: Option[];
  onClose: () => void;
};

const BottomSheetOptions: React.FC<Props> = ({ title, visible, options, onClose }) => {
  const { slideAnim, opacityAnim, handleClose } = useBottomSheetAnimation(visible, onClose);

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={handleClose}>
      <Animated.View style={[styles.overlay, { opacity: opacityAnim }]}>
        <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={handleClose} />
        <Animated.View style={[styles.sheet, { transform: [{ translateY: slideAnim }] }]}>
          <View style={styles.handleContainer}>
            <View style={styles.handle} />
          </View>
          <View style={styles.header}>
            <Text style={styles.title}>{title}</Text>
            <TouchableOpacity onPress={handleClose} style={styles.closeBtn}>
              <Ionicons name="close" size={22} color="#9CA3AF" />
            </TouchableOpacity>
          </View>
          <View style={styles.optionsSection}>
            {options.map((opt) => (
              <TouchableOpacity key={opt.label} style={styles.optionRow} onPress={opt.onPress}>
                <View style={styles.iconBox}>{opt.icon}</View>
                <Text style={styles.optionLabel}>{opt.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  backdrop: { flex: 1, width: '100%' },
  sheet: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    minHeight: 220,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    paddingBottom: 16,
  },
  handleContainer: { alignItems: 'center', paddingTop: 8, paddingBottom: 4 },
  handle: { width: 32, height: 3, backgroundColor: '#E5E7EB', borderRadius: 2 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
    borderBottomWidth: 0.5,
    borderBottomColor: '#E5E7EB',
  },
  title: { fontSize: 18, fontWeight: '500', color: '#1F2937', letterSpacing: 0.5 },
  closeBtn: { padding: 6, borderRadius: 4 },
  optionsSection: { marginHorizontal: 8, marginTop: 10, marginBottom: 16 },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 18,
    borderBottomWidth: 0.5,
    borderBottomColor: '#F3F4F6',
    paddingHorizontal: 20,
  },
  iconBox: { width: 32, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  optionLabel: { fontSize: 16, color: '#374151', fontWeight: '400', letterSpacing: 0.2 },
});

export default BottomSheetOptions;


