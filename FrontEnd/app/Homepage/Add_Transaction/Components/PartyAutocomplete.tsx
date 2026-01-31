import React from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { usePartyAutocomplete, Party, PartyType } from '../Hooks/usePartyAutocomplete';

interface PartyAutocompleteProps {
  value: string;
  onChange: (name: string) => void;
  onSelectParty?: (party: Party) => void;
  partyType?: PartyType;
  userId: number | null;
  placeholder?: string;
  label?: string;
  showBalance?: boolean;
  showTypeBadge?: boolean;
  required?: boolean;
  onAddNewParty?: () => void;
}

export const PartyAutocomplete: React.FC<PartyAutocompleteProps> = ({
  value,
  onChange,
  onSelectParty,
  partyType = 'both',
  userId,
  placeholder = 'Party Name',
  label,
  showBalance = false,
  showTypeBadge = false,
  required = false,
  onAddNewParty,
}) => {
  const {
    partyName,
    setPartyName,
    suggestions,
    showSuggestions,
    isLoading,
    partyBalance,
    selectParty,
  } = usePartyAutocomplete({
    partyType,
    userId,
  });

  React.useEffect(() => {
    setPartyName(value);
  }, [value]);

  const handleSelect = (party: Party) => {
    selectParty(party);
    onChange(party.name);
    onSelectParty?.(party);
  };

  const handleAddNew = () => {
    if (onAddNewParty) {
      onAddNewParty();
    } else {
      router.push({
        pathname: '/Party Details/Parties/PartyFrom',
        params: { partyName: partyName },
      } as any);
    }
  };

  return (
    <View style={styles.container}>
      {label && <Text style={styles.label}>{label}</Text>}
      <View style={styles.inputContainer}>
        <View style={[styles.inputWrapper, required && !partyName && styles.inputRequired]}>
          <TextInput
            style={styles.input}
            value={partyName}
            onChangeText={(text) => {
              setPartyName(text);
              onChange(text);
            }}
            placeholder={placeholder}
            placeholderTextColor="#999"
          />
          {isLoading && (
            <ActivityIndicator size="small" color="#c6040a" style={styles.loader} />
          )}
        </View>
        {showSuggestions && suggestions.length > 0 && (
          <View style={styles.suggestionsContainer}>
            <ScrollView
              style={styles.suggestionsScrollView}
              keyboardShouldPersistTaps="handled"
              nestedScrollEnabled
            >
              {(onAddNewParty || !onAddNewParty) && (
                <TouchableOpacity style={styles.addPartyButton} onPress={handleAddNew}>
                  <Ionicons name="add-circle-outline" size={20} color="#c6040a" />
                  <Text style={styles.addPartyText}>Add New Party</Text>
                </TouchableOpacity>
              )}
              {suggestions.map((party) => (
                <TouchableOpacity
                  key={`${party.type}-${party.id}`}
                  style={styles.suggestionItem}
                  onPress={() => handleSelect(party)}
                >
                  <View style={styles.suggestionContent}>
                    <View style={styles.suggestionNameRow}>
                      <Text style={styles.suggestionName}>{party.name}</Text>
                      {showTypeBadge && (
                        <View style={[
                          styles.typeBadge,
                          party.type === 'customer' ? styles.typeBadgeCustomer : styles.typeBadgeSupplier
                        ]}>
                          <Text style={[
                            styles.typeBadgeText,
                            party.type === 'customer' ? styles.typeBadgeTextCustomer : styles.typeBadgeTextSupplier
                          ]}>
                            {party.type === 'customer' ? 'C' : 'S'}
                          </Text>
                        </View>
                      )}
                    </View>
                    {party.phone && (
                      <Text style={styles.suggestionPhone}>{party.phone}</Text>
                    )}
                  </View>
                  {showBalance && party.balance !== undefined && (
                    <Text style={[
                      styles.balance,
                      party.balance < 0 && styles.balanceNegative
                    ]}>
                      ₹{party.balance.toFixed(2)}
                    </Text>
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 12,
    position: 'relative',
    zIndex: 1,
  },
  label: {
    fontSize: 12,
    color: '#9aa0a6',
    marginBottom: 6,
  },
  inputContainer: {
    position: 'relative',
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  inputRequired: {
    borderWidth: 2,
    borderColor: '#c6040a',
  },
  input: {
    flex: 1,
    fontSize: 14,
    color: '#333',
  },
  loader: {
    marginLeft: 8,
  },
  suggestionsContainer: {
    marginTop: 4,
    backgroundColor: '#fff',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    maxHeight: 200,
    zIndex: 1000,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  suggestionsScrollView: {
    maxHeight: 200,
  },
  suggestionItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  suggestionContent: {
    flex: 1,
  },
  suggestionNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  suggestionName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 2,
  },
  suggestionPhone: {
    fontSize: 12,
    color: '#666',
  },
  balance: {
    fontSize: 14,
    fontWeight: '600',
    color: '#28a745',
    marginLeft: 8,
  },
  balanceNegative: {
    color: '#dc3545',
  },
  addPartyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
    backgroundColor: '#fff7f7',
  },
  addPartyText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#c6040a',
    marginLeft: 8,
  },
  typeBadge: {
    width: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  typeBadgeCustomer: {
    backgroundColor: '#e3f2fd',
  },
  typeBadgeSupplier: {
    backgroundColor: '#fff3e0',
  },
  typeBadgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  typeBadgeTextCustomer: {
    color: '#1976d2',
  },
  typeBadgeTextSupplier: {
    color: '#f57c00',
  },
});

