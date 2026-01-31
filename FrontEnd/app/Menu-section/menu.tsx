import React, { useState, useEffect } from 'react';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import Footer from '../../components/App_Components/Footer';
import Header from '../../components/App_Components/header';
import { MenuStackParamList } from './routes/routes';
import { useRouter } from 'expo-router';
import { getUserData, removeToken, isAuthenticated, type UserData } from '../../utils/auth';

import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    StatusBar,
    Linking,
    Image,
    Modal,
    Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAppAlert } from '@/components/App_Components/AppAlertProvider';

type MenuScreenNavigationProp = NativeStackNavigationProp<{
    'expense-main': undefined;
    // Add other screen names as needed
}>;

export const MenuScreen: React.FC = () => {
    const { showAlert } = useAppAlert();
    const router = useRouter();
    const navigation = useNavigation<MenuScreenNavigationProp>();
    const [expandedItems, setExpandedItems] = useState<{ [key: string]: boolean }>({});
    const [userData, setUserData] = useState<UserData | null>(null);
    const [loading, setLoading] = useState(true);
    const [showPremiumModal, setShowPremiumModal] = useState(false);

    useEffect(() => {
        const init = async () => {
            const authed = await isAuthenticated();
            if (!authed) {
                router.replace('/Authentication/LogIn');
                return;
            }
            const ud = await getUserData();
            setUserData(ud || null);
            setLoading(false);
        };
        init();
    }, []);

    const handleProfileNavigation = () => {
        router.push('/User-pages/Profile' as any);
    };

    const handleLogout = async () => {
        await removeToken();
        router.replace('/Authentication/LogIn');
    };

    const handleNotificationsPress = () => {
        // TODO: Implement notifications functionality
    };

    const handleSettingsPress = () => {
        // TODO: Navigate to settings page
    };

    const toggleDropdown = (itemId: string) => {
        setExpandedItems(prev => ({
            ...prev,
            [itemId]: !prev[itemId]
        }));
    };

    const businessItems = [
        {
            id: 'Purchase',
            title: 'Purchase',
            icon: 'cart-outline',
            hasDropdown: true,
            dropdownItems: [
                {
                    id: 'purchase',
                    title: 'Purchase',
                    onPress: () => {
                        router.push('/Homepage/Add_Transaction/Purchase_Transactions/Purchase' as any);
                    },
                },
                {
                    id: 'payment-out',
                    title: 'Payment Out',
                    onPress: () => {
                        router.push('/Homepage/Add_Transaction/Purchase_Transactions/Payment-Out' as any);
                    },
                },
                {
                    id: 'purchase-return',
                    title: 'Purchase Return',
                    onPress: () => {
                        router.push('/Homepage/Add_Transaction/Purchase_Transactions/Purchase_Return' as any);
                    },
                },
                {
                    id: 'purchase-order',
                    title: 'Purchase Order',
                    onPress: () => {
                        router.push('/Homepage/Add_Transaction/Purchase_Transactions/Purchase_Order' as any);
                    },
                },
            ],
        },
        {
            id: 'Sale',
            title: 'Sale',
            icon: 'cash-outline',
            hasDropdown: true,
            dropdownItems: [
                {
                    id: 'sale-invoice',
                    title: 'Sale Invoice',
                    onPress: () => {
                        router.push("/Invoice/duplicateCredit");
                    },
                },
                {
                    id: 'payment-in',
                    title: 'Payment In',
                    onPress: () => {
                        router.push('/Homepage/Add_Transaction/Sale_Transaction/Payment-In' as any);
                    },
                },
                {
                    id: 'sale-return',
                    title: 'Sale Return (Credit Note)',
                    onPress: () => {
                        router.push('/Homepage/Add_Transaction/Sale_Transaction/Sale_Return' as any);
                    },
                },
                {
                    id: 'estimate-quotation',
                    title: 'Estimate/Quotation',
                    onPress: () => {
                        router.push('/Homepage/Add_Transaction/Sale_Transaction/Estimate_Quotation' as any);
                    },
                },
                {
                    id: 'sale-order',
                    title: 'Sale Order',
                    onPress: () => {
                        router.push({
                            pathname: '/Homepage/Add_Transaction/Sale_Transaction/UnifiedTransaction',
                            params: {
                                type: 'Sale Order'
                            } as any
                        });
                    },
                },
                {
                    id: 'delivery-chalan',
                    title: 'Delivery Chalan',
                    onPress: () => {
                        router.push({
                            pathname: '/Homepage/Add_Transaction/Sale_Transaction/UnifiedTransaction',
                            params: {
                                type: 'Delivery Challan'
                            } as any
                        });
                    },
                },
                // {
                // id: 'tti-pos',
                // title: 'Tti Pos',
                // onPress: () => {
                //     router.push('/Add_Transaction/Sale_Transaction/Tti_Pos' as any);
                // },
                // },
            ],
        },
        {
            id: 'expense',
            title: 'Expense',
            icon: 'receipt-outline',
            hasArrow: true,
            onPress: () => {
                router.push('/Menu-section/expenses/expenses-main');
            },
        },
        {
            id: 'Reports',
            title: 'Reports & Analysis',
            icon: 'document-text-outline',
            hasDropdown: true,
            dropdownItems: [
                {
                    id: 'aging-report',
                    title: 'Aging Report',
                    onPress: () => {
                        router.push('/Menu-section/reports/AgingReport' as any);
                    },
                },
                {
                    id: 'stock-valuation',
                    title: 'Stock Valuation',
                    onPress: () => {
                        router.push('/Menu-section/reports/StockValuationReport' as any);
                    },
                },
                // {
                //     id: 'item-movement',
                //     title: 'Item Movement',
                //     onPress: () => {
                //         router.push('/reports/ItemMovementReport' as any);
                //     },
                // },
                {
                    id: 'customer-sales',
                    title: 'Customer-wise Sales',
                    onPress: () => {
                        router.push('/Menu-section/reports/CustomerWiseSalesReport' as any);
                    },
                },
                // {
                //     id: 'supplier-purchase',
                //     title: 'Supplier-wise Purchase',
                //     onPress: () => {
                //         router.push('/reports/SupplierWisePurchaseReport' as any);
                //     },
                // },
                // {
                //     id: 'tax-report',
                //     title: 'Tax Report',
                //     onPress: () => {
                //         router.push('/reports/TaxReport' as any);
                //     },
                // },
                // {
                //     id: 'commission-report',
                //     title: 'Commission Report',
                //     onPress: () => {
                //         router.push('/reports/CommissionReport' as any);
                //     },
                // },
                {
                    id: 'expense-category',
                    title: 'Expense Category',
                    onPress: () => {
                        router.push('/reports/ExpenseCategoryReport' as any);
                    },
                },
                {
                    id: 'payment-mode',
                    title: 'Payment Mode',
                    onPress: () => {
                        router.push('/Menu-section/reports/PaymentModeReport' as any);
                    },
                },
                {
                    id: 'credit-period',
                    title: 'Credit Period Analysis',
                    onPress: () => {
                        router.push('/Menu-section/reports/CreditPeriodAnalysis' as any);
                    },
                },
                {
                    id: 'top-selling',
                    title: 'Top Selling Items',
                    onPress: () => {
                        router.push('/Menu-section/reports/TopSellingItemsReport' as any);
                    },
                },
                {
                    id: 'slow-moving',
                    title: 'Slow Moving Items',
                    onPress: () => {
                        router.push('/Menu-section/reports/SlowMovingItemsReport' as any);
                    },
                },
                {
                    id: 'stock-summary',
                    title: 'Stock Summary by Category',
                    onPress: () => {
                        router.push('/Menu-section/reports/StockSummaryByCategory' as any);
                    },
                },
                {
                    id: 'sales-comparison',
                    title: 'Sales Comparison',
                    onPress: () => {
                        router.push('/Menu-section/reports/SalesComparisonReport' as any);
                    },
                },
                {
                    id: 'margin-analysis',
                    title: 'Margin Analysis',
                    onPress: () => {
                        router.push('/Menu-section/reports/MarginAnalysisReport' as any);
                    },
                },
            ],
        },
        {
            id: 'online-store',
            title: 'My Online Store',
            icon: 'storefront-outline',
            hasArrow: true,
            hasPremiumTag: true,
            onPress: () => {
                // Use modal for web compatibility, Alert for native
                if (Platform.OS === 'web') {
                    setShowPremiumModal(true);
                } else {
                    showAlert({
                      type: 'info',
                      title: 'Premium Feature',
                      message: 'My Online Store is a premium feature. Upgrade to access this functionality.',
                      primaryLabel: 'Upgrade',
                      onPrimaryPress: () => {
                        // Add your upgrade/payment logic here
                        showAlert({
                          type: 'info',
                          title: 'Upgrade',
                          message: 'Upgrade functionality coming soon!',
                        });
                      },
                      secondaryLabel: 'Cancel',
                    });
                }
            },
        },
    ];


    const MoreOptions = [
        {
            id: 'Day-book',
            title: 'Day Book',
            icon: 'book-outline',
            hasArrow: true,
            onPress: () => {
                router.push('/Homepage/Show_All/Show_All-Pages/Day_Book' as any);
            },
        },
        {
            id: 'All-Txns-Report',
            title: 'All Txns Report',
            icon: 'document-text-outline',
            hasArrow: true,
            onPress: () => {
                router.push('/Homepage/Show_All/Show_All-Pages/All_Txns_Report' as any);
            },
        },
        {
            id: 'Profit-Loss',
            title: 'Profit & Loss',
            icon: 'trending-up-outline',
            hasArrow: true,
            onPress: () => {
                router.push('/Homepage/Show_All/Show_All-Pages/Profit&Loss' as any);
            },
        },
        {
            id: 'Balance-Sheet',
            title: 'Balance Sheet',
            icon: 'document-attach-outline',
            hasArrow: true,
            hasPremiumTag: true,
            onPress: () => {
                // Use modal for web compatibility, Alert for native
                if (Platform.OS === 'web') {
                    setShowPremiumModal(true);
                } else {
                    showAlert({
                      type: 'info',
                      title: 'Premium Feature',
                      message: 'Balance Sheet is a premium feature. Upgrade to access this functionality.',
                      primaryLabel: 'Upgrade',
                      onPrimaryPress: () => {
                        // Add your upgrade/payment logic here
                        showAlert({
                          type: 'info',
                          title: 'Upgrade',
                          message: 'Upgrade functionality coming soon!',
                        });
                      },
                      secondaryLabel: 'Cancel',
                    });
                }
            },
        }
    ];

    const otherItems = [
        {
            id: 'help',
            title: 'Help & Support',
            icon: 'headset-outline',
            hasDropdown: true,
            dropdownItems: [
                // { id: 'help1', title: 'Customer Care' },
                // { id: 'help2', title: 'Tutorials' },
                {
                    id: 'help3',
                    title: 'ThynkTech India Support',
                    logo: require('../../assets/tti-logo.png'),
                    url: 'https://docs.google.com/forms/d/e/1FAIpQLSd3qD6FlC5pm1ZRroAAcAHa6z4DHlIlCNdt-syCe1FI9auXUw/viewform'
                },
            ]
        },
        {
            id: 'products',
            title: 'Other Products',
            icon: 'cube-outline',
            hasDropdown: true,
            dropdownItems: [
                {
                    id: 'udaanDigital',
                    title: 'Udaan Digital News',
                    logo: require('../../assets/udaan-logo.png'),
                    url: 'https://udaandigital.ltd/',
                },
                {
                    id: 'thynkchat',
                    title: 'Thynkchat - AI Chat Assistant',
                    logo: require('../../assets/thynkchat-logo.png'),
                    url: 'https://thynkchat.ltd/',
                },
                {
                    id: 'SmartBiz by Sakh Store',
                    title: 'SmartBiz by Sakh Store',
                    logo: require('../../assets/sakh-store-logo.png'),
                    url: 'https://smartbiz.ltd/',
                },
            ]
        },
        {
            id: 'rate',
            title: 'Rate this app',
            icon: 'star-outline',
            hasArrow: true,
            onPress: () => {
                router.push('/Menu-section/RateApp/RateApp' as any);
            },
        },
    ];

    const renderMenuItem = (item: any) => (
        <View key={item.id}>
            <TouchableOpacity
                style={styles.menuItem}
                onPress={() => {
                    if (item.onPress) {
                        item.onPress(); // ✅ call the screen navigation
                    } else if (item.hasDropdown) {
                        toggleDropdown(item.id);
                    }
                }}

            >
                <View style={styles.menuItemContent}>
                    <View style={styles.menuItemLeft}>
                        <Ionicons name={item.icon} size={24} color="#666" />
                        <Text style={styles.menuItemText}>{item.title}</Text>
                        {item.hasNewTag && (
                            <View style={styles.newTag}>
                                <Text style={styles.newTagText}>New</Text>
                            </View>
                        )}
                        {item.hasPremiumTag && (
                            <View style={styles.premiumTag}>
                                <Ionicons name="diamond" size={10} color="#FFD700" style={{ marginRight: 2 }} />
                                <Text style={styles.premiumTagText}>Premium</Text>
                            </View>
                        )}
                        {item.hasNotification && (
                            <View style={styles.notificationDot} />
                        )}
                    </View>
                    <Ionicons
                        name={item.hasDropdown ? (expandedItems[item.id] ? 'chevron-up' : 'chevron-down') : 'chevron-forward'}
                        size={20}
                        color="#999"
                    />
                </View>
            </TouchableOpacity>

            {/* Dropdown Items */}
            {item.hasDropdown && expandedItems[item.id] && item.dropdownItems && (
                <View style={styles.dropdownContainer}>
                    {item.dropdownItems.map((dropdownItem: any, index: number) => (
                        <TouchableOpacity
                            key={dropdownItem.id}
                            style={[
                                styles.dropdownItem,
                                index === item.dropdownItems.length - 1 && styles.lastDropdownItem
                            ]}
                            onPress={async () => {
                                if (dropdownItem.url) {
                                    try {
                                        const canOpen = await Linking.canOpenURL(dropdownItem.url);
                                        if (canOpen) {
                                            await Linking.openURL(dropdownItem.url);
                                        } else {
                                            showAlert({
                                              type: 'error',
                                              title: 'Error',
                                              message: 'Unable to open this link.',
                                            });
                                        }
                                    } catch (error) {
                                        showAlert({
                                          type: 'error',
                                          title: 'Error',
                                          message: 'Failed to open support form. Please try again.',
                                        });
                                    }
                                } else if (dropdownItem.onPress) {
                                    dropdownItem.onPress();
                                }
                            }}
                        >
                            <View style={styles.dropdownItemLeft}>
                                {dropdownItem.logo && (
                                    <Image
                                        source={dropdownItem.logo}
                                        style={styles.productLogo}
                                        resizeMode="contain"
                                    />
                                )}
                                <Text style={styles.dropdownItemText}>{dropdownItem.title}</Text>
                            </View>
                            <Ionicons name="chevron-forward" size={16} color="#999" />
                        </TouchableOpacity>
                    ))}
                </View>
            )}
        </View>
    );

    if (loading) {
        return (
            <SafeAreaView style={styles.container}>
                <StatusBar barStyle="dark-content" backgroundColor="#fff" />
                <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                    <Text>Loading...</Text>
                </View>
            </SafeAreaView>
        );
    }

    return (
        // Changed to SafeAreaView and ensured flex: 1 for the whole screen
        <SafeAreaView style={styles.container} edges={["left", "right", "bottom"]}>
            <StatusBar barStyle="dark-content" backgroundColor="#fff" />
            <Header
                username={userData?.username || 'User'}
                onUserPress={handleProfileNavigation}
                onLogout={handleLogout}
                onNotificationsPress={handleNotificationsPress}
                onSettingsPress={handleSettingsPress}
            />

            {/* ScrollView takes the remaining space and holds the content */}
            <ScrollView
                style={styles.scrollView} // Now includes flex: 1 and paddingHorizontal
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
            >

                {/* My Business Section */}
                <View style={styles.section}>
                    <View style={styles.menuCard}>
                        <View style={styles.sectionTitleContainer}>
                            <Text style={styles.sectionTitle}>My Business</Text>
                        </View>
                        {businessItems.map((item, index) => (
                            <View key={item.id}>
                                {index === 0 && <View style={styles.separator} />}
                                {renderMenuItem(item)}
                                {index < businessItems.length - 1 && <View style={styles.separator} />}
                            </View>
                        ))}
                    </View>
                </View>

                {/* Cash & Bank Section */}
                <View style={styles.section}>
                    <View style={styles.menuCard}>
                        <View style={styles.sectionTitleContainer}>
                            <Text style={styles.sectionTitle}>More Options</Text>
                        </View>
                        {MoreOptions.map((item, index) => (
                            <View key={item.id}>
                                {index === 0 && <View style={styles.separator} />}
                                {renderMenuItem(item)}
                                {index < MoreOptions.length - 1 && <View style={styles.separator} />}
                            </View>
                        ))}
                    </View>
                </View>

                {/* Others Section */}
                <View style={styles.section}>
                    <View style={styles.menuCard}>
                        <View style={styles.sectionTitleContainer}>
                            <Text style={styles.sectionTitle}>Others</Text>
                        </View>
                        {otherItems.map((item, index) => (
                            <View key={item.id}>
                                {index === 0 && <View style={styles.separator} />}
                                {renderMenuItem(item)}
                                {index < otherItems.length - 1 && <View style={styles.separator} />}
                            </View>
                        ))}
                    </View>
                </View>

                {/* App Version */}
                <View style={styles.section}>
                    <View style={styles.menuCard}>
                        <View style={styles.versionContainer}>
                            <Text style={styles.versionTitle}>App Version</Text>
                            <Text style={styles.versionNumber}>1.0.1</Text>
                        </View>
                    </View>
                </View>

                {/* Privacy Policy */}
                <View style={styles.section}>
                    <TouchableOpacity style={styles.privacyContainer} onPress={() => Linking.openURL('https://retailbilling.ltd/privacy.html')}>
                        <Text style={styles.privacyText}>Privacy Policy</Text>
                    </TouchableOpacity>
                </View>

                {/* Branding Section */}
                <View style={styles.brandingSection}>
                    <View style={styles.brandingContent}>
                        <Image
                            source={require('../../assets/retail-billing-horizontal.png')}
                            style={styles.brandingLogo}
                            resizeMode="contain"
                        />
                    </View>
                </View>

            </ScrollView>

            <Footer />

            {/* Premium Feature Modal for Web */}
            <Modal
                visible={showPremiumModal}
                transparent={true}
                animationType="fade"
                onRequestClose={() => setShowPremiumModal(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Ionicons name="diamond" size={24} color="#FFD700" />
                            <Text style={styles.modalTitle}>Premium Feature</Text>
                        </View>
                        <Text style={styles.modalMessage}>
                            This is a premium feature. Upgrade to access this functionality.
                        </Text>
                        <View style={styles.modalButtons}>
                            <TouchableOpacity
                                style={[styles.modalButton, styles.modalButtonCancel]}
                                onPress={() => setShowPremiumModal(false)}
                            >
                                <Text style={styles.modalButtonTextCancel}>Cancel</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.modalButton, styles.modalButtonUpgrade]}
                                onPress={() => {
                                    setShowPremiumModal(false);
                                    // Add your upgrade/payment logic here
                                    if (Platform.OS === 'web') {
                                        alert('Upgrade functionality coming soon!');
                                    } else {
                                        showAlert({
                                          type: 'info',
                                          title: 'Upgrade',
                                          message: 'Upgrade functionality coming soon!',
                                        });
                                    }
                                }}
                            >
                                <Text style={styles.modalButtonTextUpgrade}>Upgrade</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>
        </SafeAreaView>
    );
};

