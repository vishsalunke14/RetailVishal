import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, ActivityIndicator, Modal, KeyboardAvoidingView, Platform, Keyboard, TouchableWithoutFeedback } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { saveLoanRequest } from '../../services/loanStorage';
import { useAppAlert } from '../../components/App_Components/AppAlertProvider';
import { formatNumberAsYouType, parseFormattedNumber, formatNumberDisplay } from '../../utils/numberFormatter';
import { createLoanRequest } from '../../services/walletService';
import { getUserData, UserData, getToken } from '../../utils/auth';
import { getTokenInfo, isTokenExpired } from '../../utils/tokenUtils';

export default function LoanRequest() {
    const [amount, setAmount] = useState('');
    const [duration, setDuration] = useState<number | 'Custom' | null>(null); // No selection by default
    const [customDuration, setCustomDuration] = useState('');
    const [purpose, setPurpose] = useState('');
    const [startDate] = useState(new Date()); // Default to today, hidden from user now

    // Validation states
    const [errors, setErrors] = useState<{
        amount: string;
        duration: string;
        customDuration: string;
        purpose: string;
    }>({
        amount: '',
        duration: '',
        customDuration: '',
        purpose: '',
    });
    const [touched, setTouched] = useState<{
        amount: boolean;
        duration: boolean;
        customDuration: boolean;
        purpose: boolean;
    }>({
        amount: false,
        duration: false,
        customDuration: false,
        purpose: false,
    });

    // Refs for keyboard navigation
    const amountInputRef = useRef<TextInput>(null);
    const purposeInputRef = useRef<TextInput>(null);
    const customDurationInputRef = useRef<TextInput>(null);

    // EMI Schedule Data
    const [schedule, setSchedule] = useState<{ month: number; monthLabel: string; amount: string; date: string }[]>([]);
    const [loading, setLoading] = useState(false);
    const [isDurationModalVisible, setIsDurationModalVisible] = useState(false);
    const [isConfirmModalVisible, setIsConfirmModalVisible] = useState(false);
    const [emiSummary, setEmiSummary] = useState<{
        monthlyAmount: number;
        totalAmount: number;
        durationMonths: number;
    } | null>(null);
    const [userData, setUserData] = useState<UserData | null>(null);
    const { showAlert } = useAppAlert();

    // Load user data on mount
    useEffect(() => {
        const loadUserData = async () => {
            try {
                const user = await getUserData();
                setUserData(user);
            } catch (error) {
                console.error('Error loading user data:', error);
            }
        };
        loadUserData();
    }, []);

    // Calculate Schedule whenever inputs change
    useEffect(() => {
        // If no duration selected yet, clear schedule/summary
        if (duration === null) {
            setSchedule([]);
            setEmiSummary(null);
            return;
        }

        let activeDuration = 0;
        if (duration === 'Custom') {
            const parsed = parseInt(customDuration);
            if (!isNaN(parsed) && parsed > 0) activeDuration = parsed;
        } else {
            activeDuration = duration as number;
        }

        // Parse formatted amount (remove commas)
        const loanAmount = parseFormattedNumber(amount);

        if (!amount || isNaN(loanAmount) || loanAmount <= 0 || activeDuration <= 0) {
            setSchedule([]);
            setEmiSummary(null);
            return;
        }
        const monthlyAmount = loanAmount / activeDuration;
        const newSchedule = [];

        for (let i = 1; i <= activeDuration; i++) {
            const dueDate = new Date(startDate);
            // Start from next month (i instead of i-1)
            dueDate.setMonth(startDate.getMonth() + i);

            newSchedule.push({
                month: i,
                monthLabel: dueDate.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' }),
                amount: formatNumberDisplay(monthlyAmount, true),
                date: dueDate.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
            });
        }
        setSchedule(newSchedule);
        setEmiSummary({
            monthlyAmount,
            totalAmount: loanAmount,
            durationMonths: activeDuration,
        });
    }, [amount, duration, customDuration, startDate]);

    // Validation functions
    const validateAmount = (value: string): string => {
        if (!value || value.trim() === '') {
            return 'Loan amount is required';
        }
        const num = parseFormattedNumber(value);
        if (isNaN(num) || num <= 0) {
            return 'Please enter a valid amount';
        }
        if (num > 200000) {
            return 'Maximum loan amount is ₹2,00,000';
        }
        return '';
    };

    const validateDuration = (): string => {
        if (duration === null) {
            return 'Please select a duration';
        }
        if (duration === 'Custom') {
            if (!customDuration || customDuration.trim() === '') {
                return 'Please enter custom duration';
            }
            const num = parseInt(customDuration, 10);
            if (isNaN(num) || num < 1) {
                return 'Duration must be at least 1 month';
            }
            if (num > 24) {
                return 'Duration cannot exceed 24 months';
            }
        }
        return '';
    };

    const validatePurpose = (value: string): string => {
        if (!value || value.trim() === '') {
            return 'Purpose of loan is required';
        }
        if (value.trim().length < 3) {
            return 'Please provide more details (at least 3 characters)';
        }
        if (value.trim().length > 500) {
            return 'Purpose cannot exceed 500 characters';
        }
        return '';
    };

    // Real-time validation
    useEffect(() => {
        if (touched.amount) {
            setErrors(prev => ({ ...prev, amount: validateAmount(amount) }));
        }
    }, [amount, touched.amount]);

    useEffect(() => {
        if (touched.duration || touched.customDuration) {
            setErrors(prev => ({ ...prev, duration: validateDuration() }));
            if (duration === 'Custom' && touched.customDuration) {
                const customError = !customDuration || customDuration.trim() === ''
                    ? 'Please enter custom duration'
                    : (() => {
                        const num = parseInt(customDuration, 10);
                        if (isNaN(num) || num < 1) return 'Duration must be at least 1 month';
                        if (num > 24) return 'Duration cannot exceed 24 months';
                        return '';
                    })();
                setErrors(prev => ({ ...prev, customDuration: customError }));
            } else {
                setErrors(prev => ({ ...prev, customDuration: '' }));
            }
        }
    }, [duration, customDuration, touched.duration, touched.customDuration]);

    useEffect(() => {
        if (touched.purpose) {
            setErrors(prev => ({ ...prev, purpose: validatePurpose(purpose) }));
        }
    }, [purpose, touched.purpose]);

    // Check if form is valid
    const isFormValid = (): boolean => {
        return (
            validateAmount(amount) === '' &&
            validateDuration() === '' &&
            validatePurpose(purpose) === ''
        );
    };

    const handleRequestLoan = async () => {
        // Mark all fields as touched to show errors
        setTouched({
            amount: true,
            duration: true,
            customDuration: duration === 'Custom',
            purpose: true,
        });

        // Validate all fields
        const amountError = validateAmount(amount);
        const durationError = validateDuration();
        const purposeError = validatePurpose(purpose);

        setErrors({
            amount: amountError,
            duration: durationError,
            customDuration: duration === 'Custom' ? (customDuration ? '' : 'Please enter custom duration') : '',
            purpose: purposeError,
        });

        // If validation fails, scroll to first error
        if (amountError || durationError || purposeError) {
            if (amountError && amountInputRef.current) {
                amountInputRef.current.focus();
            } else if (durationError && customDurationInputRef.current && duration === 'Custom') {
                customDurationInputRef.current.focus();
            } else if (purposeError && purposeInputRef.current) {
                purposeInputRef.current.focus();
            }
            return;
        }

        // Show confirmation modal instead of submitting directly
        setIsConfirmModalVisible(true);
    };

    const handleConfirmSubmit = async () => {
        setIsConfirmModalVisible(false);
        setLoading(true);

        try {
            // Check if user data is available
            if (!userData?.id) {
                throw new Error('User not found. Please login again.');
            }

            // Verify token exists and is valid before making request
            const token = await getToken();
            if (!token) {
                throw new Error('Authentication token not found. Please login again.');
            }
            
            // Check token info for debugging
            let tokenInfo;
            try {
                tokenInfo = await getTokenInfo();
                console.log('🔐 Token Info:', JSON.stringify(tokenInfo, null, 2));
            } catch (tokenError) {
                console.error('Error getting token info:', tokenError);
                // Continue anyway - token might still be valid
                tokenInfo = { exists: false, error: 'Could not validate token' };
            }
            
            if (tokenInfo.expired) {
                throw new Error('Your session has expired. Please logout and login again.');
            }
            
            if (!tokenInfo.decoded?.userId) {
                console.warn('⚠️ Token does not contain userId claim');
            }
            
            console.log('🔐 Token check before loan request - Token exists:', !!token, 'Length:', token.length);

            let activeDuration = duration === 'Custom' ? parseInt(customDuration) : duration;
            const loanAmount = parseFormattedNumber(amount);

            console.log('📤 Submitting loan request:', {
                amount: loanAmount,
                duration: activeDuration,
                userId: userData.id,
                tokenInfo: tokenInfo
            });

            // Verify token has userId claim (required by wallet service)
            // Only check if we successfully got token info
            if (tokenInfo.exists && !tokenInfo.error && !tokenInfo.decoded?.userId) {
                console.error('❌ Token missing userId claim - this will cause wallet service to reject the request');
                console.error('❌ Full token info:', JSON.stringify(tokenInfo, null, 2));
                throw new Error('Authentication token is missing required information (userId). Please logout and login again.');
            }
            
            // Log token details for debugging (only if we have valid token info)
            if (tokenInfo.exists && tokenInfo.decoded) {
                console.log('✅ Token validation passed:', {
                    userId: tokenInfo.decoded.userId,
                    role: tokenInfo.decoded.role,
                    expired: tokenInfo.expired
                });
            }

            // Call the API to create the loan request
            console.log('📡 Making API call to wallet service...');
            console.log('📡 Token userId claim:', tokenInfo.decoded.userId);
            const apiResponse = await createLoanRequest(
                loanAmount,
                activeDuration as number,
                purpose.trim()
            );
            
            console.log('✅ Loan request successful:', apiResponse);

            // Also save to local storage for offline viewing
            const newLoan = {
                id: `LN-${apiResponse.id || Math.floor(10000 + Math.random() * 90000)}`,
                requestId: `REQ-${apiResponse.id || Math.floor(10000 + Math.random() * 90000)}`,
                amount: loanAmount,
                requestDate: new Date().toISOString(),
                actionDate: null,
                status: (apiResponse.status || 'PENDING') as 'APPROVED' | 'REJECTED' | 'ON_HOLD',
                purpose: purpose.trim(),
                duration: activeDuration as number
            };

            await saveLoanRequest(newLoan);

            showAlert({
                type: 'success',
                title: 'Request Submitted',
                message: 'Your loan request has been submitted and is under review by our team.',
                primaryLabel: 'Homepage',
                onPrimaryPress: () => router.push('/User-pages/HomePage' as any),
                secondaryLabel: 'View Loan History',
                onSecondaryPress: () => router.push('/Loan/applied'),
            });
        } catch (error: any) {
            console.error('Error submitting loan request:', error);
            
            // Handle 400 Bad Request - business logic errors (e.g., existing loan)
            if (error.response?.status === 400) {
                const errorMessage = error.response?.data?.message || error.response?.data?.error || '';
                
                // Check if it's the "existing loan" error
                if (errorMessage.toLowerCase().includes('already has an active') || 
                    errorMessage.toLowerCase().includes('already has a pending') ||
                    errorMessage.toLowerCase().includes('active or pending loan')) {
                    showAlert({
                        type: 'error',
                        title: 'Loan Application Already Exists',
                        message: 'You already have a pending or active loan application. Please wait for the current application to be processed before submitting a new one.\n\nYou can check the status of your existing loan in the Loan History section.',
                        primaryLabel: 'View Loan History',
                        onPrimaryPress: () => router.push('/Loan/applied'),
                        secondaryLabel: 'Go to Homepage',
                        onSecondaryPress: () => router.push('/User-pages/HomePage' as any),
                    });
                } else {
                    // Other 400 errors
                    showAlert({
                        type: 'error',
                        title: 'Request Failed',
                        message: errorMessage || 'Your loan request could not be processed. Please check your details and try again.',
                    });
                }
            }
            // Handle 401 Unauthorized - token might be expired or invalid
            else if (error.response?.status === 401) {
                const tokenInfo = await getTokenInfo().catch(() => null);
                let message = 'The wallet service could not authenticate your token. ';
                
                // Provide specific guidance based on token status
                if (tokenInfo?.expired) {
                    message += 'Your session has expired. Please logout and login again to get a fresh token.';
                } else if (tokenInfo && !tokenInfo.decoded?.userId) {
                    message += 'Your token is missing required information (userId). Please logout and login again.';
                } else if (tokenInfo && tokenInfo.decoded?.userId) {
                    message += `Your token appears valid (userId: ${tokenInfo.decoded.userId}), but the wallet service rejected it. `;
                    message += 'This might indicate a JWT secret mismatch between services. Please logout and login again.';
                } else {
                    message += 'Please logout and login again.';
                }
                
                console.error('🔒 401 Error Details:', {
                    tokenInfo,
                    errorResponse: error.response?.data,
                    errorStatus: error.response?.status
                });
                
                showAlert({
                    type: 'error',
                    title: 'Authentication Error',
                    message: message,
                });
            } else {
                // Other errors (network, server errors, etc.)
                const errorMessage = error.response?.data?.message || 
                                   error.response?.data?.error || 
                                   error.message || 
                                   'Failed to submit request. Please check your internet connection and try again.';
                showAlert({
                    type: 'error',
                    title: 'Request Failed',
                    message: errorMessage,
                });
            }
        } finally {
            setLoading(false);
        }
    };

    // ...

    const DURATION_OPTIONS: (number | 'Custom')[] = [3, 6, 9, 12, 18, 24, 'Custom'];

    return (
        <SafeAreaView style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={24} color="#0F172A" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Request New Loan</Text>
                <View style={{ width: 40 }} />
            </View>

            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={{ flex: 1 }}
                keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
            >
                <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
                    <ScrollView
                        contentContainerStyle={styles.scrollContent}
                        keyboardShouldPersistTaps="handled"
                        showsVerticalScrollIndicator={false}
                    >

                        {/* 1. Inputs Section */}
                        <View style={styles.section}>
                            <Text style={styles.sectionTitle}>Loan Details</Text>

                            {/* Amount Input */}
                            <Text style={styles.label}>Loan Amount</Text>
                            <View style={[
                                styles.inputWrapper,
                                touched.amount && errors.amount && styles.inputWrapperError,
                                touched.amount && !errors.amount && amount && styles.inputWrapperSuccess
                            ]}>
                                <Text style={styles.currencySymbol}>₹</Text>
                                <TextInput
                                    ref={amountInputRef}
                                    style={styles.input}
                                    placeholder="Enter loan amount"
                                    placeholderTextColor="#94A3B8"
                                    keyboardType="numeric"
                                    value={amount}
                                    onChangeText={(text) => {
                                        const formatted = formatNumberAsYouType(text, false);
                                        setAmount(formatted);
                                        setTouched(prev => ({ ...prev, amount: true }));
                                    }}
                                    onBlur={() => setTouched(prev => ({ ...prev, amount: true }))}
                                    returnKeyType="next"
                                    onSubmitEditing={() => {
                                        setIsDurationModalVisible(true);
                                    }}
                                />
                                {touched.amount && !errors.amount && amount && (
                                    <Ionicons name="checkmark-circle" size={20} color="#10b981" style={{ marginLeft: 8 }} />
                                )}
                                {touched.amount && errors.amount && (
                                    <Ionicons name="close-circle" size={20} color="#ef4444" style={{ marginLeft: 8 }} />
                                )}
                            </View>
                            {touched.amount && errors.amount && (
                                <Text style={styles.errorText}>{errors.amount}</Text>
                            )}

                            {/* Duration Input - Dropdown */}
                            <Text style={styles.label}>Duration (Months)</Text>
                            <TouchableOpacity
                                style={[
                                    styles.durationDropdown,
                                    touched.duration && errors.duration ? styles.durationDropdownError : null,
                                    touched.duration && !errors.duration && duration ? styles.durationDropdownSuccess : null
                                ]}
                                activeOpacity={0.8}
                                onPress={() => {
                                    setIsDurationModalVisible(true);
                                    setTouched(prev => ({ ...prev, duration: true }));
                                }}
                            >
                                <Text
                                    style={[
                                        styles.durationDropdownText,
                                        !duration && styles.durationPlaceholder,
                                    ]}
                                >
                                    {duration === null
                                        ? 'Select duration'
                                        : duration === 'Custom'
                                            ? 'Custom duration'
                                            : `${duration} Months`}
                                </Text>
                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                                    {touched.duration && !errors.duration && duration && (
                                        <Ionicons name="checkmark-circle" size={20} color="#10b981" />
                                    )}
                                    {touched.duration && errors.duration && (
                                        <Ionicons name="close-circle" size={20} color="#ef4444" />
                                    )}
                                    <Ionicons name="chevron-down" size={18} color="#64748B" />
                                </View>
                            </TouchableOpacity>
                            {touched.duration && errors.duration && (
                                <Text style={styles.errorText}>{errors.duration}</Text>
                            )}

                            {/* Monthly EMI preview under duration chips */}
                            {emiSummary && (
                                <Text style={styles.emiPreviewText}>
                                    Estimated EMI: <Text style={styles.emiPreviewHighlight}>₹{formatNumberDisplay(emiSummary.monthlyAmount, true)}</Text> per month
                                </Text>
                            )}

                            {/* Custom Duration Input */}
                            {duration === 'Custom' && (
                                <>
                                    <View style={[
                                        styles.inputWrapper,
                                        { marginTop: 8 },
                                        touched.customDuration && errors.customDuration && styles.inputWrapperError,
                                        touched.customDuration && !errors.customDuration && customDuration && styles.inputWrapperSuccess
                                    ]}>
                                        <TextInput
                                            ref={customDurationInputRef}
                                            style={styles.input}
                                            placeholder="Enter months (e.g. 5)"
                                            placeholderTextColor="#94A3B8"
                                            keyboardType="numeric"
                                            value={customDuration}
                                            onChangeText={(text) => {
                                                // Allow only numbers and cap custom duration at 24 months
                                                const cleaned = text.replace(/[^0-9]/g, '');
                                                if (!cleaned) {
                                                    setCustomDuration('');
                                                    setTouched(prev => ({ ...prev, customDuration: true }));
                                                    return;
                                                }
                                                let val = parseInt(cleaned, 10);
                                                if (isNaN(val)) {
                                                    setCustomDuration('');
                                                    return;
                                                }
                                                if (val > 24) {
                                                    val = 24;
                                                }
                                                setCustomDuration(String(val));
                                                setTouched(prev => ({ ...prev, customDuration: true }));
                                            }}
                                            onBlur={() => setTouched(prev => ({ ...prev, customDuration: true }))}
                                            returnKeyType="next"
                                            onSubmitEditing={() => purposeInputRef.current?.focus()}
                                        />
                                        {touched.customDuration && !errors.customDuration && customDuration && (
                                            <Ionicons name="checkmark-circle" size={20} color="#10b981" style={{ marginLeft: 8 }} />
                                        )}
                                        {touched.customDuration && errors.customDuration && (
                                            <Ionicons name="close-circle" size={20} color="#ef4444" style={{ marginLeft: 8 }} />
                                        )}
                                    </View>
                                    {touched.customDuration && errors.customDuration && (
                                        <Text style={styles.errorText}>{errors.customDuration}</Text>
                                    )}
                                </>
                            )}

                            {/* Purpose Input */}
                            <Text style={styles.label}>Purpose of Loan</Text>
                            <View style={[
                                styles.inputWrapper,
                                styles.textArea,
                                touched.purpose && errors.purpose && styles.inputWrapperError,
                                touched.purpose && !errors.purpose && purpose && styles.inputWrapperSuccess
                            ]}>
                                <TextInput
                                    ref={purposeInputRef}
                                    style={[styles.input, { flex: 1 }]}
                                    placeholder="e.g. Business Expansion, inventory..."
                                    placeholderTextColor="#94A3B8"
                                    multiline
                                    textAlignVertical="top"
                                    value={purpose}
                                    onChangeText={(text) => {
                                        setPurpose(text);
                                        setTouched(prev => ({ ...prev, purpose: true }));
                                    }}
                                    onBlur={() => setTouched(prev => ({ ...prev, purpose: true }))}
                                    returnKeyType="done"
                                    onSubmitEditing={Keyboard.dismiss}
                                    maxLength={500}
                                />
                                {touched.purpose && !errors.purpose && purpose && (
                                    <Ionicons name="checkmark-circle" size={20} color="#10b981" style={{ marginTop: 8, marginLeft: 8 }} />
                                )}
                                {touched.purpose && errors.purpose && (
                                    <Ionicons name="close-circle" size={20} color="#ef4444" style={{ marginTop: 8, marginLeft: 8 }} />
                                )}
                            </View>
                            <View style={styles.purposeFooter}>
                                {touched.purpose && errors.purpose && (
                                    <Text style={styles.errorText}>{errors.purpose}</Text>
                                )}
                                <Text style={styles.charCount}>{purpose.length}/500</Text>
                            </View>
                        </View>

                        {/* 2. Dynamic Preview Section */}
                        {schedule.length > 0 && (
                            <View style={styles.previewSection}>
                                <Text style={styles.sectionTitle}>Repayment Schedule</Text>

                                {/* Zero Interest Note */}
                                <View style={styles.interestNoteContainer}>
                                    <Ionicons name="information-circle" size={18} color="#c6040a" />
                                    <Text style={styles.interestNoteText}>
                                        This is a 0% interest loan. You only pay back the principal amount.
                                    </Text>
                                </View>

                                {/* EMI Summary */}
                                {emiSummary && (
                                    <View style={styles.emiSummaryRow}>
                                        <View style={{ flex: 1 }}>
                                            <Text style={styles.emiSummaryMain}>
                                                You'll pay <Text style={styles.emiSummaryHighlight}>₹{formatNumberDisplay(emiSummary.monthlyAmount, true)}</Text> every month for{' '}
                                                <Text style={styles.emiSummaryHighlight}>{emiSummary.durationMonths} months</Text>.
                                            </Text>
                                            <Text style={styles.emiSummarySub}>
                                                Total repayment: ₹{formatNumberDisplay(emiSummary.totalAmount, true)}
                                            </Text>
                                        </View>
                                        <View style={styles.zeroInterestBadge}>
                                            <Text style={styles.zeroInterestBadgeText}>0% Interest</Text>
                                            <Text style={styles.zeroInterestBadgeSub}>Principal only</Text>
                                        </View>
                                    </View>
                                )}

                                <View style={styles.tableHeader}>
                                    <Text style={[styles.colMonth, styles.tableHeadText]}>Month</Text>
                                    <Text style={[styles.colAmount, styles.tableHeadText]}>Amount</Text>
                                    <Text style={[styles.colDateHeader, styles.tableHeadText]}>Due Date</Text>
                                </View>

                                {/* Scrollable Table Body */}
                                <ScrollView
                                    style={styles.tableBodyScroll}
                                    contentContainerStyle={styles.tableBody}
                                    nestedScrollEnabled={true}
                                    showsVerticalScrollIndicator={true}
                                    indicatorStyle="black"
                                >
                                    {schedule.map((row, index) => (
                                        <View key={index} style={[styles.tableRow, index % 2 === 0 && styles.tableRowAlt]}>
                                            <Text style={styles.colMonth}>{row.monthLabel}</Text>
                                            <Text style={styles.colAmount}>₹{row.amount}</Text>
                                            <Text style={styles.colDate}>{row.date}</Text>
                                        </View>
                                    ))}
                                </ScrollView>

                                {/* Submit Button - Now inside schedule section */}
                                <View style={styles.submitButtonContainer}>
                                    <TouchableOpacity
                                        style={[styles.buttonContainer, (!isFormValid() || loading) && styles.buttonDisabled]}
                                        onPress={handleRequestLoan}
                                        disabled={!isFormValid() || loading}
                                    >
                                        <LinearGradient
                                            colors={isFormValid() ? ['#c6040a', '#b91c1c'] : ['#E2E8F0', '#E2E8F0']}
                                            style={styles.button}
                                        >
                                            {loading ? (
                                                <ActivityIndicator color="#fff" />
                                            ) : (
                                                <Text style={[styles.buttonText, !isFormValid() && styles.buttonTextDisabled]}>
                                                    Submit Request
                                                </Text>
                                            )}
                                        </LinearGradient>
                                    </TouchableOpacity>
                                </View>
                            </View>
                        )}

                        {/* 3. Actions Section - Only show if no schedule (fallback) */}
                        {schedule.length === 0 && (
                            <View style={styles.footerInline}>
                                <TouchableOpacity
                                    style={[styles.buttonContainer, (!isFormValid() || loading) && styles.buttonDisabled]}
                                    onPress={handleRequestLoan}
                                    disabled={!isFormValid() || loading}
                                >
                                    <LinearGradient
                                        colors={isFormValid() ? ['#c6040a', '#b91c1c'] : ['#E2E8F0', '#E2E8F0']}
                                        style={styles.button}
                                    >
                                        {loading ? (
                                            <ActivityIndicator color="#fff" />
                                        ) : (
                                            <Text style={[styles.buttonText, !isFormValid() && styles.buttonTextDisabled]}>
                                                Submit Request
                                            </Text>
                                        )}
                                    </LinearGradient>
                                </TouchableOpacity>
                            </View>
                        )}

                        {/* Footer Note (MOVED INSIDE SCROLLVIEW) */}
                        <View style={styles.footerNoteContainerInline}>
                            <Text style={styles.footerNoteText}>
                                Loan approval is subject to verification and internal policies. Approval timelines may vary.
                            </Text>
                            <Text style={[styles.footerNoteText, { marginTop: 8 }]}>
                                लोन की स्वीकृति सत्यापन और आंतरिक नीतियों के अधीन है। स्वीकृति में लगने वाला समय बदल सकता है।
                            </Text>
                        </View>

                    </ScrollView>
                </TouchableWithoutFeedback>
            </KeyboardAvoidingView>

            {/* Confirmation Modal */}
            <Modal
                visible={isConfirmModalVisible}
                transparent
                animationType="fade"
                onRequestClose={() => setIsConfirmModalVisible(false)}
            >
                <View style={styles.confirmModalOverlay}>
                    <View style={styles.confirmModalCard}>
                        <View style={styles.confirmModalHeader}>
                            <View style={styles.confirmIconContainer}>
                                <Ionicons name="checkmark-circle" size={48} color="#10b981" />
                            </View>
                            <Text style={styles.confirmModalTitle}>Confirm Loan Request</Text>
                            <Text style={styles.confirmModalSubtitle}>Please review your details before submitting</Text>
                        </View>

                        <View style={styles.confirmModalContent}>
                            <View style={styles.confirmRow}>
                                <Text style={styles.confirmLabel}>Loan Amount</Text>
                                <Text style={styles.confirmValue}>₹{formatNumberDisplay(parseFormattedNumber(amount), false)}</Text>
                            </View>
                            <View style={styles.confirmRow}>
                                <Text style={styles.confirmLabel}>Duration</Text>
                                <Text style={styles.confirmValue}>
                                    {duration === 'Custom' ? `${customDuration} Months` : `${duration} Months`}
                                </Text>
                            </View>
                            {emiSummary && (
                                <>
                                    <View style={styles.confirmRow}>
                                        <Text style={styles.confirmLabel}>Monthly EMI</Text>
                                        <Text style={styles.confirmValue}>₹{formatNumberDisplay(emiSummary.monthlyAmount, true)}</Text>
                                    </View>
                                    <View style={styles.confirmRow}>
                                        <Text style={styles.confirmLabel}>Total Repayment</Text>
                                        <Text style={styles.confirmValue}>₹{formatNumberDisplay(emiSummary.totalAmount, true)}</Text>
                                    </View>
                                </>
                            )}
                            <View style={styles.confirmRow}>
                                <Text style={styles.confirmLabel}>Purpose</Text>
                                <Text style={[styles.confirmValue, styles.confirmPurpose]}>{purpose.trim()}</Text>
                            </View>
                        </View>

                        <View style={styles.confirmModalActions}>
                            <TouchableOpacity
                                style={styles.confirmCancelButton}
                                onPress={() => setIsConfirmModalVisible(false)}
                                activeOpacity={0.7}
                            >
                                <Text style={styles.confirmCancelText}>Cancel</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={styles.confirmSubmitButton}
                                onPress={handleConfirmSubmit}
                                disabled={loading}
                                activeOpacity={0.8}
                            >
                                <LinearGradient
                                    colors={['#c6040a', '#b91c1c']}
                                    style={styles.confirmSubmitGradient}
                                >
                                    {loading ? (
                                        <ActivityIndicator color="#fff" />
                                    ) : (
                                        <Text style={styles.confirmSubmitText}>Confirm & Submit</Text>
                                    )}
                                </LinearGradient>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>

            {/* Duration selection modal */}
            <Modal
                visible={isDurationModalVisible}
                transparent
                animationType="fade"
                onRequestClose={() => setIsDurationModalVisible(false)}
            >
                <View style={styles.durationModalOverlay}>
                    <View style={styles.durationModalCard}>
                        <Text style={styles.sectionTitle}>Select Duration</Text>
                        <ScrollView>
                            {DURATION_OPTIONS.map((m) => {
                                const isCustom = m === 'Custom';
                                const label = isCustom ? 'Custom duration' : `${m} Months`;

                                let emiLabel: string | null = null;
                                const numericAmount = parseFormattedNumber(amount || '0');
                                if (!isCustom && numericAmount > 0 && typeof m === 'number') {
                                    const monthly = numericAmount / m;
                                    emiLabel = `₹${formatNumberDisplay(monthly, true)}/month`;
                                }

                                const isSelected = duration === m;

                                return (
                                    <TouchableOpacity
                                        key={m}
                                        style={[
                                            styles.durationOptionRow,
                                            isSelected && styles.durationOptionRowSelected,
                                        ]}
                                        activeOpacity={0.8}
                                        onPress={() => {
                                            setDuration(m);
                                            if (m !== 'Custom') {
                                                setCustomDuration('');
                                            }
                                            setIsDurationModalVisible(false);
                                        }}
                                    >
                                        <View style={styles.durationOptionMain}>
                                            <Text style={styles.durationOptionLabel}>{label}</Text>
                                            {emiLabel && (
                                                <Text style={styles.durationOptionEmi}>{emiLabel}</Text>
                                            )}
                                        </View>
                                        {isSelected && (
                                            <Ionicons name="checkmark-circle" size={20} color="#c6040a" />
                                        )}
                                    </TouchableOpacity>
                                );
                            })}
                        </ScrollView>

                        <TouchableOpacity
                            style={styles.durationModalClose}
                            onPress={() => setIsDurationModalVisible(false)}
                            activeOpacity={0.8}
                        >
                            <Text style={styles.durationModalCloseText}>Close</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F8FAFC',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingVertical: 12,
        backgroundColor: '#fff',
        borderBottomWidth: 1,
        borderBottomColor: '#E2E8F0',
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: '#0F172A',
    },
    backButton: {
        padding: 8,
    },
    scrollContent: {
        padding: 16,
        paddingBottom: 100, // Space for footer
    },
    section: {
        backgroundColor: '#fff',
        borderRadius: 16,
        padding: 20,
        marginBottom: 20,
        shadowColor: '#64748B',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 2,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: '#0F172A',
        marginBottom: 16,
    },
    label: {
        fontSize: 14,
        fontWeight: '600',
        color: '#334155',
        marginBottom: 8,
        marginTop: 4,
    },
    inputWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#CBD5E1',
        borderRadius: 10,
        paddingHorizontal: 12,
        height: 50,
        marginBottom: 16,
    },
    currencySymbol: {
        fontSize: 18,
        color: '#64748B',
        marginRight: 8,
        fontWeight: '600',
    },
    input: {
        flex: 1,
        fontSize: 16,
        color: '#0F172A',
        height: '100%',
    },
    textArea: {
        height: 80,
        paddingTop: 12,
        paddingBottom: 12,
    },
    durationContainer: {
        flexDirection: 'row',
        marginBottom: 16,
    },
    durationDropdown: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderWidth: 1,
        borderColor: '#CBD5E1',
        borderRadius: 10,
        paddingHorizontal: 12,
        height: 48,
        backgroundColor: '#F8FAFC',
        marginBottom: 8,
    },
    durationDropdownText: {
        fontSize: 14,
        color: '#0F172A',
    },
    durationPlaceholder: {
        color: '#94A3B8',
    },
    durationChip: {
        paddingVertical: 8,
        paddingHorizontal: 16,
        borderRadius: 20,
        backgroundColor: '#F1F5F9',
        borderWidth: 1,
        borderColor: '#E2E8F0',
        marginRight: 8,
    },
    durationChipSelected: {
        backgroundColor: '#FEF2F2',
        borderColor: '#c6040a',
    },
    durationText: {
        fontSize: 13,
        color: '#64748B',
        fontWeight: '500',
    },
    durationTextSelected: {
        color: '#c6040a',
        fontWeight: '600',
    },
    dateInput: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderWidth: 1,
        borderColor: '#CBD5E1',
        borderRadius: 10,
        paddingHorizontal: 12,
        height: 50,
    },
    dateText: {
        fontSize: 16,
        color: '#0F172A',
    },

    // Preview Table
    previewSection: {
        backgroundColor: '#fff',
        borderRadius: 16,
        padding: 20,
        marginBottom: 20,
        shadowColor: '#64748B',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 2,
    },
    emiSummaryRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
        gap: 12,
    },
    emiSummaryMain: {
        fontSize: 13,
        color: '#0F172A',
        marginBottom: 2,
    },
    emiSummaryHighlight: {
        fontWeight: '700',
        color: '#0f766e',
    },
    emiSummarySub: {
        fontSize: 12,
        color: '#64748B',
    },
    zeroInterestBadge: {
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 10,
        backgroundColor: '#ecfeff',
        borderWidth: 1,
        borderColor: '#22d3ee',
        alignItems: 'flex-start',
    },
    zeroInterestBadgeText: {
        fontSize: 11,
        fontWeight: '700',
        color: '#0891b2',
    },
    zeroInterestBadgeSub: {
        fontSize: 10,
        color: '#0e7490',
        marginTop: 2,
    },
    interestNoteContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FEF2F2',
        padding: 12,
        borderRadius: 8,
        marginBottom: 16,
        borderLeftWidth: 3,
        borderLeftColor: '#c6040a',
    },
    interestNoteText: {
        fontSize: 13,
        color: '#991B1B',
        marginLeft: 8,
        flex: 1,
        fontWeight: '500',
    },
    tableHeader: {
        flexDirection: 'row',
        borderBottomWidth: 1,
        borderBottomColor: '#E2E8F0',
        paddingBottom: 8,
        marginBottom: 8,
    },
    tableHeadText: {
        fontWeight: '700',
        color: '#475569',
        fontSize: 13,
    },
    colDateHeader: {
        flex: 1,
        textAlign: 'center',
    },
    tableBodyScroll: {
        maxHeight: 300, // Fixed max height for scrollable area
        marginBottom: 16,
    },
    tableBody: {
        paddingBottom: 4,
    },
    tableRow: {
        flexDirection: 'row',
        paddingVertical: 10,
        borderBottomWidth: 1,
        borderBottomColor: '#F8FAFC',
    },
    tableRowAlt: {
        backgroundColor: '#F8FAFC',
    },
    colMonth: { flex: 1, fontSize: 13, color: '#334155' },
    colAmount: { flex: 1, fontSize: 13, color: '#334155', fontWeight: '600' },
    colDate: { flex: 1, fontSize: 13, color: '#64748B', textAlign: 'center' },
    emiPreviewText: {
        fontSize: 12,
        color: '#475569',
        marginTop: -6,
        marginBottom: 10,
    },
    emiPreviewHighlight: {
        fontWeight: '700',
        color: '#c6040a',
    },
    durationModalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(15,23,42,0.45)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 24,
    },
    durationModalCard: {
        width: '100%',
        maxWidth: 360,
        backgroundColor: '#ffffff',
        borderRadius: 18,
        paddingVertical: 18,
        paddingHorizontal: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.15,
        shadowRadius: 16,
        elevation: 8,
        maxHeight: 420,
    },
    durationOptionRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 10,
        borderBottomWidth: 1,
        borderBottomColor: '#E5E7EB',
    },
    durationOptionRowSelected: {
        backgroundColor: '#FEF2F2',
    },
    durationOptionMain: {
        flex: 1,
        marginRight: 8,
    },
    durationOptionLabel: {
        fontSize: 14,
        color: '#0F172A',
        fontWeight: '500',
    },
    durationOptionEmi: {
        fontSize: 12,
        color: '#c6040a',
        marginTop: 2,
    },
    durationModalClose: {
        marginTop: 10,
        alignSelf: 'center',
        paddingVertical: 8,
        paddingHorizontal: 16,
    },
    durationModalCloseText: {
        fontSize: 13,
        color: '#64748B',
        fontWeight: '500',
    },
    submitButtonContainer: {
        marginTop: 16,
        paddingTop: 16,
        borderTopWidth: 1,
        borderTopColor: '#E2E8F0',
    },

    footerInline: {
        marginTop: 20,
        marginBottom: 20,
    },
    footerNoteContainerInline: {
        paddingHorizontal: 8,
        paddingBottom: 40,
        alignItems: 'center',
    },
    buttonContainer: {
        width: '100%',
        borderRadius: 12,
        overflow: 'hidden',
    },
    buttonDisabled: {
        opacity: 0.8,
    },
    button: {
        paddingVertical: 16,
        alignItems: 'center',
        justifyContent: 'center',
    },
    buttonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
    },
    buttonTextDisabled: {
        color: '#94A3B8',
    },
    footerNoteText: {
        fontSize: 12,
        color: '#94A3B8',
        textAlign: 'center',
        lineHeight: 18,
    },

    // Validation Styles
    inputWrapperError: {
        borderColor: '#ef4444',
        borderWidth: 1.5,
        backgroundColor: '#FEF2F2',
    },
    inputWrapperSuccess: {
        borderColor: '#10b981',
        borderWidth: 1.5,
    },
    durationDropdownError: {
        borderColor: '#ef4444',
        borderWidth: 1.5,
        backgroundColor: '#FEF2F2',
    },
    durationDropdownSuccess: {
        borderColor: '#10b981',
        borderWidth: 1.5,
    },
    errorText: {
        fontSize: 12,
        color: '#ef4444',
        marginTop: 4,
        marginLeft: 4,
        fontWeight: '500',
    },
    purposeFooter: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: 4,
    },
    charCount: {
        fontSize: 11,
        color: '#94A3B8',
        marginLeft: 'auto',
    },

    // Confirmation Modal Styles
    confirmModalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    confirmModalCard: {
        backgroundColor: '#fff',
        borderRadius: 20,
        width: '100%',
        maxWidth: 400,
        padding: 24,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 10,
    },
    confirmModalHeader: {
        alignItems: 'center',
        marginBottom: 24,
    },
    confirmIconContainer: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: '#d1fae5',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 16,
    },
    confirmModalTitle: {
        fontSize: 22,
        fontWeight: '700',
        color: '#0F172A',
        marginBottom: 8,
        textAlign: 'center',
    },
    confirmModalSubtitle: {
        fontSize: 14,
        color: '#64748B',
        textAlign: 'center',
    },
    confirmModalContent: {
        marginBottom: 24,
    },
    confirmRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#F1F5F9',
    },
    confirmLabel: {
        fontSize: 14,
        color: '#64748B',
        fontWeight: '500',
        flex: 1,
    },
    confirmValue: {
        fontSize: 14,
        color: '#0F172A',
        fontWeight: '600',
        flex: 1,
        textAlign: 'right',
    },
    confirmPurpose: {
        textAlign: 'right',
        fontStyle: 'italic',
    },
    confirmModalActions: {
        flexDirection: 'row',
        gap: 12,
    },
    confirmCancelButton: {
        flex: 1,
        paddingVertical: 14,
        borderRadius: 12,
        borderWidth: 1.5,
        borderColor: '#E2E8F0',
        alignItems: 'center',
        justifyContent: 'center',
    },
    confirmCancelText: {
        fontSize: 16,
        fontWeight: '600',
        color: '#64748B',
    },
    confirmSubmitButton: {
        flex: 1,
        borderRadius: 12,
        overflow: 'hidden',
    },
    confirmSubmitGradient: {
        paddingVertical: 14,
        alignItems: 'center',
        justifyContent: 'center',
    },
    confirmSubmitText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '700',
    },
});
