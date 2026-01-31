import { Ionicons } from "@expo/vector-icons";
import React, { useState, useEffect, useRef } from "react";
import { View, Text, StyleSheet, TouchableOpacity, Animated, Easing } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import NotificationDrawer from "./NotificationDrawer";
import { getUnreadCount } from "../../services/notificationService";
import { useFocusEffect } from "expo-router";

type HeaderProps = {
    username?: string;
    onUserPress?: () => void;
    onLogout?: () => void;
    onNotificationsPress?: () => void;
    onSettingsPress?: () => void;
};

export default function Header({ username = "User", onUserPress, onLogout, onSettingsPress }: HeaderProps) {
    const [notificationsVisible, setNotificationsVisible] = useState(false);
    const [unreadCount, setUnreadCount] = useState(0);

    // Animation ref
    const bellRotation = useRef(new Animated.Value(0)).current;


    const fetchUnreadCount = async () => {
        try {
            const count = await getUnreadCount();
            setUnreadCount(count);
        } catch (error) {
            console.error("Failed to fetch unread notifications count", error);
        }
    };

    // Fetch on mount and when drawer closes (to update count after reading)
    useEffect(() => {
        fetchUnreadCount();

        // Poll every 30 seconds for new notifications
        const interval = setInterval(fetchUnreadCount, 30000);
        return () => clearInterval(interval);
    }, [notificationsVisible]);

    // Ringing animation
    useEffect(() => {
        let animation: Animated.CompositeAnimation | null = null;

        if (unreadCount > 0) {
            // Create a sequence of wobbles followed by a pause
            const wobble = Animated.sequence([
                Animated.timing(bellRotation, { toValue: -15, duration: 100, useNativeDriver: true, easing: Easing.linear }),
                Animated.timing(bellRotation, { toValue: 15, duration: 100, useNativeDriver: true, easing: Easing.linear }),
                Animated.timing(bellRotation, { toValue: -15, duration: 100, useNativeDriver: true, easing: Easing.linear }),
                Animated.timing(bellRotation, { toValue: 15, duration: 100, useNativeDriver: true, easing: Easing.linear }),
                Animated.timing(bellRotation, { toValue: 0, duration: 100, useNativeDriver: true, easing: Easing.linear }),
                Animated.delay(3000) // Pause for 3 seconds
            ]);

            animation = Animated.loop(wobble);
            animation.start();
        } else {
            // Stop animation and reset to 0
            bellRotation.setValue(0);
        }

        return () => {
            if (animation) {
                animation.stop();
            }
        };
    }, [unreadCount]);

    const onNotificationsPress = () => {
        setNotificationsVisible(true);
    }

    const bellRotateInterpolation = bellRotation.interpolate({
        inputRange: [-15, 15],
        outputRange: ['-15deg', '15deg']
    });

    return (
        <SafeAreaView style={styles.container} edges={["top"]}>
            {/* User Info */}
            <View style={styles.userSection}>
                <TouchableOpacity onPress={onUserPress} activeOpacity={0.7} style={styles.userInfoContainer}>
                    <Ionicons name="person-circle-outline" size={24} color="#000" />
                    <View style={styles.userTextContainer}>
                        <Text style={styles.welcomeText}>Welcome back,</Text>
                        <Text style={styles.userName}>{username}</Text>
                    </View>
                </TouchableOpacity>
                <View style={styles.userIcons}>
                    {onLogout ? (
                        <TouchableOpacity onPress={onLogout} accessibilityLabel="Logout" hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }} style={[styles.iconTouch, { marginLeft: 0 }]}>
                            <Ionicons style={styles.icon} name="log-out-outline" size={22} color="#000" />
                        </TouchableOpacity>
                    ) : null}
                    <TouchableOpacity onPress={onNotificationsPress} accessibilityLabel="Notifications" hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }} style={styles.iconTouch}>
                        <Animated.View style={{ transform: [{ rotate: bellRotateInterpolation }] }}>
                            <Ionicons style={styles.icon} name="notifications-outline" size={22} color="#000" />
                        </Animated.View>
                        {unreadCount > 0 && (
                            <View style={styles.badgeContainer}>
                                <Text style={styles.badgeText}>
                                    {unreadCount > 99 ? '99+' : unreadCount}
                                </Text>
                            </View>
                        )}
                    </TouchableOpacity>
                    {/* <TouchableOpacity onPress={onSettingsPress} accessibilityLabel="Settings" hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }} style={styles.iconTouch}>
                        <Ionicons style={styles.icon} name="settings-outline" size={22} color="#000" />
                    </TouchableOpacity> */}
                </View>
            </View>

            <NotificationDrawer
                visible={notificationsVisible}
                onClose={() => setNotificationsVisible(false)}
            />
        </SafeAreaView>
    )
}

const styles = StyleSheet.create({
    container: {
        backgroundColor: '#d3e4f4'
    },

    // User Info
    userSection: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        backgroundColor: "#fff",
        paddingHorizontal: 16,
        paddingVertical: 12,
        minHeight: 56,

    },
    userInfoContainer: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
    },
    userTextContainer: {
        flexDirection: "column",
        justifyContent: "center",
    },
    welcomeText: {
        fontSize: 11,
        fontWeight: "400",
        color: "#666",
        lineHeight: 14,
    },
    userName: {
        fontSize: 20,
        fontWeight: "600",
        color: "#000",
        lineHeight: 24,
    },
    userIcons: {
        flexDirection: "row",
        alignItems: 'center',
    },
    iconTouch: {
        paddingVertical: 8,
        paddingHorizontal: 8,
        borderRadius: 8,
        marginLeft: 16,
        position: 'relative', // Enable absolute positioning for badge
    },
    icon: {
        opacity: 0.92,
    },
    badgeContainer: {
        position: 'absolute',
        top: 4,
        right: 4,
        backgroundColor: '#ef4444', // Red color
        borderRadius: 10,
        minWidth: 16,
        height: 16,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 3,
        borderWidth: 1.5,
        borderColor: '#fff',
        zIndex: 10,
    },
    badgeText: {
        color: '#fff',
        fontSize: 9,
        fontWeight: 'bold',
        textAlign: 'center',
    },
})