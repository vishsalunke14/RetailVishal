import React from "react";
import { View, Text, TouchableOpacity, StyleSheet, ViewStyle } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";

type Props = {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  rightSlot?: React.ReactNode;
  backgroundColor?: string;
  containerStyle?: ViewStyle;
};

const WalletHeader: React.FC<Props> = ({
  title,
  subtitle,
  onBack,
  rightSlot,
  backgroundColor = "#fff",
  containerStyle,
}) => {
  return (
    <View style={[styles.header, { backgroundColor }, containerStyle]}>
      <TouchableOpacity
        style={styles.backButton}
        onPress={onBack}
        activeOpacity={0.7}
      >
        <Ionicons name="arrow-back" size={24} color="#000" />
      </TouchableOpacity>

      <View style={styles.center}>
        <Text style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>

      {/* Keep spacing/right slot consistent */}
      <View style={styles.rightSlot}>{rightSlot}</View>
    </View>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    minHeight: 56,
  },
  backButton: {
    padding: 4,
    marginRight: 8,
  },
  center: {
    flex: 1,
  },
  title: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#000",
  },
  subtitle: {
    fontSize: 12,
    fontWeight: "500",
    color: "#666",
    marginTop: 2,
  },
  rightSlot: {
    width: 32,
    alignItems: "flex-end",
  },
});

export default WalletHeader;

