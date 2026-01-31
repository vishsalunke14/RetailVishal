import React from "react";
import { TouchableOpacity, Text, StyleSheet, GestureResponderEvent, ViewStyle } from "react-native";

type Props = {
  label: string;
  disabled?: boolean;
  onPress?: (event: GestureResponderEvent) => void;
  style?: ViewStyle;
};

const WalletFooterButton: React.FC<Props> = ({ label, disabled, onPress, style }) => {
  return (
    <TouchableOpacity
      style={[
        styles.button,
        disabled ? styles.buttonDisabled : styles.buttonEnabled,
        style,
      ]}
      onPress={onPress}
      activeOpacity={0.8}
      disabled={disabled}
    >
      <Text
        style={[
          styles.buttonText,
          disabled ? styles.buttonTextDisabled : styles.buttonTextEnabled,
        ]}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    borderWidth: 1,
    borderColor: "#c6040a",
    borderRadius: 8,
    paddingVertical: 16,
    paddingHorizontal: 16,
    alignItems: "center",
  },
  buttonEnabled: {
    backgroundColor: "#fff",
  },
  buttonDisabled: {
    backgroundColor: "#E0E0E0",
    borderColor: "#E0E0E0",
  },
  buttonText: {
    fontSize: 16,
    fontWeight: "600",
  },
  buttonTextEnabled: {
    color: "#c6040a",
  },
  buttonTextDisabled: {
    color: "#999",
  },
});

export default WalletFooterButton;

