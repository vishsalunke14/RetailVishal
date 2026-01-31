import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  Modal,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  TouchableWithoutFeedback,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
// Replacing react-native-paper Menu with a simple inline dropdown for reliability inside RN Modal
import { useLocalSearchParams, router } from 'expo-router';
import { createExpenseCategory, type ExpenseCategoryDTO } from "../../../../services/expenseService";
import { useAppAlert } from "@/components/App_Components/AppAlertProvider";

type Props = {
  visible?: boolean;
  initialCategory?: string;
  onClose?: () => void;
  onCategoryCreated?: (category: ExpenseCategoryDTO) => void;
};

export default function ExpenseCategoryModal(props: Props) {
  const { showAlert } = useAppAlert();
  const params = useLocalSearchParams();
  const isControlled = typeof props.visible === 'boolean';
  const [modalVisible, setModalVisible] = useState<boolean>(props.visible ?? false);
  const [expenseType, setExpenseType] = useState("Indirect Expense");
  const [menuVisible, setMenuVisible] = useState(false);
  const [categoryName, setCategoryName] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Screen usage: open automatically if mode=edit
    if (!isControlled && params?.mode === 'edit') {
      setModalVisible(true);
      if (typeof params?.category === 'string') setCategoryName(params.category);
    }
  }, []);

  useEffect(() => {
    if (isControlled) setModalVisible(!!props.visible);
  }, [props.visible]);

  useEffect(() => {
    if (typeof props.initialCategory === 'string') setCategoryName(props.initialCategory);
  }, []);

  const handleSave = async () => {
    // Validate inputs
    if (!categoryName.trim()) {
      showAlert({
        type: 'error',
        title: 'Validation Error',
        message: 'Please enter a category name',
      });
      return;
    }

    if (!expenseType) {
      showAlert({
        type: 'error',
        title: 'Validation Error',
        message: 'Please select an expense type',
      });
      return;
    }

    try {
      setLoading(true);
      
      const categoryData: ExpenseCategoryDTO = {
        categoryName: categoryName.trim(),
        expenseType: expenseType,
      };

      const createdCategory = await createExpenseCategory(categoryData);
      
      // Reset form
      setCategoryName("");
      setExpenseType("Indirect Expense");
      
      // Close modal
      setModalVisible(false);
      
      // Show success message
      showAlert({
        type: 'success',
        title: 'Success',
        message: `Expense category "${createdCategory.categoryName}" created successfully!`,
        primaryLabel: 'OK',
        onPrimaryPress: () => {
          // Callback to notify parent component
          if (props.onCategoryCreated) {
            props.onCategoryCreated(createdCategory);
          }
          if (props.onClose) {
            props.onClose();
          } else {
            router.back();
          }
        },
      });
    } catch (error: any) {
      console.error('Error creating expense category:', error);
      
      let errorMessage = 'Failed to create expense category. Please try again.';
      
      if (error.response?.data) {
        if (typeof error.response.data === 'string') {
          errorMessage = error.response.data;
        } else if (error.response.data.message) {
          errorMessage = error.response.data.message;
        }
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      showAlert({
        type: 'error',
        title: 'Error',
        message: errorMessage,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    if (!loading) {
      setModalVisible(false);
      if (props.onClose) {
        props.onClose();
      } else {
        router.back();
      }
    }
  };

  return (
    <View>
      {/* Popup Modal */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setModalVisible(false)}
      >
        <TouchableWithoutFeedback onPress={handleClose}>
          <View style={styles.overlay} />
        </TouchableWithoutFeedback>

        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Add Expense Category</Text>
            <TouchableOpacity onPress={handleClose} disabled={loading}>
              <Ionicons name="close" size={22} color="#000" />
            </TouchableOpacity>
          </View>

          {/* Expense Category Input */}
          <Text style={styles.label}>Expense Category</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter Expense Category"
            placeholderTextColor="#999"
            value={categoryName}
            onChangeText={setCategoryName}
            editable={!loading}
            autoCapitalize="words"
          />

          {/* Expense Type Dropdown (custom) */}
          <Text style={styles.label}>Expense Type</Text>
          <View>
            <TouchableOpacity
              style={[styles.dropdown, loading && styles.dropdownDisabled]}
              onPress={() => !loading && setMenuVisible((v) => !v)}
              disabled={loading}
            >
              <Text style={styles.dropdownText}>{expenseType}</Text>
              <Ionicons name="chevron-down" size={20} color="#555" />
            </TouchableOpacity>
            {menuVisible && !loading && (
              <View style={styles.dropdownList}>
                {(["Indirect Expense", "Direct Expense"] as const).map((opt) => (
                  <TouchableOpacity
                    key={opt}
                    style={styles.dropdownItem}
                    onPress={() => {
                      setExpenseType(opt);
                      setMenuVisible(false);
                    }}
                  >
                    <Text style={styles.dropdownItemText}>{opt}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>

          {/* Action Buttons */}
          <View style={styles.buttonRow}>
            <TouchableOpacity
              style={[styles.cancelButton, loading && styles.buttonDisabled]}
              onPress={handleClose}
              disabled={loading}
            >
              <Text style={styles.cancelText}>CANCEL</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.saveButton, loading && styles.buttonDisabled]}
              onPress={handleSave}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Text style={styles.saveText}>SAVE</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: "#fff",
    justifyContent: "center",
  },
  openButton: {
    backgroundColor: "#007BFF",
    paddingVertical: 12,
    borderRadius: 10,
  },
  openButtonText: {
    color: "#fff",
    fontSize: 16,
    textAlign: "center",
  },
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
  },
  modalContainer: {
    position: "absolute",
    top: "25%",
    alignSelf: "center",
    width: "90%",
    backgroundColor: "#fff",
    borderRadius: 10,
    padding: 20,
    elevation: 10,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 15,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#000",
  },
  label: {
    fontSize: 14,
    color: "#444",
    marginTop: 10,
  },
  input: {
    borderWidth: 1,
    borderColor: "#bbb",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 14,
    marginTop: 4,
  },
  dropdown: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#bbb",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginTop: 4,
  },
  dropdownDisabled: {
    opacity: 0.6,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  dropdownList: {
    borderWidth: 1,
    borderColor: '#bbb',
    borderRadius: 8,
    marginTop: 4,
    overflow: 'hidden',
    backgroundColor: '#fff',
  },
  dropdownItem: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  dropdownItemText: {
    color: '#333',
    fontSize: 14,
  },
  dropdownText: {
    fontSize: 14,
    color: "#333",
  },
  buttonRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 20,
  },
  cancelButton: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#007BFF",
    paddingVertical: 10,
    borderRadius: 8,
    marginRight: 10,
  },
  saveButton: {
    flex: 1,
    backgroundColor: "#007BFF",
    paddingVertical: 10,
    borderRadius: 8,
  },
  cancelText: {
    color: "#007BFF",
    textAlign: "center",
    fontWeight: "600",
  },
  saveText: {
    color: "#fff",
    textAlign: "center",
    fontWeight: "600",
  },
});
