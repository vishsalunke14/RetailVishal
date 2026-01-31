import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Button } from 'react-native-paper';
import { TextInput, Menu, Divider } from 'react-native-paper';
import { Icon } from 'react-native-elements';
import DiscountPercentage from '../Components/DiscountPercentage';
import SalePriceInputField from '../Components/SalePriceInputField';

const ServicesForm = () => {
    const [serviceRate, setServiceRate] = React.useState('');
    const [discount, setDiscount] = React.useState('');
    const [discountType, setDiscountType] = React.useState('Percentage');
    const [serviceDescription, setServiceDescription] = React.useState('');
    const [taxMenuVisible, setTaxMenuVisible] = React.useState(false);
    const [selectedTax, setSelectedTax] = React.useState('None');
    const [selectedTaxType, setSelectedTaxType] = React.useState('Without Tax');

    const taxOptions = [
        { label: 'None', value: 'None' },
        { label: 'GST 5%', value: 'GST 5%' },
        { label: 'GST 12%', value: 'GST 12%' },
        { label: 'GST 18%', value: 'GST 18%' },
        { label: 'GST 28%', value: 'GST 28%' },
        { label: 'VAT 5%', value: 'VAT 5%' },
    ];

    const openTaxMenu = () => setTaxMenuVisible(true);
    const closeTaxMenu = () => setTaxMenuVisible(false);

    const handleTaxSelect = (tax: string) => {
        setSelectedTax(tax);
        closeTaxMenu();
    };

    return (
        <View style={styles.container}>
            <Divider style={styles.divider} />
            <Text style={styles.sectionTitle}>Service Details</Text>

            {/* Service Rate */}
            <View style={styles.inputGroup}>
                <SalePriceInputField
                    salePrice={serviceRate}
                    onChangePrice={setServiceRate}
                    selectedTaxType={selectedTaxType}
                    onSelectTaxType={setSelectedTaxType}
                />
            </View>

            {/* Discount */}
            <View style={styles.inputGroup}>
                <DiscountPercentage
                    salePrice={discount}
                    onChangePrice={setDiscount}
                    selectedTaxType={discountType}
                    onSelectTaxType={setDiscountType}
                />
            </View>

            <Button
                    icon="plus-circle-outline"
                    mode="text"
                    onPress={() => { }}
                    style={styles.addButton}
                    labelStyle={styles.addButtonLabel}
                  >
                    Add Wholesale Price
                  </Button>

            <Divider style={styles.divider}  />

            {/* Tax Section */}
            <Text style={styles.sectionTitle}>Taxes</Text>
            <Menu
                visible={taxMenuVisible}
                onDismiss={closeTaxMenu}
                anchor={
                    <TouchableOpacity
                        style={styles.dropdown}
                        onPress={openTaxMenu}
                    >
                        <Text
                            style={[
                                styles.dropdownText,
                                selectedTax === 'Select Tax' && styles.placeholderText,
                            ]}
                        >
                            {selectedTax}
                        </Text>
                        <Icon name="keyboard-arrow-down" size={20} color="#666" />
                    </TouchableOpacity>
                }
            >
                {taxOptions.map((tax) => (
                    <Menu.Item
                        key={tax.value}
                        onPress={() => handleTaxSelect(tax.label)}
                        title={tax.label}
                    />
                ))}
            </Menu>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        marginTop: 16,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: '600',
        marginBottom: 12,
        color: '#333',
    },
    inputGroup: {
        marginBottom: 16,
    },
    inputLabel: {
        fontSize: 14,
        marginBottom: 6,
        color: '#555',
    },
    textInput: {
        backgroundColor: '#fff',
    },
    multilineInput: {
        minHeight: 100,
        textAlignVertical: 'top',
    },
    divider: {
        marginVertical: 16,
    },
    dropdown: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: '#fff',
        borderWidth: 1,
        borderColor: '#e0e0e0',
        borderRadius: 4,
        paddingHorizontal: 12,
        paddingVertical: 10,
        height: 48,
    },
    dropdownText: {
        fontSize: 16,
        color: '#1a1a1a',
    },
    placeholderText: {
        color: '#999',
    },
    // add wholesale price 
    addButton: {
        alignSelf: 'flex-start',
        marginBottom: 16,
      },
      addButtonLabel: {
        fontSize: 14,
        color: '#1a73e8',
        fontWeight: '500',
      },
      addButtonContent: {
        flexDirection: 'row-reverse',
    },
});

export default ServicesForm;
