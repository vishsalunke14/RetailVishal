import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";

type Props = {
  selectedPeriod: string;
  fromDate: string;
  toDate: string;
  onOpenPeriod: () => void;
  onFromPress: () => void;
  onToPress: () => void;
};

const DateRangeRow: React.FC<Props> = ({
  selectedPeriod,
  fromDate,
  toDate,
  onOpenPeriod,
  onFromPress,
  onToPress,
}) => {
  return (
    <View style={styles.container}>
      <View style={styles.row}>
        <TouchableOpacity style={styles.dropdown} onPress={onOpenPeriod}>
          <Text style={styles.dropdownText} numberOfLines={1}>
            {selectedPeriod}
          </Text>
          <Ionicons name="chevron-down" size={16} color="#c6040a" />
        </TouchableOpacity>
        <View style={styles.dateInputs}>
          <TouchableOpacity style={styles.dateInput} onPress={onFromPress} activeOpacity={0.7}>
            <Ionicons name="calendar-outline" size={16} color="#c6040a" />
            <Text style={styles.dateText} numberOfLines={1}>
              {fromDate}
            </Text>
          </TouchableOpacity>
          <Text style={styles.toText}>TO</Text>
          <TouchableOpacity style={styles.dateInput} onPress={onToPress} activeOpacity={0.7}>
            <Ionicons name="calendar-outline" size={16} color="#c6040a" />
            <Text style={styles.dateText} numberOfLines={1}>
              {toDate}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: "#fff",
    margin: 16,
    borderRadius: 8,
    padding: 16,
    borderWidth: 1,
    borderColor: "#e0e0e0",
  },
  row: {
    flexDirection: "row",
    alignItems: "stretch",
    gap: 12,
  },
  dropdown: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: "#e0e0e0",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    width: "35%",
    backgroundColor: "#fff",
    height: 40,
  },
  dropdownText: {
    fontSize: 12,
    color: "#333",
    flex: 1,
    fontWeight: "500",
    marginRight: 8,
  },
  dateInputs: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    gap: 8,
    justifyContent: "space-between",
  },
  dateInput: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#e0e0e0",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    flex: 1,
    backgroundColor: "#fff",
    gap: 6,
    height: 40,
    justifyContent: "flex-start",
  },
  dateText: {
    fontSize: 12,
    color: "#333",
    fontWeight: "500",
    flex: 1,
  },
  toText: {
    fontSize: 12,
    color: "#9aa0a6",
    fontWeight: "500",
    width: 28,
    textAlign: "center",
  },
});

export default DateRangeRow;

