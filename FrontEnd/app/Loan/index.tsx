import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Modal, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

// --- MOCK DATA ---
const MOCK_HISTORY = [
    {
        id: 'LN-10234',
        requestId: 'REQ-77821',
        amount: 50000,
        requestDate: '2026-01-10',
        actionDate: '2026-01-14', // Approved Date
        status: 'APPROVED',
    },
    {
        id: 'LN-10235',
        requestId: 'REQ-77822',
        amount: 30000,
        requestDate: '2026-01-15',
        actionDate: '2026-01-16', // Rejected Date
        status: 'REJECTED',
    },
    {
        id: 'LN-10236',
        requestId: 'REQ-77823',
        amount: 75000,
        requestDate: '2026-01-18',
        actionDate: null, // Pending
        status: 'ON_HOLD',
    }
];

// --- Tracker Component ---
const StatusTracker = ({ status, compact = false }: { status: string, compact?: boolean }) => {
    const steps = [
        { title: 'Loan Requested', index: 0 },
        { title: 'Under Review', index: 1 },
        { title: 'Admin Decision', index: 2 },
        { title: 'Final Status', index: 3 },
    ];

    let currentStepIndex = 1; // Default for Pending
    let isApproved = false;
    let isRejected = false;
    let isOnHold = false;
    let isPending = false;

    // Normalize status
    const normalizedStatus = status?.toUpperCase() || 'PENDING';

    if (normalizedStatus === 'ACCEPTED' || normalizedStatus === 'APPROVED') {
        currentStepIndex = 3;
        isApproved = true;
    } else if (normalizedStatus === 'REJECTED') {
        currentStepIndex = 3;
        isRejected = true;
    } else if (normalizedStatus === 'ONHOLD' || normalizedStatus === 'ON_HOLD') {
        currentStepIndex = 2; // Active at "Admin Decision" - on hold
        isOnHold = true;
    } else {
        // PENDING
        currentStepIndex = 1; // Active at "Under Review"
        isPending = true;
    }

    if (compact) {
        return (
            <View style={{ width: 120, height: 20, justifyContent: 'center' }}>
                {/* Base Line */}
                <View style={{ position: 'absolute', left: 0, right: 0, height: 2, backgroundColor: '#E2E8F0' }} />
                {/* Fill Line */}
                <View style={{
                    position: 'absolute',
                    left: 0,
                    height: 2,
                    backgroundColor: isApproved ? '#16A34A' : (isRejected ? '#CBD5E1' : (isOnHold ? '#D97706' : '#c6040a')),
                    width: isRejected ? '66%' : `${(currentStepIndex / (steps.length - 1)) * 100}%`
                }} />

                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    {steps.map((_, i) => {
                        const isCompleted = i < currentStepIndex;
                        const isActive = i === currentStepIndex;
                        const isLast = i === steps.length - 1;

                        let dotColor = '#fff';
                        let borderColor = '#E2E8F0';

                        if (isLast) {
                            if (isApproved) { dotColor = '#16A34A'; borderColor = '#16A34A'; }
                            else if (isRejected) { dotColor = '#DC2626'; borderColor = '#DC2626'; }
                        } else if (isCompleted || (isActive && (isApproved || isRejected))) {
                            dotColor = isApproved ? '#16A34A' : '#c6040a';
                            borderColor = dotColor;
                        } else if (isActive) {
                            if (isOnHold) {
                                dotColor = '#fff';
                                borderColor = '#D97706'; // Orange for on hold
                            } else {
                                dotColor = '#fff';
                                borderColor = '#c6040a'; // Red for pending
                            }
                        }

                        return (
                            <View key={i} style={{
                                width: 8, height: 8, borderRadius: 4,
                                backgroundColor: dotColor,
                                borderWidth: 1, borderColor: borderColor
                            }} />
                        );
                    })}
                </View>
            </View>
        );
    }

    return (
        <View style={styles.trackerContainer}>
            {/* Base Line */}
            <View style={styles.trackerLineBase} />

            {/* Fill Line */}
            <View style={[
                styles.trackerLineFill,
                {
                    width: isRejected ? '66%' : `${(currentStepIndex / (steps.length - 1)) * 100}%`,
                    backgroundColor: isApproved ? '#16A34A' : (isRejected ? '#CBD5E1' : (isOnHold ? '#D97706' : '#c6040a'))
                }
            ]} />

            <View style={styles.stepsRow}>
                {steps.map((step, i) => {
                    // Logic for visual state
                    const isCompleted = i < currentStepIndex;
                    const isActive = i === currentStepIndex;
                    const isLast = i === steps.length - 1;

                    // Final Step Logic
                    if (isLast) {
                        if (isApproved) {
                            return (
                                <View key={i} style={styles.stepWrapper}>
                                    <View style={[styles.stepDot, styles.stepDotSuccess]}>
                                        <Ionicons name="checkmark" size={12} color="#fff" />
                                    </View>
                                    <Text style={styles.stepLabelCompleted}>{step.title}</Text>
                                </View>
                            );
                        }
                        if (isRejected) {
                            return (
                                <View key={i} style={styles.stepWrapper}>
                                    <View style={[styles.stepDot, styles.stepDotError]}>
                                        <Ionicons name="close" size={12} color="#fff" />
                                    </View>
                                    <Text style={styles.stepLabelError}>{step.title}</Text>
                                </View>
                            );
                        }
                        return (
                            <View key={i} style={styles.stepWrapper}>
                                <View style={[styles.stepDot, styles.stepDotFuture]} />
                                <Text style={styles.stepLabel}>{step.title}</Text>
                            </View>
                        );
                    }

                    // Normal Steps
                    if (isCompleted || (isActive && (isApproved || isRejected))) {
                        // Completed steps for approved/rejected
                        return (
                            <View key={i} style={styles.stepWrapper}>
                                <View style={[styles.stepDot, isApproved ? styles.stepDotSuccess : styles.stepDotCompleted]}>
                                    {isApproved ? (
                                        <Ionicons name="checkmark" size={12} color="#fff" />
                                    ) : (
                                        <View style={styles.stepDotInner} />
                                    )}
                                </View>
                                <Text style={styles.stepLabelCompleted}>{step.title}</Text>
                            </View>
                        );
                    }

                    if (isActive) {
                        // Current Active Step (for Pending/OnHold)
                        const activeColor = isOnHold ? '#D97706' : '#c6040a';
                        return (
                            <View key={i} style={styles.stepWrapper}>
                                <View style={[styles.stepDot, { borderColor: activeColor }]}>
                                    <View style={[styles.stepDotInner, { backgroundColor: activeColor }]} />
                                </View>
                                <Text style={[styles.stepLabelActive, { color: activeColor }]}>{step.title}</Text>
                            </View>
                        );
                    }

                    // Future
                    return (
                        <View key={i} style={styles.stepWrapper}>
                            <View style={[styles.stepDot, styles.stepDotFuture]} />
                            <Text style={styles.stepLabel}>{step.title}</Text>
                        </View>
                    );
                })}
            </View>

            {/* Status Text Below Tracker */}
            <View style={styles.statusResultContainer}>
                {isApproved && (
                    <>
                        <Text style={[styles.finalStatusText, { color: '#16A34A' }]}>Loan Approved</Text>
                        <Text style={styles.finalStatusDesc}>Funds have been added to your wallet.</Text>
                    </>
                )}
                {isRejected && (
                    <>
                        <Text style={[styles.finalStatusText, { color: '#DC2626' }]}>Loan Rejected</Text>
                        <Text style={styles.finalStatusDesc}>Based on internal policy criteria.</Text>
                    </>
                )}
                {isOnHold && (
                    <>
                        <Text style={[styles.finalStatusText, { color: '#D97706' }]}>Loan On Hold</Text>
                        <Text style={styles.finalStatusDesc}>Your application is currently on hold by admin.</Text>
                    </>
                )}
                {isPending && (
                    <>
                        <Text style={[styles.finalStatusText, { color: '#64748B' }]}>Awaiting Admin Review</Text>
                        <Text style={styles.finalStatusDesc}>Your application is under review by the admin team.</Text>
                    </>
                )}
            </View>
        </View>
    );
};