// ----------------------------------------------------------------------------------

const styles = StyleSheet.create({
    container: {
        flex: 1, // Full screen height
        backgroundColor: '#f5f7fa',
    },
    // The `content` style has been removed from here.

    scrollView: {
        flex: 1, // Takes all remaining space between Header and Footer
        // Moved horizontal padding from the removed 'content' view to here
        paddingHorizontal: 16,
    },
    scrollContent: {
        paddingBottom: 20,
    },
    section: {
        marginTop: 16,
    },
    sectionTitleContainer: {
        paddingVertical: 12,
        paddingHorizontal: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#e8e8e8',
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: '#333',
    },
    menuCard: {
        backgroundColor: '#fff',
        borderRadius: 16,
        paddingVertical: 8,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 4,
        elevation: 3,
    },
    menuItem: {
        paddingVertical: 16,
        paddingHorizontal: 16,
    },
    menuItemContent: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    menuItemLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    menuItemText: {
        fontSize: 16,
        color: '#333',
        marginLeft: 12,
        flex: 1,
    },
    newTag: {
        backgroundColor: '#ff4444',
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 12,
        marginLeft: 8,
    },
    newTagText: {
        color: '#fff',
        fontSize: 12,
        fontWeight: '600',
    },
    premiumTag: {
        backgroundColor: '#FFF9E6',
        borderWidth: 1,
        borderColor: '#FFD700',
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 12,
        marginLeft: 8,
        flexDirection: 'row',
        alignItems: 'center',
    },
    premiumTagText: {
        color: '#B8860B',
        fontSize: 11,
        fontWeight: '700',
    },
    notificationDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: '#ff4444',
        marginLeft: 8,
    },
    separator: {
        height: 1,
        backgroundColor: '#e8e8e8',
        marginLeft: 48,
        marginRight: 16,
    },
    versionContainer: {
        paddingVertical: 16,
        paddingHorizontal: 16,
    },
    versionTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: '#333',
        marginBottom: 4,
    },
    versionNumber: {
        fontSize: 14,
        color: '#666',
    },
    privacyContainer: {
        paddingVertical: 16,
        paddingHorizontal: 16,
    },
    privacyText: {
        fontSize: 16,
        color: '#1a73e8',
        textAlign: 'center',
    },
    brandingSection: {
        marginTop: 24,
        marginBottom: 20,
        alignItems: 'center',
        justifyContent: 'center',
        paddingBottom: '12%',
    },
    brandingContent: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
    },
    brandingLogo: {
        width: 280,
        height: 85,
        alignSelf: 'center',
    },
    brandingTextContainer: {
        flexDirection: 'column',
        alignItems: 'flex-start',
    },
    brandingNameContainer: {
        flexDirection: 'row',
        alignItems: 'baseline',
    },
    brandingNameRetail: {
        fontSize: 32,
        fontWeight: '700',
        color: '#c6040a',
        letterSpacing: 0.5,
    },
    brandingNameBilling: {
        fontSize: 32,
        fontWeight: '700',
        color: '#000000',
        letterSpacing: 0.5,
    },
    brandingTagline: {
        fontSize: 12,
        color: '#666',
        marginTop: 4,
        fontWeight: '400',
    },
    bannerCard: {
        backgroundColor: '#fff3cd',
        borderRadius: 12,
        padding: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
        elevation: 2,
    },
    bannerContent: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    bannerText: {
        flex: 1,
        marginRight: 16,
    },
    bannerTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: '#333',
        marginBottom: 12,
        lineHeight: 22,
    },
    bannerButton: {
        backgroundColor: '#dc3545',
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 6,
        alignSelf: 'flex-start',
    },
    bannerButtonText: {
        color: '#fff',
        fontSize: 14,
        fontWeight: '600',
    },
    bannerIcon: {
        alignItems: 'center',
        justifyContent: 'center',
    },
    bannerDots: {
        flexDirection: 'row',
        justifyContent: 'center',
        marginTop: 12,
        gap: 8,
    },
    dot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: '#ccc',
    },
    activeDot: {
        backgroundColor: '#1a73e8',
    },
    dropdownContainer: {
        backgroundColor: '#f8f9fa',
        marginHorizontal: 16,
        borderRadius: 8,
        overflow: 'hidden',
    },
    dropdownItem: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 12,
        paddingHorizontal: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#e9ecef',
    },
    lastDropdownItem: {
        borderBottomWidth: 0,
    },
    dropdownItemText: {
        fontSize: 14,
        color: '#666',
        marginLeft: 12,
        fontWeight: 'bold',
    },
    dropdownItemLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    productLogo: {
        width: 24,
        height: 24,
        borderRadius: 4,
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    modalContent: {
        backgroundColor: '#fff',
        borderRadius: 16,
        padding: 24,
        width: '90%',
        maxWidth: 400,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 8,
    },
    modalHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 16,
    },
    modalTitle: {
        fontSize: 20,
        fontWeight: '700',
        color: '#333',
        marginLeft: 12,
    },
    modalMessage: {
        fontSize: 15,
        color: '#666',
        lineHeight: 22,
        marginBottom: 24,
    },
    modalButtons: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        gap: 12,
    },
    modalButton: {
        paddingVertical: 12,
        paddingHorizontal: 24,
        borderRadius: 8,
        minWidth: 100,
        alignItems: 'center',
    },
    modalButtonCancel: {
        backgroundColor: '#f5f5f5',
    },
    modalButtonUpgrade: {
        backgroundColor: '#FFD700',
    },
    modalButtonTextCancel: {
        fontSize: 15,
        fontWeight: '600',
        color: '#666',
    },
    modalButtonTextUpgrade: {
        fontSize: 15,
        fontWeight: '700',
        color: '#B8860B',
    },
});

export default MenuScreen;