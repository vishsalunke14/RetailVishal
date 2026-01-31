import * as React from "react";
import { Text, StyleSheet, View } from "react-native";

interface ProfileCompleteProps {
    percentage: number;
}

const Profile91Complete: React.FC<ProfileCompleteProps> = ({ percentage }) => {
    return (
        <View style={styles.container}>
            <Text style={styles.text}>Profile {Math.round(percentage)}% Complete</Text>
            <View style={styles.progressBarBackground}>
                <View style={[styles.progressBarFill, { width: `${Math.min(100, Math.max(0, percentage))}%` }]} />
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        marginBottom: 8,
    },
    text: {
        fontSize: 15,
        fontWeight: "700",
        fontFamily: "Inter-Bold",
        color: "#111827",
        marginBottom: 8,
    },
    progressBarBackground: {
        height: 8,
        backgroundColor: "#E5E7EB",
        borderRadius: 4,
        overflow: "hidden",
        width: "100%", // Or flex: 1 if user wants it full width, but 200 is safe based on previous width
    },
    progressBarFill: {
        height: "100%",
        backgroundColor: "#059669", // Green color for progress
        borderRadius: 4,
    }
});

export default Profile91Complete;
