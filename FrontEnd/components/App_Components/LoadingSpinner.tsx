import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, Easing, Image, Text } from 'react-native';

interface LoadingSpinnerProps {
  size?: number;
  message?: string;
}

const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({ 
  size = 80, // Reduced default size from 200 to 80
  message 
}) => {
  const pulseAnim = useRef(new Animated.Value(0)).current;
  const rotateAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.9)).current;

  useEffect(() => {
    // Faster pulse animation (reduced duration)
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 600, // Reduced from 1000 to 600
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0,
          duration: 600, // Reduced from 1000 to 600
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    ).start();

    // Slower rotation animation (as requested earlier)
    Animated.loop(
      Animated.timing(rotateAnim, {
        toValue: 1,
        duration: 4000, // Keep slower rotation
        easing: Easing.linear,
        useNativeDriver: true,
      })
    ).start();

    // Faster scale animation
    Animated.loop(
      Animated.sequence([
        Animated.timing(scaleAnim, {
          toValue: 1,
          duration: 500, // Reduced from 800 to 500
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(scaleAnim, {
          toValue: 0.95, // Reduced from 0.9 to 0.95 for subtler effect
          duration: 500, // Reduced from 800 to 500
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, []);

  const pulseOpacity = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.5, 1], // Increased from 0.3-0.8 to 0.5-1 for better visibility
  });

  const rotate = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <View style={styles.container}>
      <View style={styles.loadingContainer}>
        {/* Animated logo image with wrapper */}
        <Animated.View
          style={[
            styles.imageWrapper,
            {
              opacity: pulseOpacity,
              transform: [{ scale: scaleAnim }],
            },
          ]}
        >
          <Image
            source={require('../../assets/retail-billing-bag-bgless.png')}
            style={[styles.loadingImage, { width: size, height: size }]}
            resizeMode="contain"
          />
        </Animated.View>

        {/* Rotating ring around the image - reduced radius */}
        <Animated.View
          style={[
            styles.ring,
            {
              width: size + 15, // Reduced from size + 20 to size + 15
              height: size + 15,
              borderRadius: (size + 15) / 2,
              borderColor: '#c6040a',
              opacity: pulseOpacity.interpolate({
                inputRange: [0, 1],
                outputRange: [0.6, 0.9], // Better visibility
              }),
              transform: [{ rotate }],
            },
          ]}
        />

        {/* Outer pulse ring - reduced radius */}
        <Animated.View
          style={[
            styles.pulseRing,
            {
              width: size + 25, // Reduced from size + 30 to size + 25
              height: size + 25,
              borderRadius: (size + 25) / 2,
              opacity: pulseAnim.interpolate({
                inputRange: [0, 1],
                outputRange: [0, 0.15], // Reduced opacity for subtlety
              }),
              transform: [
                {
                  scale: pulseAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [1, 1.2], // Reduced from 1.3 to 1.2 for subtler effect
                  }),
                },
              ],
            },
          ]}
        />
      </View>
      {message && (
        <Text style={styles.messageText}>{message}</Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    height: '100%',
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  imageWrapper: {
    zIndex: 3,
  },
  loadingImage: {
    zIndex: 3,
  },
  ring: {
    position: 'absolute',
    borderWidth: 2, // Reduced from 3 to 2 for cleaner look
    borderStyle: 'dashed',
    zIndex: 2,
  },
  pulseRing: {
    position: 'absolute',
    borderWidth: 1.5, // Reduced from 2 to 1.5
    borderColor: '#c6040a',
    zIndex: 1,
  },
  messageText: {
    marginTop: 12, // Reduced from 16 to 12
    fontSize: 13, // Reduced from 14 to 13
    color: '#666',
    fontWeight: '500',
  },
});

export default LoadingSpinner;

