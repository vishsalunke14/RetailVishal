import React from "react";
import {
  Modal,
  View,
  TouchableOpacity,
  ScrollView,
  Text,
  StyleSheet,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

type Props = {
  visible: boolean;
  options: string[];
  selected: string;
  onSelect: (value: string) => void;
  onClose: () => void;
};

const PeriodOptionsModal: React.FC<Props> = ({
  visible,
  options,
  selected,
  onSelect,
  onClose,
}) => {
  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={onClose} />
        <View style={styles.content}>
          <View style={styles.header}>
            <Text style={styles.title}>Select Period</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color="#666" />
            </TouchableOpacity>
          </View>
          <ScrollView style={styles.list}>
            {options.map((option) => (
              <TouchableOpacity
                key={option}
                style={[
                  styles.item,
                  selected === option && styles.itemSelected,
                ]}
                onPress={() => onSelect(option)}
              >
                <Text
                  style={[
                    styles.itemText,
                    selected === option && styles.itemTextSelected,
                  ]}
                >
                  {option}
                </Text>
                {selected === option && (
                  <Ionicons name="checkmark" size={20} color="#c6040a" />
                )}
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "flex-end",
  },
  backdrop: {
    flex: 1,
    width: "100%",
  },
  content: {
    backgroundColor: "#fff",
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingBottom: 20,
    maxHeight: "60%",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
  },
  title: {
    fontSize: 18,
    fontWeight: "600",
    color: "#1F2937",
  },
  list: {
    paddingTop: 8,
  },
  item: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  itemSelected: {
    backgroundColor: "#FEF2F2",
  },
  itemText: {
    fontSize: 16,
    color: "#374151",
    fontWeight: "400",
  },
  itemTextSelected: {
    color: "#c6040a",
    fontWeight: "600",
  },
});

export default PeriodOptionsModal;

