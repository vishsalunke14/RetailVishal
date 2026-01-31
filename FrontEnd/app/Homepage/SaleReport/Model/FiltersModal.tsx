import React, { useState } from "react";
import { StyleSheet, View, Text, TouchableOpacity, Animated, Modal } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useBottomSheetAnimation } from "../Hooks/useBottomSheetAnimation";

const txnsTypeOptions = [
  "Sale & Cr.Note",
  "Sale",
  "Credit Note",
  "Sale [Cancelled]"
];
const partyOptions = [
  "All Party",
  "Harshal Thakare"
];

type FiltersModalProps = {
  visible: boolean;
  onClose: () => void;
  onApply: (filters: { txnsType: string; party: string }) => void;
  initialTab?: string;
  initialTxnsType?: string;
  initialParty?: string;
};

const FiltersModal: React.FC<FiltersModalProps> = ({ 
  visible, 
  onClose, 
  onApply, 
  initialTab = "By Txns Type",
  initialTxnsType,
  initialParty,
}) => {
  const [activeTab, setActiveTab] = useState(initialTab);
  const [selectedTxnsType, setSelectedTxnsType] = useState(initialTxnsType || txnsTypeOptions[0]);
  const [selectedParty, setSelectedParty] = useState(initialParty || partyOptions[0]);
  
  const { slideAnim, opacityAnim, handleClose } = useBottomSheetAnimation(visible, onClose);

  const handleReset = () => {
    setSelectedTxnsType(txnsTypeOptions[0]);
    setSelectedParty(partyOptions[0]);
    setActiveTab("By Txns Type");
  };

  const handleApply = () => {
    onApply({ txnsType: selectedTxnsType, party: selectedParty });
    handleClose();
  };

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={handleClose}>
      <Animated.View style={[styles.overlay, { opacity: opacityAnim }]}> 
        <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={handleClose} />
        <Animated.View style={[styles.sheet, { transform: [{ translateY: slideAnim }] }]}> 
          <View style={styles.handleContainer}><View style={styles.handle} /></View>
          <View style={styles.header}>
            <Text style={styles.title}>Filters</Text>
            <TouchableOpacity onPress={handleClose} style={styles.closeBtn}>
              <Ionicons name="close" size={22} color="#9CA3AF" />
            </TouchableOpacity>
          </View>
          <View style={styles.tabsRow}>
            <TouchableOpacity
              style={[styles.tab, activeTab === "By Txns Type" && styles.tabActive]}
              onPress={() => setActiveTab("By Txns Type")}
            >
              <Text style={[styles.tabText, activeTab === "By Txns Type" && styles.tabTextActive]}>By Txns Type</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.tab, activeTab === "By Party" && styles.tabActive]}
              onPress={() => setActiveTab("By Party")}
            >
              <Text style={[styles.tabText, activeTab === "By Party" && styles.tabTextActive]}>By Party</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.optionsSection}>
            {activeTab === "By Txns Type" ? (
              txnsTypeOptions.map(opt => (
                <TouchableOpacity
                  key={opt}
                  style={styles.optionRow}
                  onPress={() => setSelectedTxnsType(opt)}
                >
                  <Text style={styles.optionLabel}>{opt}</Text>
                  <View style={styles.radioOuter}>
                    {selectedTxnsType === opt && <View style={styles.radioInner} />}
                  </View>
                </TouchableOpacity>
              ))
            ) : (
              partyOptions.map(opt => (
                <TouchableOpacity
                  key={opt}
                  style={styles.optionRow}
                  onPress={() => setSelectedParty(opt)}
                >
                  <Text style={styles.optionLabel}>{opt}</Text>
                  <View style={styles.radioOuter}>
                    {selectedParty === opt && <View style={styles.radioInner} />}
                  </View>
                </TouchableOpacity>
              ))
            )}
          </View>
          <View style={styles.footerRow}>
            <TouchableOpacity style={styles.resetBtn} onPress={handleReset}>
              <Text style={styles.resetText}>Reset</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.applyBtn} onPress={handleApply}>
              <Text style={styles.applyText}>Apply</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  backdrop: {
    flex: 1,
    width: '100%',
  },
  sheet: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    minHeight: 340,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    paddingBottom: 16,
  },
  handleContainer: {
    alignItems: 'center',
    paddingTop: 8,
    paddingBottom: 4,
  },
  handle: {
    width: 32,
    height: 3,
    backgroundColor: '#E5E7EB',
    borderRadius: 2,
  },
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
  title: {
    fontSize: 18,
    fontWeight: '500',
    color: '#1F2937',
    letterSpacing: 0.5,
  },
  closeBtn: {
    padding: 6,
    borderRadius: 4,
  },
  tabsRow: {
    flexDirection: 'row',
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    marginHorizontal: 20,
    marginTop: 18,
    marginBottom: 8,
    overflow: 'hidden',
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
  },
  tabActive: {
    backgroundColor: '#fff',
  },
  tabText: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
  },
  tabTextActive: {
    color: '#c6040a',
  },
  optionsSection: {
    marginHorizontal: 20,
    marginTop: 10,
    marginBottom: 16,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    borderBottomWidth: 0.5,
    borderBottomColor: '#F3F4F6',
  },
  optionLabel: {
    fontSize: 15,
    color: '#374151',
    fontWeight: '400',
    letterSpacing: 0.2,
  },
  radioOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#c6040a',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#c6040a',
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginHorizontal: 20,
    marginTop: 10,
  },
  resetBtn: {
    backgroundColor: '#F3F4F6',
    borderRadius: 20,
    paddingHorizontal: 28,
    paddingVertical: 10,
  },
  resetText: {
    color: '#6B7280',
    fontSize: 15,
    fontWeight: '500',
  },
  applyBtn: {
    backgroundColor: '#DC2626',
    borderRadius: 20,
    paddingHorizontal: 28,
    paddingVertical: 10,
  },
  applyText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '500',
  },
});

export default FiltersModal;
