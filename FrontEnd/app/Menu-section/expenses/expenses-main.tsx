import React from "react";
import { View, Text, StyleSheet, TouchableOpacity, FlatList, ActivityIndicator, Modal, Platform } from "react-native";
import { Button } from "react-native-paper";
import Icon from "react-native-vector-icons/MaterialIcons";
import { SafeAreaView } from "react-native-safe-area-context";
import DateTimePicker from '@react-native-community/datetimepicker';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import ExpenseCard from "./_components/ExpenseCard";
import { useExpensesList } from "../../../hooks/expenses/useExpensesList";
import { formatDateForDisplay } from "./_utils/expenseUtils";

const ExpenseScreen = () => {
  const router = useRouter();
  const {
    state: {
      loading,
      filteredExpenses,
      selectedCategory,
      startDate,
      endDate,
      showCategoryModal,
      showStartDatePicker,
      showEndDatePicker,
      categories,
      hasActiveFilters,
      totalAmount,
    },
    actions: {
      loadExpenses,
      setSelectedCategory,
      setStartDate,
      setEndDate,
      setShowCategoryModal,
      setShowStartDatePicker,
      setShowEndDatePicker,
      handleStartDateChange,
      handleEndDateChange,
      clearFilters,
    },
  } = useExpensesList();

  if (loading) {
    return (
      <SafeAreaView style={styles.safeArea} edges={["top"]}>
        <View style={[styles.container, { justifyContent: "center", alignItems: "center" }]}>
          <ActivityIndicator size="large" color="#c6040a" />
          <Text style={{ marginTop: 10, color: "#666" }}>Loading expenses...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} activeOpacity={0.7}>
          <Icon name="arrow-back" size={24} color="#000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Expenses</Text>
        <TouchableOpacity activeOpacity={0.7}>
          <Icon name="search" size={22} color="#000" />
        </TouchableOpacity>
      </View>

      {/* Filters Section */}
      <View style={styles.filtersContainer}>
        <View style={styles.filtersRow}>
          {/* Category Filter */}
          <TouchableOpacity
            style={[styles.filterButton, selectedCategory && styles.filterButtonActive]}
            onPress={() => setShowCategoryModal(true)}
            activeOpacity={0.7}
          >
            <Icon name="category" size={18} color={selectedCategory ? "#fff" : "#666"} />
            <Text style={[styles.filterButtonText, selectedCategory && styles.filterButtonTextActive]}>
              {selectedCategory || 'Category'}
            </Text>
            {selectedCategory && (
              <TouchableOpacity
                onPress={(e) => {
                  e.stopPropagation();
                  setSelectedCategory(null);
                }}
                style={styles.filterCloseButton}
              >
                <Icon name="close" size={16} color="#fff" />
              </TouchableOpacity>
            )}
          </TouchableOpacity>

          {/* Start Date Filter */}
          <TouchableOpacity
            style={[styles.filterButton, startDate && styles.filterButtonActive]}
            onPress={() => setShowStartDatePicker(true)}
            activeOpacity={0.7}
          >
            <Ionicons name="calendar-outline" size={18} color={startDate ? "#fff" : "#666"} />
            <Text style={[styles.filterButtonText, startDate && styles.filterButtonTextActive]} numberOfLines={1}>
              {formatDateForDisplay(startDate)}
            </Text>
            {startDate && (
              <TouchableOpacity
                onPress={(e) => {
                  e.stopPropagation();
                  setStartDate(null);
                }}
                style={styles.filterCloseButton}
              >
                <Icon name="close" size={16} color="#fff" />
              </TouchableOpacity>
            )}
          </TouchableOpacity>

          {/* End Date Filter */}
          <TouchableOpacity
            style={[styles.filterButton, endDate && styles.filterButtonActive]}
            onPress={() => setShowEndDatePicker(true)}
            activeOpacity={0.7}
          >
            <Ionicons name="calendar-outline" size={18} color={endDate ? "#fff" : "#666"} />
            <Text style={[styles.filterButtonText, endDate && styles.filterButtonTextActive]} numberOfLines={1}>
              {formatDateForDisplay(endDate)}
            </Text>
            {endDate && (
              <TouchableOpacity
                onPress={(e) => {
                  e.stopPropagation();
                  setEndDate(null);
                }}
                style={styles.filterCloseButton}
              >
                <Icon name="close" size={16} color="#fff" />
              </TouchableOpacity>
            )}
          </TouchableOpacity>
        </View>

        {/* Clear Filters */}
        {hasActiveFilters && (
          <TouchableOpacity
            style={styles.clearFiltersButton}
            onPress={clearFilters}
            activeOpacity={0.7}
          >
            <Icon name="clear" size={16} color="#c6040a" />
            <Text style={styles.clearFiltersText}>Clear Filters</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Total Summary Card */}
      <View style={styles.totalCard}>
        <View style={styles.totalCardContent}>
          <View style={styles.totalCardLeft}>
            <Text style={styles.totalLabel}>Total Expenses</Text>
            <Text style={styles.totalCount}>
              {filteredExpenses.length} {filteredExpenses.length === 1 ? 'expense' : 'expenses'}
              {hasActiveFilters && ` (filtered)`}
            </Text>
          </View>
          <View style={styles.totalCardRight}>
            <Text style={styles.totalAmount}>₹ {totalAmount.toFixed(2)}</Text>
          </View>
        </View>
      </View>

      {/* Category Filter Modal */}
      <Modal
        visible={showCategoryModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowCategoryModal(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowCategoryModal(false)}
        >
          <View style={styles.modalContent} onStartShouldSetResponder={() => true}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Category</Text>
              <TouchableOpacity onPress={() => setShowCategoryModal(false)}>
                <Icon name="close" size={24} color="#000" />
              </TouchableOpacity>
            </View>
            <FlatList
              data={['All', ...categories]}
              keyExtractor={(item) => item}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[
                    styles.modalItem,
                    (item === 'All' ? !selectedCategory : selectedCategory === item) && styles.modalItemSelected
                  ]}
                  onPress={() => {
                    setSelectedCategory(item === 'All' ? null : item);
                    setShowCategoryModal(false);
                  }}
                >
                  <Text style={[
                    styles.modalItemText,
                    (item === 'All' ? !selectedCategory : selectedCategory === item) && styles.modalItemTextSelected
                  ]}>
                    {item}
                  </Text>
                  {(item === 'All' ? !selectedCategory : selectedCategory === item) && (
                    <Icon name="check" size={20} color="#c6040a" />
                  )}
                </TouchableOpacity>
              )}
            />
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Date Pickers */}
      {showStartDatePicker && (
        <DateTimePicker
          value={startDate || new Date()}
          mode="date"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={handleStartDateChange}
          maximumDate={endDate || new Date()}
        />
      )}
      {showEndDatePicker && (
        <DateTimePicker
          value={endDate || new Date()}
          mode="date"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={handleEndDateChange}
          minimumDate={startDate || undefined}
          maximumDate={new Date()}
        />
      )}

      {/* Expense Cards List */}
      <FlatList
        data={filteredExpenses}
        renderItem={({ item }) => <ExpenseCard item={item} />}
        keyExtractor={(item) => item.expenseNo}
        contentContainerStyle={styles.listContent}
        refreshing={loading}
        onRefresh={loadExpenses}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Icon name="receipt" size={64} color="#ccc" />
            <Text style={styles.emptyText}>
              {hasActiveFilters ? 'No expenses match your filters' : 'No expenses found'}
            </Text>
            <Text style={styles.emptySubtext}>
              {hasActiveFilters
                ? 'Try adjusting your filters or tap "Clear Filters"'
                : 'Tap the button below to add your first expense'}
            </Text>
            {hasActiveFilters && (
              <TouchableOpacity
                style={styles.clearFiltersButtonInEmpty}
                onPress={clearFilters}
                activeOpacity={0.7}
              >
                <Text style={styles.clearFiltersTextInEmpty}>Clear Filters</Text>
              </TouchableOpacity>
            )}
          </View>
        }
      />

      {/* Add Expense Button */}
      <TouchableOpacity
        style={styles.addButton}
        onPress={() => router.push('/Menu-section/expenses/add-expenses')}
        activeOpacity={0.8}
      >
        <Icon name="add" size={18} color="#fff" />
        <Text style={styles.addButtonText}>Add Expense</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
};

