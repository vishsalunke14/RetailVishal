import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, StatusBar, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import LoanCard from './_components/LoanCard';
import LoanHeader from './_components/LoanHeader';
import { formatAmount } from './_utils/loanUtils';

interface LoanAccount {
  id: number;
  accountName: string;
  accountNo: string;
  lender: string;
  openingBalance: number;
}

const LoanAccountList = () => {
  const router = useRouter();

  // Static loan account data (placeholder)
  const loanAccounts: LoanAccount[] = [
    {
      id: 1,
      accountName: 'Business Loan',
      accountNo: 'LOAN001',
      lender: 'HDFC Bank',
      openingBalance: 100000.0,
    },
  ];

  return (
    <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />

      <LoanHeader title="Loan Accounts" />

      {/* Loan Accounts List */}
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {loanAccounts.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="document-text-outline" size={64} color="#999" />
            <Text style={styles.emptyText}>No loan accounts found</Text>
            <Text style={styles.emptySubtext}>Add your first loan account to get started</Text>
          </View>
        ) : (
          loanAccounts.map((account) => <LoanCard key={account.id} account={account} />)
        )}
      </ScrollView>

      {/* Add Button */}
      <SafeAreaView style={styles.addButtonContainer} edges={["bottom"]}>
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => router.push('/Menu-section/LoanAccounts/AddLoanAccount' as any)}
          activeOpacity={0.7}
        >
          <Ionicons name="add" size={24} color="#fff" />
          <Text style={styles.addButtonText}>Add Loan Account</Text>
        </TouchableOpacity>
      </SafeAreaView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 120,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 18,
    color: '#666',
    marginTop: 16,
    fontWeight: '500',
  },
  emptySubtext: {
    fontSize: 14,
    color: '#999',
    marginTop: 8,
  },
  addButtonContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 16,
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 5,
  },
  addButton: {
    backgroundColor: '#c6040a',
    borderRadius: 8,
    paddingVertical: 16,
    paddingHorizontal: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  addButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
});

export default LoanAccountList;

