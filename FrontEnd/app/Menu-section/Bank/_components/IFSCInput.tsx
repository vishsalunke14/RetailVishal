import React from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import Ionicons from "@expo/vector-icons/Ionicons";
import { useAppAlert } from '@/components/App_Components/AppAlertProvider';

interface IFSCInputProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
}

const IFSCInput: React.FC<IFSCInputProps> = ({ label, value, onChange }) => {
  const { showAlert } = useAppAlert();
  const handleSearch = () => {
    // TODO: Implement IFSC code lookup
    showAlert({
      type: 'info',
      title: 'Info',
      message: 'IFSC code lookup feature coming soon',
    });
  };

  return (
    <View style={styles.inputGroup}>
      <Text style={styles.inputLabel}>{label}</Text>
      <View style={styles.ifscContainer}>
        <TextInput
          style={[styles.textInput, styles.ifscInput]}
          placeholder="IFSC Code"
          placeholderTextColor="#999"
          value={value}
          onChangeText={onChange}
          autoCapitalize="characters"
        />
        <TouchableOpacity
          style={styles.searchIconButton}
          onPress={handleSearch}
          activeOpacity={0.7}
        >
          <Ionicons name="search-outline" size={20} color="#666" />
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  inputGroup: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 14,
    color: "#666",
    marginBottom: 8,
    fontWeight: "500",
  },
  ifscContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#1A73E8",
    borderRadius: 8,
  },
  textInput: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#1A73E8",
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: "#000",
  },
  ifscInput: {
    flex: 1,
    borderWidth: 0,
  },
  searchIconButton: {
    padding: 12,
  },
});

export default IFSCInput;