export default ExpenseScreen;

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#f5f7fa",
  },
  container: {
    flex: 1,
    backgroundColor: "#fff",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#fff",
    paddingHorizontal: 16,
    paddingVertical: 12,
    minHeight: 56,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#000",
    letterSpacing: 0.3,
  },
  totalCard: {
    backgroundColor: "#fff",
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 12,
    borderRadius: 16,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  totalCardContent: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  totalCardLeft: {
    flex: 1,
  },
  totalCardRight: {
    alignItems: "flex-end",
  },
  totalLabel: {
    fontSize: 14,
    color: "#666",
    fontWeight: "500",
    marginBottom: 4,
  },
  totalAmount: {
    fontSize: 20,
    fontWeight: "700",
    color: "#c6040a",
    letterSpacing: 0.5,
  },
  totalCount: {
    fontSize: 12,
    color: "#999",
    fontWeight: "500",
  },
  filtersContainer: {
    backgroundColor: "#fff",
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginTop: 8,
    marginBottom: 8,
  },
  filtersRow: {
    flexDirection: "row",
    gap: 8,
    flexWrap: "wrap",
  },
  filterButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 7,
    paddingVertical: 5,
    borderRadius: 20,
    backgroundColor: "#f5f5f5",
    borderWidth: 1,
    borderColor: "#e0e0e0",
    gap: 6,
    minWidth: 100,
  },
  filterButtonActive: {
    backgroundColor: "#c6040a",
    borderColor: "#c6040a",
  },
  filterButtonText: {
    fontSize: 10,
    color: "#666",
    fontWeight: "500",
    flex: 1,
  },
  filterButtonTextActive: {
    color: "#fff",
    fontWeight: "600",
  },
  filterCloseButton: {
    marginLeft: 4,
    padding: 2,
  },
  clearFiltersButton: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    marginTop: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    gap: 6,
  },
  clearFiltersText: {
    fontSize: 13,
    color: "#c6040a",
    fontWeight: "600",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContent: {
    backgroundColor: "#fff",
    borderRadius: 16,
    width: "85%",
    maxHeight: "70%",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#000",
  },
  modalItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  modalItemSelected: {
    backgroundColor: "#fff5f5",
  },
  modalItemText: {
    fontSize: 16,
    color: "#333",
    fontWeight: "500",
  },
  modalItemTextSelected: {
    color: "#c6040a",
    fontWeight: "600",
  },
  clearFiltersButtonInEmpty: {
    marginTop: 16,
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: "#c6040a",
    borderRadius: 20,
  },
  clearFiltersTextInEmpty: {
    fontSize: 14,
    color: "#fff",
    fontWeight: "600",
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 200, // Leave room for button & footer
  },
  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 60,
    paddingHorizontal: 32,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: "600",
    color: "#666",
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: "#999",
    textAlign: "center",
  },
  addButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#c6040a",
    borderRadius: 28,
    paddingVertical: 14,
    paddingHorizontal: 24,
    position: "absolute",
    bottom: 130,
    alignSelf: "center",
    shadowColor: "#c6040a",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 8,
    zIndex: 10,
  },
  addButtonText: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "700",
    marginLeft: 8,
    letterSpacing: 0.5,
  },
});
