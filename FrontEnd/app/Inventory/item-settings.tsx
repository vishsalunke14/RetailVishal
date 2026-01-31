import * as React from "react";
import { Text, StyleSheet, View, TouchableOpacity } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons, Feather } from "@expo/vector-icons";
import { router } from 'expo-router';
import ComingSoonModal from "../../components/App_Components/ComingSoonModal";

const ItemSettings = () => {
    const [showComingSoon, setShowComingSoon] = React.useState(true);

    React.useEffect(() => {
        setShowComingSoon(true);
    }, []);

    return (
        <SafeAreaView style={styles.safeArea} edges={["left", "right", "bottom"]}>
            <View style={styles.container}>
                <View style={styles.backButtonContainer}>
                    <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                        <Feather name="arrow-left" size={22} color="#333" />
                        <Text style={styles.backButtonText}>Item Settings</Text>
                    </TouchableOpacity>
                </View>

                <View style={styles.emptyContainer}>
                    <Ionicons name="cube-outline" size={64} color="#ccc" />
                    <Text style={styles.emptyText}>Item Settings</Text>
                    <Text style={styles.emptySubtext}>This feature will be available shortly</Text>
                </View>

                <ComingSoonModal
                    visible={showComingSoon}
                    onClose={() => {
                        setShowComingSoon(false);
                        router.back();
                    }}
                    message="Item Settings feature will be available shortly."
                />
            </View>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
        backgroundColor: "#F5F5F5",
    },
    container: {
        flex: 1,
        backgroundColor: "#F5F5F5",
    },
    backButtonContainer: {
        paddingHorizontal: 16,
        paddingVertical: 12,
        backgroundColor: "#fff",
        borderBottomWidth: 1,
        borderBottomColor: "#E0E0E0",
    },
    backButton: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    backButtonText: {
        fontSize: 18,
        fontWeight: "600",
        color: "#333",
        marginLeft: 12,
    },
    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: 60,
    },
    emptyText: {
        fontSize: 20,
        fontWeight: '600',
        color: '#333',
        marginTop: 16,
        marginBottom: 8,
    },
    emptySubtext: {
        fontSize: 14,
        color: '#666',
        textAlign: 'center',
    },
});

export default ItemSettings;