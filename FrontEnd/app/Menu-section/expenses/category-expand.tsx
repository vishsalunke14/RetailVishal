import React, { useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import Icon from 'react-native-vector-icons/Feather';
import { useLocalSearchParams, router } from 'expo-router';
import ExpenseCategoryModal from './_model/add-expense-category';
import { useCategoryExpenses } from '../../../hooks/expenses/useCategoryExpenses';

export default function CategoryExpandScreen() {
    const params = useLocalSearchParams();
    const category = (params?.category as string) || 'Expense';
    const [editModalVisible, setEditModalVisible] = useState(false);
    const { expenses, loading, total } = useCategoryExpenses(category);

    return (
        <View style={styles.container}>
            {/* Header */}
            <View style={styles.headerRow}>
                <TouchableOpacity onPress={() => router.back()}>
                    <Icon name="arrow-left" size={22} color="#000" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>{category}</Text>

                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 15 }}>
                    <Icon name="search" size={20} color="#000" />
                    <TouchableOpacity onPress={() => setEditModalVisible(true)}>
                        <Icon name="edit" size={20} color="#000" />
                    </TouchableOpacity>
                </View>
            </View>

            {/* Total */}
            <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>Total:</Text>
                <Text style={styles.totalValue}>₹ {total.toFixed(1)}</Text>
            </View>

            {/* List */}
            {loading ? (
                <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', paddingVertical: 40 }}>
                    <ActivityIndicator size="large" color="#c6040a" />
                    <Text style={{ marginTop: 10, color: '#666' }}>Loading expenses...</Text>
                </View>
            ) : (
                <FlatList
                    data={expenses}
                    keyExtractor={(item) => item.id}
                    contentContainerStyle={{ paddingBottom: 100 }}
                    refreshing={loading}
                    onRefresh={() => { }}
                    ListEmptyComponent={
                        <View style={{ paddingVertical: 24 }}>
                            <Text style={{ color: '#666' }}>No expenses found</Text>
                        </View>
                    }
                    renderItem={({ item }) => (
                        <TouchableOpacity
                            style={styles.row}
                            onPress={() =>
                                router.push({
                                    pathname: '/Menu-section/expenses/add-expenses',
                                    params: { expenseId: item.id, mode: 'view', category },
                                })
                            }
                        >
                            <View>
                                <Text style={styles.title}>{item.title}</Text>
                                <Text style={styles.sub}>{`Amount : ₹ ${item.amount.toFixed(2)}`}</Text>
                            </View>
                            <View style={{ alignItems: 'flex-end' }}>
                                <Text style={styles.sub}>{item.date}</Text>
                                <Icon name="more-vertical" size={18} color="#777" />
                            </View>
                        </TouchableOpacity>
                    )}
                />
            )}

            {/* Add Expense Button */}
            <TouchableOpacity
                style={styles.addBtn}
                onPress={() => router.push({ pathname: '/Menu-section/expenses/add-expenses', params: { category } })}
            >
                <Icon name="plus" size={18} color="#fff" />
                <Text style={styles.addBtnText}>Add Expenses</Text>
            </TouchableOpacity>

            {/* Inline Category Edit Modal */}
            <ExpenseCategoryModal
                visible={editModalVisible}
                initialCategory={category}
                onClose={() => setEditModalVisible(false)}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#fff', paddingHorizontal: 16, paddingTop: 40 },
    headerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingBottom: 12,
        borderBottomWidth: 1,
        borderColor: '#eee',
    },
    headerTitle: { fontSize: 18, color: '#000', fontWeight: '700' },
    totalRow: { flexDirection: 'row', justifyContent: 'flex-end', paddingVertical: 10 },
    totalLabel: { color: '#000', fontWeight: '600', marginRight: 6 },
    totalValue: { color: '#2576E0', fontWeight: '700' },
    row: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingVertical: 14,
        borderBottomWidth: 1,
        borderColor: '#eee',
    },
    title: { color: '#000', fontSize: 16, fontWeight: '600' },
    sub: { color: '#333', marginTop: 4 },
    addBtn: {
        position: 'absolute',
        bottom: 24,
        left: 16,
        right: 16,
        backgroundColor: '#c6040a',
        borderRadius: 28,
        height: 56,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
    },
    addBtnText: { color: '#fff', fontWeight: '700', marginLeft: 8 },
});