import { useFocusEffect } from '@react-navigation/native';
import { getLoanRequests } from '../../services/walletService';
import { getUserData } from '../../utils/auth';

// ... (retain StatusTracker component)

// Loan history type matching backend response
interface LoanHistoryItem {
    id: number;
    loanId: number;
    requestId: string;
    amount: number;
    requestedAmount?: number;
    approvedAmount?: number | null;
    requestDate: string;
    actionDate: string | null;
    status: string;
    remarks?: string | null;
    rejectionReason?: string | null;
    adminMessage?: string | null;
    tenureMonths?: number;
}

export default function CreditWalletHome() {
    const [loanHistory, setLoanHistory] = useState<LoanHistoryItem[]>([]);
    const [selectedLoan, setSelectedLoan] = useState<LoanHistoryItem | null>(null);
    const [loading, setLoading] = useState(true);

    useFocusEffect(
        React.useCallback(() => {
            loadData();
        }, [])
    );

    const loadData = async () => {
        try {
            setLoading(true);
            const userData = await getUserData();
            if (userData?.id) {
                const loans = await getLoanRequests(userData.id);
                // Map to LoanHistoryItem format
                const history: LoanHistoryItem[] = loans.map(loan => {
                    // Backend returns adminMessage for approved, rejectionReason for rejected
                    const adminMessage = (loan as any).adminMessage || null;
                    const rejectionReason = (loan as any).rejectionReason || null;
                    const remarks = loan.remarks || adminMessage || rejectionReason || null;
                    
                    return {
                        id: loan.id || (loan as any).loanId || 0,
                        loanId: (loan as any).loanId || loan.id || 0,
                        requestId: `REQ${loan.id || (loan as any).loanId || 0}`,
                        amount: loan.approvedAmount || loan.requestedAmount || loan.amount || 0,
                        requestedAmount: loan.requestedAmount || loan.amount,
                        approvedAmount: loan.approvedAmount,
                        requestDate: loan.createdAt || new Date().toISOString(),
                        actionDate: loan.status === 'APPROVED' || loan.status === 'REJECTED' 
                            ? ((loan as any).approvedAt || loan.updatedAt || loan.createdAt || null)
                            : null,
                        status: loan.status,
                        remarks: remarks,
                        rejectionReason: rejectionReason,
                        adminMessage: adminMessage,
                        tenureMonths: loan.tenureMonths
                    };
                });
                setLoanHistory(history);
            }
        } catch (error) {
            console.error('Error loading loan history:', error);
        } finally {
            setLoading(false);
        }
    };

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'APPROVED': return '#16A34A'; // Green
            case 'REJECTED': return '#DC2626'; // Red
            case 'ONHOLD':
            case 'ON_HOLD': return '#D97706'; // Orange
            case 'PENDING': return '#64748B'; // Gray
            default: return '#64748B';
        }
    };

    const getStatusLabel = (status: string) => {
        switch (status) {
            case 'APPROVED': return 'Approved';
            case 'REJECTED': return 'Rejected';
            case 'ONHOLD':
            case 'ON_HOLD': return 'On Hold';
            case 'PENDING': return 'Pending';
            default: return status;
        }
    };

    const formatDate = (dateString: string | null) => {
        if (!dateString) return '-';
        return new Date(dateString).toLocaleDateString('en-IN', {
            day: '2-digit', month: 'short', year: 'numeric'
        });
    };

    return (
        <SafeAreaView style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={24} color="#0F172A" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Credit Wallet</Text>
                <View style={{ width: 40 }} />
            </View>

            <View style={styles.content}>

                {/* 1. Request Loan Button (Top) */}
                <TouchableOpacity
                    style={styles.mainButton}
                    onPress={() => router.push('/Loan/request')}
                    activeOpacity={0.9}
                >
                    <LinearGradient
                        colors={['#c6040a', '#b91c1c']}
                        style={styles.gradientBg}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                    >
                        <Text style={styles.mainButtonText}>Request Loan</Text>
                        <Ionicons name="add-circle-outline" size={24} color="#fff" style={{ marginLeft: 8 }} />
                    </LinearGradient>
                </TouchableOpacity>


                {/* 2. Loan History List */}
                <Text style={styles.sectionTitle}>Loan History</Text>
                {loading ? (
                    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', paddingVertical: 40 }}>
                        <ActivityIndicator size="large" color="#c6040a" />
                        <Text style={{ marginTop: 12, color: '#64748B', fontSize: 14 }}>Loading loan history...</Text>
                    </View>
                ) : loanHistory.length === 0 ? (
                    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', paddingVertical: 40 }}>
                        <Ionicons name="document-text-outline" size={48} color="#CBD5E1" />
                        <Text style={{ marginTop: 12, color: '#64748B', fontSize: 14 }}>No loan history found</Text>
                    </View>
                ) : (
                <ScrollView contentContainerStyle={styles.listContent} showsVerticalScrollIndicator={false}>
                    {loanHistory.map((loan) => (
                        <TouchableOpacity
                            key={loan.requestId}
                            style={styles.card}
                            onPress={() => setSelectedLoan(loan)}
                            activeOpacity={0.7}
                        >
                            <View style={styles.cardHeader}>
                                <View style={{ flex: 1 }}>
                                    <Text style={styles.amount}>₹{loan.amount.toLocaleString('en-IN')}</Text>
                                </View>
                                <View style={[styles.statusBadge, { backgroundColor: getStatusColor(loan.status) + '15' }]}>
                                    <Text style={[styles.statusText, { color: getStatusColor(loan.status) }]}>
                                        {getStatusLabel(loan.status)}
                                    </Text>
                                </View>
                            </View>
                            <View style={{ marginTop: 12, alignItems: 'flex-end' }}>
                                <StatusTracker status={loan.status} compact={true} />
                            </View>

                            <View style={styles.cardRow}>
                                <Text style={styles.label}>Req: {formatDate(loan.requestDate)}</Text>
                                {(loan.status === 'APPROVED' || loan.status === 'REJECTED') && (
                                    <Text style={styles.label}>
                                        {loan.status === 'APPROVED' ? 'Approved' : 'Rejected'}: {formatDate(loan.actionDate)}
                                    </Text>
                                )}
                            </View>

                            <View style={styles.cardRow}>
                                <Text style={styles.subLabel}>ID: {loan.id}</Text>
                            </View>
                        </TouchableOpacity>
                    ))}
                </ScrollView>
                )}
            </View>

            {/* Modal */}
            <Modal
                visible={!!selectedLoan}
                animationType="slide"
                transparent={true}
                onRequestClose={() => setSelectedLoan(null)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Loan Details</Text>
                            <TouchableOpacity onPress={() => setSelectedLoan(null)} style={styles.closeButton}>
                                <Ionicons name="close" size={24} color="#64748B" />
                            </TouchableOpacity>
                        </View>

                        {selectedLoan && (
                            <View>
                                {/* Info Table */}
                                <View style={styles.detailBox}>
                                    <View style={styles.detailRow}>
                                        <Text style={styles.dLabel}>Loan Amount</Text>
                                        <Text style={styles.dValue}>₹{selectedLoan.amount.toLocaleString('en-IN')}</Text>
                                    </View>
                                    <View style={styles.detailRow}>
                                        <Text style={styles.dLabel}>Status</Text>
                                        <Text style={[styles.dValue, { color: getStatusColor(selectedLoan.status) }]}>
                                            {getStatusLabel(selectedLoan.status)}
                                        </Text>
                                    </View>
                                    <View style={styles.detailRow}>
                                        <Text style={styles.dLabel}>Request Date</Text>
                                        <Text style={styles.dValue}>{formatDate(selectedLoan.requestDate)}</Text>
                                    </View>

                                    {(selectedLoan.status === 'APPROVED' || selectedLoan.status === 'REJECTED') && (
                                        <View style={styles.detailRow}>
                                            <Text style={styles.dLabel}>
                                                {selectedLoan.status === 'APPROVED' ? 'Approved Date' : 'Rejected Date'}
                                            </Text>
                                            <Text style={styles.dValue}>{formatDate(selectedLoan.actionDate)}</Text>
                                        </View>
                                    )}

                                    <View style={[styles.detailRow, { borderBottomWidth: 0 }]}>
                                        <Text style={styles.dLabel}>Loan ID</Text>
                                        <Text style={styles.dValue}>{selectedLoan.id}</Text>
                                    </View>
                                    <View style={[styles.detailRow, { borderBottomWidth: 0, paddingTop: 0 }]}>
                                        <Text style={styles.dLabel}>Request ID</Text>
                                        <Text style={styles.dValue}>{selectedLoan.requestId}</Text>
                                    </View>
                                    
                                    {/* Display Admin Notes */}
                                    {selectedLoan.status === 'APPROVED' && selectedLoan.adminMessage && (
                                        <View style={[styles.detailRow, { borderTopWidth: 1, borderTopColor: '#E5E7EB', paddingTop: 12, marginTop: 8 }]}>
                                            <Text style={[styles.dLabel, { marginBottom: 4 }]}>Admin Message</Text>
                                            <Text style={[styles.dValue, { fontSize: 13, color: '#059669', fontStyle: 'italic' }]}>
                                                {selectedLoan.adminMessage}
                                            </Text>
                                        </View>
                                    )}
                                    
                                    {selectedLoan.status === 'REJECTED' && selectedLoan.rejectionReason && (
                                        <View style={[styles.detailRow, { borderTopWidth: 1, borderTopColor: '#E5E7EB', paddingTop: 12, marginTop: 8 }]}>
                                            <Text style={[styles.dLabel, { marginBottom: 4 }]}>Rejection Reason</Text>
                                            <Text style={[styles.dValue, { fontSize: 13, color: '#DC2626', fontStyle: 'italic' }]}>
                                                {selectedLoan.rejectionReason}
                                            </Text>
                                        </View>
                                    )}
                                    
                                    {(selectedLoan.status === 'ONHOLD' || selectedLoan.status === 'ON_HOLD') && selectedLoan.adminMessage && (
                                        <View style={[styles.detailRow, { borderTopWidth: 1, borderTopColor: '#E5E7EB', paddingTop: 12, marginTop: 8 }]}>
                                            <Text style={[styles.dLabel, { marginBottom: 4 }]}>Admin Message</Text>
                                            <Text style={[styles.dValue, { fontSize: 13, color: '#D97706', fontStyle: 'italic' }]}>
                                                {selectedLoan.adminMessage}
                                            </Text>
                                        </View>
                                    )}
                                </View>

                                {/* Dynamic Visuals */}
                                <View style={styles.visualSection}>
                                    {selectedLoan.status === 'APPROVED' && (
                                        <View style={styles.resultContainer}>
                                            <Ionicons name="checkmark-circle" size={56} color="#16A34A" />
                                            <Text style={[styles.resultText, { color: '#16A34A' }]}>Loan Approved</Text>
                                            <Text style={styles.resultDesc}>Funds have been added to your wallet.</Text>
                                        </View>
                                    )}

                                    {selectedLoan.status === 'REJECTED' && (
                                        <View style={styles.resultContainer}>
                                            <Ionicons name="alert-circle" size={56} color="#DC2626" />
                                            <Text style={[styles.resultText, { color: '#DC2626' }]}>Loan Rejected</Text>
                                            <Text style={styles.resultDesc}>Based on internal policy criteria.</Text>
                                        </View>
                                    )}

                                    {(selectedLoan.status === 'ONHOLD' || selectedLoan.status === 'ON_HOLD') && (
                                        <View style={styles.resultContainer}>
                                            <Ionicons name="pause-circle" size={56} color="#D97706" />
                                            <Text style={[styles.resultText, { color: '#D97706' }]}>Loan On Hold</Text>
                                            <Text style={styles.resultDesc}>Your application is currently on hold by admin.</Text>
                                        </View>
                                    )}

                                    {selectedLoan.status === 'PENDING' && (
                                        <View style={styles.resultContainer}>
                                            <Ionicons name="time-outline" size={56} color="#64748B" />
                                            <Text style={[styles.resultText, { color: '#64748B' }]}>Awaiting Admin Review</Text>
                                            <Text style={styles.resultDesc}>Your application is under review by the admin team. You will be notified once a decision is made.</Text>
                                        </View>
                                    )}

                                    {/* Show tracker for all statuses */}
                                    <View style={{ marginTop: 24, width: '100%' }}>
                                        <Text style={styles.trackerTitle}>Application Status</Text>
                                        <StatusTracker status={selectedLoan.status} />
                                    </View>
                                </View>

                            </View>
                        )}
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
    content: {
        flex: 1,
        padding: 16,
    },

    // Main Button
    mainButton: {
        borderRadius: 12,
        overflow: 'hidden',
        marginBottom: 24,
        shadowColor: '#c6040a',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 8,
        elevation: 4,
    },
    gradientBg: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 16,
    },
    mainButtonText: {
        fontSize: 18,
        fontWeight: '700',
        color: '#fff',
    },

    // List
    sectionTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: '#334155',
        marginBottom: 12,
        marginLeft: 4,
    },
    listContent: {
        paddingBottom: 40,
        gap: 12,
    },
    card: {
        backgroundColor: '#fff',
        borderRadius: 16,
        padding: 16,
        shadowColor: '#64748B',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 2,
        borderWidth: 1,
        borderColor: '#F1F5F9',
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    },
    amount: {
        fontSize: 18,
        fontWeight: '700',
        color: '#0F172A',
    },
    statusBadge: {
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 6,
    },
    statusText: {
        fontSize: 11,
        fontWeight: '700',
        textTransform: 'uppercase',
    },
    cardRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 4,
    },
    label: {
        fontSize: 12,
        color: '#64748B',
    },
    subLabel: {
        fontSize: 11,
        color: '#94A3B8',
    },

    // Modal
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(15, 23, 42, 0.6)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: '#fff',
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        padding: 24,
        paddingBottom: 40,
        minHeight: 500,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
    },
    modalTitle: {
        fontSize: 20,
        fontWeight: '700',
        color: '#0F172A',
    },
    closeButton: {
        padding: 4,
        backgroundColor: '#F1F5F9',
        borderRadius: 20,
    },
    detailBox: {
        backgroundColor: '#F8FAFC',
        borderRadius: 12,
        padding: 16,
        marginBottom: 24,
    },
    detailRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingVertical: 8,
        borderBottomWidth: 1,
        borderBottomColor: '#E2E8F0',
    },
    dLabel: {
        fontSize: 13,
        color: '#64748B',
    },
    dValue: {
        fontSize: 14,
        fontWeight: '600',
        color: '#0F172A',
    },

    // Visuals
    visualSection: {
        alignItems: 'center',
        paddingTop: 10,
    },
    resultContainer: {
        alignItems: 'center',
    },
    resultText: {
        fontSize: 18,
        fontWeight: '700',
        marginTop: 12,
    },
    resultDesc: {
        fontSize: 14,
        color: '#64748B',
        marginTop: 4,
    },
    trackerTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: '#0F172A',
        marginBottom: 20,
        alignSelf: 'flex-start',
        width: '100%',
    },

    // Tracker
    trackerContainer: {
        width: '100%',
        paddingHorizontal: 0,
    },
    trackerLineBase: {
        position: 'absolute',
        top: 9,
        left: 20,
        right: 20,
        height: 2,
        backgroundColor: '#E2E8F0',
    },
    trackerLineFill: {
        position: 'absolute',
        top: 9,
        left: 20,
        height: 2,
        backgroundColor: '#c6040a',
        zIndex: 1,
    },
    stepsRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        width: '100%',
    },
    stepWrapper: {
        alignItems: 'center',
        width: 70,
    },
    stepDot: {
        width: 20,
        height: 20,
        borderRadius: 10,
        backgroundColor: '#fff',
        borderWidth: 2,
        borderColor: '#E2E8F0',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 8,
        zIndex: 2,
    },
    stepDotActive: {
        borderColor: '#c6040a',
        backgroundColor: '#fff',
    },
    stepDotCompleted: {
        backgroundColor: '#c6040a',
        borderColor: '#c6040a',
    },
    stepDotFuture: {
        borderColor: '#E2E8F0',
        backgroundColor: '#fff',
    },
    stepDotInner: {
        width: 10,
        height: 10,
        borderRadius: 5,
        backgroundColor: '#c6040a',
    },
    stepLabel: {
        fontSize: 10,
        color: '#94A3B8',
        textAlign: 'center',
        lineHeight: 14,
    },
    stepLabelActive: {
        color: '#c6040a',
        fontWeight: '700',
    },
    stepLabelCompleted: {
        color: '#0F172A',
        fontWeight: '600',
    },
    stepDotSuccess: {
        backgroundColor: '#16A34A',
        borderColor: '#16A34A',
    },
    stepDotError: {
        backgroundColor: '#DC2626',
        borderColor: '#DC2626',
    },
    stepLabelError: {
        fontSize: 10,
        color: '#DC2626',
        textAlign: 'center',
        lineHeight: 14,
        fontWeight: '600',
    },
    statusResultContainer: {
        alignItems: 'center',
        marginTop: 24,
        paddingTop: 16,
        borderTopWidth: 1,
        borderTopColor: '#F1F5F9',
    },
    finalStatusText: {
        fontSize: 18,
        fontWeight: '700',
        marginBottom: 4,
    },
    finalStatusDesc: {
        fontSize: 14,
        color: '#64748B',
        textAlign: 'center',
    },
});
