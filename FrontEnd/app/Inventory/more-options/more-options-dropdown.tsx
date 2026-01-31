import React from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    Modal,
    TouchableWithoutFeedback,
} from 'react-native';
import { router } from 'expo-router';
import Icon from 'react-native-vector-icons/Feather';


// --- 1. Define Props for the Modal ---

interface MoreOptionsModalProps {
    isVisible: boolean;
    onClose: () => void;
    onMarkActivePress: () => void;
    onMarkInactivePress: () => void;
    onUnitsPress: () => void;
}




// --- 3. MoreOptionsModal Component (Bottom Sheet) ---
const MoreOptionsModal: React.FC<MoreOptionsModalProps> = ({
    isVisible,
    onClose = () => { },
    onMarkActivePress = () => { },
    onMarkInactivePress = () => { },
    onUnitsPress = () => { },
}) => {
    const handleBackdropPress = () => {
        onClose();
    };

    const handleMarkActive = () => {
        onMarkActivePress();
        onClose();
        router.push('/Inventory/more-options/active-items');
    };

    const handleMarkInactive = () => {
        onMarkInactivePress();
        onClose();
        router.push('/Inventory/more-options/inactive-items');
    };

    const handleUnitsPress = () => {
        onUnitsPress();
        onClose();
        router.push('/Inventory/more-options/units');
    };

    if (!isVisible) return null;

    return (
        <Modal
            animationType="fade"
            transparent={true}
            visible={isVisible}
            onRequestClose={onClose}
        >
            <TouchableWithoutFeedback onPress={handleBackdropPress}>
                <View style={styles.backdrop} testID="modal-backdrop" />
            </TouchableWithoutFeedback>

            <View style={styles.modalContentContainer} pointerEvents="box-none">
                <View style={styles.modalContent}>
                    <View style={styles.header}>
                        <Text style={styles.headerTitle}>More Options</Text>
                        <TouchableOpacity
                            onPress={onClose}
                            style={styles.closeButton}
                            testID="close-button"
                        >
                            <Icon name="x" size={24} color="#666" />
                        </TouchableOpacity>
                    </View>

                    <View style={styles.actionList}>
                        <TouchableOpacity style={styles.actionRow} onPress={handleMarkActive}>
                            <Text style={styles.actionLabel}>Mark Items Active</Text>
                            <Icon name="chevron-right" size={24} color="#666" />
                        </TouchableOpacity>

                        <TouchableOpacity style={styles.actionRow} onPress={handleMarkInactive}>
                            <Text style={styles.actionLabel}>Mark Items Inactive</Text>
                            <Icon name="chevron-right" size={24} color="#666" />
                        </TouchableOpacity>

                        <TouchableOpacity style={styles.actionRow} onPress={handleUnitsPress}>
                            <Text style={styles.actionLabel}>Units</Text>
                            <Icon name="chevron-right" size={24} color="#666" />
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    backdrop: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.4)',
    },
    modalContentContainer: {
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: '#fff',
        borderTopLeftRadius: 16,
        borderTopRightRadius: 16,
        paddingBottom: 24,
        paddingTop: 12,
        width: '100%',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -3 },
        shadowOpacity: 0.1,
        shadowRadius: 6,
        elevation: 6,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingBottom: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#f0f0f0',
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: '#333',
    },
    closeButton: {
        padding: 6,
        borderRadius: 20,
    },
    actionList: {
        paddingHorizontal: 20,
    },
    actionRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#f2f2f2',
    },
    actionLabel: {
        fontSize: 16,
        color: '#222',
        fontWeight: '500',
    },
});


export default MoreOptionsModal;