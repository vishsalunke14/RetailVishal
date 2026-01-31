import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, StatusBar, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import CashBalanceCard from './_components/CashBalanceCard';
import TransactionList from './_components/TransactionList';
import AdjustCashModal from './_components/AdjustCashModal';
import { useTransactions } from '../../../hooks/CashInHand/useTransactions';
import { useCashAdjust } from '../../../hooks/CashInHand/useCashAdjust';

const CashInHandMain = () => {
  const router = useRouter();
  const { currentBalance, transactions } = useTransactions();
  const {
    state: {
      isModalVisible,
      type,
      date,
      showDatePicker,
      amount,
      description,
    },
    actions: {
      open,
      close,
      setType,
      setShowDatePicker,
      setAmount,
      setDescription,
      onChangeDate,
      submit,
    },
  } = useCashAdjust();

  return (
    <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.push('/Menu-section/menu')}
          style={styles.backButton}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={24} color="#000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Cash In-Hand</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Current Cash Balance Section */}
        <CashBalanceCard balance={currentBalance} />
        <TransactionList transactions={transactions} />
      </ScrollView>

      {/* Bottom Action Buttons */}
      <SafeAreaView style={styles.bottomButtons} edges={["bottom"]}>
        <TouchableOpacity
          style={styles.bankTransferButton}
          activeOpacity={0.7}
          onPress={() => router.push('/Menu-section/CashInHand/BankTransfer' as any)}
        >
          <Text style={styles.bankTransferText}>Bank Transfer</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.adjustCashButton}
          activeOpacity={0.7}
          onPress={open}
        >
          <Text style={styles.adjustCashText}>Adjust Cash</Text>
        </TouchableOpacity>
      </SafeAreaView>

      <AdjustCashModal
        visible={isModalVisible}
        type={type}
        onSelectType={setType}
        date={date}
        onChangeDate={onChangeDate}
        showDatePicker={showDatePicker}
        setShowDatePicker={setShowDatePicker}
        amount={amount}
        setAmount={setAmount}
        description={description}
        setDescription={setDescription}
        onSubmit={submit}
        onClose={close}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  backButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#000',
  },
  placeholder: {
    width: 32,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 120,
  },
  bottomButtons: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 16,
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
    backgroundColor: '#fff',
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 5,
  },
  bankTransferButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: '#c6040a',
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bankTransferText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#c6040a',
  },
  adjustCashButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 8,
    backgroundColor: '#c6040a',
    alignItems: 'center',
    justifyContent: 'center',
  },
  adjustCashText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
});

export default CashInHandMain;

