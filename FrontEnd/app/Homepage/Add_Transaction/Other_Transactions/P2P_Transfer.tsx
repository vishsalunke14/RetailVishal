import React from 'react';
import { View, Text, TextInput, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { PageHeader } from '../Components/PageHeader';
import { DatePickerButton } from '../Components/DatePickerButton';
import { PartySelector } from '../Components/PartySelector';
import { ReceivedPaidToggle } from '../Components/ReceivedPaidToggle';
import { useDatePicker } from '@/hooks/useDatePicker';

const P2P_Transfer: React.FC = () => {
  const { date, setDate } = useDatePicker('25/11/2025');
  const [partyA, setPartyA] = React.useState('');
  const [partyB, setPartyB] = React.useState('');
  const [partyList, setPartyList] = React.useState([
    'John Traders',
    'ABC Suppliers',
    'XYZ Retailers',
    'MNO Wholesales',
    'Cash Account',
  ]);
  const [aIsReceived, setAIsReceived] = React.useState(true);
  const [bIsReceived, setBIsReceived] = React.useState(false);
  const [amountA, setAmountA] = React.useState('');
  const [amountB, setAmountB] = React.useState('');
  const [note, setNote] = React.useState('');

  const sanitizeDecimal = (text: string) => {
    let cleaned = text.replace(/[^0-9.]/g, '');
    const parts = cleaned.split('.');
    if (parts.length > 2) cleaned = parts[0] + '.' + parts.slice(1).join('');
    return cleaned;
  };

  const handlePartyAToggle = (isReceived: boolean) => {
    setAIsReceived(isReceived);
    setBIsReceived(!isReceived);
  };

  const handlePartyBToggle = (isReceived: boolean) => {
    setBIsReceived(isReceived);
    setAIsReceived(!isReceived);
  };

  const handleAmountAChange = (value: string) => {
    const cleaned = sanitizeDecimal(value);
    setAmountA(cleaned);
    setAmountB(cleaned);
  };

  const handleAmountBChange = (value: string) => {
    const cleaned = sanitizeDecimal(value);
    setAmountB(cleaned);
    setAmountA(cleaned);
  };

  const addNewParty = (name: string) => {
    setPartyList((prev) => [...prev, name]);
  };

  return (
    <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
      <PageHeader title="Party To Party Transfer" />

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.dateSection}>
          <Text style={styles.dateLabel}>Date:</Text>
          <DatePickerButton value={date} onChange={setDate} />
        </View>

        <View style={styles.card}>
          <PartySelector
            value={partyA}
            onChange={setPartyA}
            parties={partyList}
            onAddParty={addNewParty}
          />
          <View style={styles.row2}>
            <ReceivedPaidToggle isReceived={aIsReceived} onToggle={handlePartyAToggle} />
            <View style={styles.amountContainer}>
              <TextInput
                style={styles.amountInput}
                keyboardType="numeric"
                placeholder="Amount"
                value={amountA}
                onChangeText={handleAmountAChange}
              />
            </View>
          </View>
        </View>

        <View style={styles.card}>
          <PartySelector
            value={partyB}
            onChange={setPartyB}
            parties={partyList}
            onAddParty={addNewParty}
          />
          <View style={styles.row2}>
            <ReceivedPaidToggle isReceived={bIsReceived} onToggle={handlePartyBToggle} />
            <View style={styles.amountContainer}>
              <TextInput
                style={styles.amountInput}
                keyboardType="numeric"
                placeholder="Amount"
                value={amountB}
                onChangeText={handleAmountBChange}
              />
            </View>
          </View>
        </View>

        <View style={styles.noteRow}>
          <TextInput
            style={styles.noteInput}
            placeholder="Add Note"
            multiline
            value={note}
            onChangeText={setNote}
            placeholderTextColor="#999"
          />
          <TouchableOpacity style={styles.imageTile}>
            <Ionicons name="image-outline" size={28} color="#c6040a" />
            <Ionicons name="add-circle" size={16} color="#c6040a" style={{ position: 'absolute', right: 4, top: 4 }} />
          </TouchableOpacity>
        </View>
      </ScrollView>

      <SafeAreaView style={styles.footer} edges={["bottom"]}>
        <TouchableOpacity style={styles.saveNewButton}>
          <Text style={styles.saveNewText}>Save & New</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.saveButton}>
          <Text style={styles.saveText}>Save</Text>
        </TouchableOpacity>
      </SafeAreaView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F5' },
  content: { flex: 1 },
  dateSection: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  dateLabel: { fontSize: 14, fontWeight: '600', color: '#333' },
  card: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 16,
    marginHorizontal: 16,
    marginTop: 12,
  },
  row2: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    gap: 12,
  },
  amountContainer: { flex: 1 },
  amountInput: {
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    color: '#333',
  },
  noteRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 12,
    marginHorizontal: 16,
    marginTop: 16,
  },
  noteInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    padding: 12,
    minHeight: 90,
    fontSize: 14,
    color: '#333',
  },
  imageTile: {
    width: 90,
    height: 90,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f9f9f9',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
  },
  saveNewButton: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    paddingHorizontal: 20,
    paddingVertical: 12,
    flex: 1,
    marginRight: 8,
    alignItems: 'center',
  },
  saveNewText: { fontSize: 16, fontWeight: '500', color: '#333' },
  saveButton: {
    backgroundColor: '#c6040a',
    borderRadius: 8,
    paddingHorizontal: 20,
    paddingVertical: 12,
    flex: 1,
    alignItems: 'center',
  },
  saveText: { fontSize: 16, fontWeight: '500', color: '#fff' },
});

export default P2P_Transfer;
