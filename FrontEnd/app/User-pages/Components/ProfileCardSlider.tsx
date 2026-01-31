import React, { useRef } from 'react';
import Profile91Complete from './Profile91Complete';
import { ScrollView, Text, View, StyleSheet, useWindowDimensions, Image, TouchableOpacity } from 'react-native';
import * as Sharing from 'expo-sharing';
import * as Print from 'expo-print';
import { captureRef } from 'react-native-view-shot';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useAppAlert } from '@/components/App_Components/AppAlertProvider';

interface ProfileCardSliderProps {
  userData: {
    businessName: string;
    serviceDescription: string;
    phoneNumber: string;
    email: string;
    businessAddress: string;
  };
  logoUri?: string;
  onLogoSelect?: () => void;
  onShareCard?: (cardIndex: number) => void;
  completionPercentage: number;
}

const styles = StyleSheet.create({
  sliderContainer: {
    marginTop: 4,
    marginBottom: 20,
  },
  profile91Container: {
    marginBottom: 12,
  },
  scrollContainer: {
    flexGrow: 0,
  },
  gradientBackground: {
    flex: 1,
    padding: 20,
  },

  // Card 1 - Cosmic Aurora
  card1: {
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 12,
  },
  card1Orb1: {
    position: 'absolute',
    top: -40,
    right: -40,
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: 'rgba(139, 92, 246, 0.4)',
  },
  card1Orb2: {
    position: 'absolute',
    bottom: -60,
    left: -30,
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: 'rgba(236, 72, 153, 0.3)',
  },
  card1Orb3: {
    position: 'absolute',
    top: 60,
    left: 100,
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(59, 130, 246, 0.25)',
  },
  card1Logo: {
    width: 52,
    height: 52,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  card1Name: {
    fontSize: 26,
    fontWeight: '800',
    color: '#FFFFFF',
    marginTop: 16,
    letterSpacing: 0.5,
  },
  card1Tagline: {
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.7)',
    marginTop: 4,
    fontWeight: '500',
    letterSpacing: 2,
    textTransform: 'uppercase',
  },

  // Card 2 - Sunset Blaze
  card2: {
    shadowColor: '#F97316',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 12,
  },
  card2Wave: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 100,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderTopLeftRadius: 100,
    borderTopRightRadius: 50,
  },
  card2Accent: {
    position: 'absolute',
    top: 20,
    right: 20,
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 3,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  card2AccentInner: {
    position: 'absolute',
    top: 35,
    right: 35,
    width: 70,
    height: 70,
    borderRadius: 35,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },
  card2Logo: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  card2Name: {
    fontSize: 28,
    fontWeight: '800',
    color: '#FFFFFF',
    marginTop: 14,
    textShadowColor: 'rgba(0, 0, 0, 0.2)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },

  // Card 3 - Ocean Depth
  card3: {
    shadowColor: '#0891B2',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 12,
  },
  card3Stripe1: {
    position: 'absolute',
    top: 0,
    right: 60,
    width: 3,
    height: '100%',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  card3Stripe2: {
    position: 'absolute',
    top: 0,
    right: 80,
    width: 6,
    height: '100%',
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
  },
  card3Stripe3: {
    position: 'absolute',
    top: 0,
    right: 110,
    width: 2,
    height: '100%',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  card3Diamond: {
    position: 'absolute',
    top: 30,
    right: 20,
    width: 30,
    height: 30,
    backgroundColor: '#22D3EE',
    transform: [{ rotate: '45deg' }],
  },
  card3Logo: {
    width: 50,
    height: 50,
    borderRadius: 12,
    backgroundColor: 'rgba(34, 211, 238, 0.3)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#22D3EE',
  },
  card3Name: {
    fontSize: 24,
    fontWeight: '700',
    color: '#FFFFFF',
    marginTop: 14,
    letterSpacing: 1,
  },
  card3Badge: {
    marginTop: 6,
    paddingHorizontal: 12,
    paddingVertical: 4,
    backgroundColor: 'rgba(34, 211, 238, 0.2)',
    borderRadius: 20,
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: 'rgba(34, 211, 238, 0.4)',
  },
  card3BadgeText: {
    fontSize: 11,
    color: '#22D3EE',
    fontWeight: '600',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },

  // Card 4 - Emerald Luxe
  card4: {
    shadowColor: '#059669',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 12,
  },
  card4Pattern: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  card4Hex1: {
    position: 'absolute',
    top: -20,
    right: -20,
    width: 120,
    height: 120,
    borderRadius: 24,
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
    transform: [{ rotate: '30deg' }],
  },
  card4Hex2: {
    position: 'absolute',
    top: 10,
    right: 30,
    width: 80,
    height: 80,
    borderRadius: 16,
    backgroundColor: 'rgba(52, 211, 153, 0.15)',
    transform: [{ rotate: '15deg' }],
  },
  card4GoldBar: {
    position: 'absolute',
    bottom: 60,
    right: 0,
    width: 100,
    height: 4,
    backgroundColor: '#FBBF24',
  },
  card4Logo: {
    width: 54,
    height: 54,
    borderRadius: 14,
    backgroundColor: 'rgba(251, 191, 36, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#FBBF24',
  },
  card4Name: {
    fontSize: 26,
    fontWeight: '800',
    color: '#FFFFFF',
    marginTop: 12,
  },
  card4Divider: {
    width: 50,
    height: 3,
    backgroundColor: '#FBBF24',
    marginTop: 8,
    borderRadius: 2,
  },

  // Common Info Styles
  infoContainer: {
    position: 'absolute',
    bottom: 20,
    left: 24,
    right: 60,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  infoIconChip: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  infoText: {
    color: 'rgba(255, 255, 255, 0.9)',
    fontSize: 12,
    fontWeight: '500',
    flex: 1,
  },
  logoText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
  },
  logoImage: {
    width: '100%',
    height: '100%',
    borderRadius: 10,
  },
  logoPlaceholder: {
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: 'rgba(255, 255, 255, 0.5)',
  },
  shareButton: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
});

const ProfileCardSlider: React.FC<ProfileCardSliderProps> = ({ userData, logoUri, onLogoSelect, completionPercentage }) => {
  const { showAlert } = useAppAlert();
  const { width } = useWindowDimensions();
  const cardWidth = width - 40;
  const cardHeight = Math.min(240, width * 0.65);

  // Refs for each card
  const cardRefs = [useRef(null), useRef(null), useRef(null), useRef(null)];

  // Dynamic card style
  const cardStyle = {
    width: cardWidth,
    height: cardHeight,
    borderRadius: 16,
    // Keep spacing only on the right so the first card starts from the left edge
    marginRight: 10,
    overflow: 'hidden' as const,
  };

  const handleLogoPress = () => {
    if (onLogoSelect) {
      onLogoSelect();
    }
  };

  const convertImageToBase64 = async (imageUri: string): Promise<string> => {
    try {
      const response = await fetch(imageUri);
      const blob = await response.blob();
      return await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const base64 = (reader.result as string).split(',')[1];
          resolve(base64);
        };
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
    } catch (error) {
      console.error('Error converting image to base64:', error);
      return '';
    }
  };

  const handleSharePress = async (cardIndex: number) => {
    try {
      const cardRef = cardRefs[cardIndex];
      if (cardRef.current) {
        const uri = await captureRef(cardRef.current, {
          format: 'png',
          quality: 1.0,
          width: 350,
          height: 260,
        });

        const htmlContent = `
          <!DOCTYPE html>
          <html>
            <head>
              <meta charset="utf-8">
              <title>Business Card</title>
              <style>
                body { margin: 0; padding: 20px; font-family: Arial, sans-serif; display: flex; justify-content: center; align-items: center; min-height: 100vh; background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%); }
                .card-container { text-align: center; }
                .card-image { max-width: 100%; height: auto; border-radius: 24px; box-shadow: 0 20px 40px rgba(0,0,0,0.4); }
                .header { margin-bottom: 20px; color: #fff; font-size: 28px; }
              </style>
            </head>
            <body>
              <div class="card-container">
                <h1 class="header">${userData.businessName || 'Business Card'}</h1>
                <img src="data:image/png;base64,${await convertImageToBase64(uri)}" class="card-image" alt="Business Card" />
              </div>
            </body>
          </html>
        `;

        const { uri: pdfUri } = await Print.printToFileAsync({
          html: htmlContent,
          base64: false,
        });

        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(pdfUri, {
            mimeType: 'application/pdf',
            dialogTitle: 'Share Business Card',
          });
        } else {
          showAlert({
            type: 'error',
            title: 'Sharing not available',
            message: 'Sharing is not available on this device.',
          });
        }
      }
    } catch (error) {
      console.error('Error sharing card:', error);
      showAlert({
        type: 'error',
        title: 'Error',
        message: 'Failed to share card. Please try again.',
      });
    }
  };

  const renderLogoButton = (logoStyle: any) => (
    <TouchableOpacity
      style={[logoStyle, logoUri ? {} : styles.logoPlaceholder]}
      onPress={handleLogoPress}
      activeOpacity={0.7}
    >
      {logoUri ? (
        <Image source={{ uri: logoUri }} style={styles.logoImage} resizeMode="contain" />
      ) : (
        <Text style={styles.logoText}>+</Text>
      )}
    </TouchableOpacity>
  );

  const renderContactInfo = () => (
    <View style={styles.infoContainer}>
      <View style={styles.infoRow}>
        <View style={styles.infoIconChip}>
          <Ionicons name="call" size={11} color="#FFFFFF" />
        </View>
        <Text style={styles.infoText} numberOfLines={1}>
          {userData.phoneNumber || 'Add Phone'}
        </Text>
      </View>
      <View style={styles.infoRow}>
        <View style={styles.infoIconChip}>
          <Ionicons name="mail" size={11} color="#FFFFFF" />
        </View>
        <Text style={styles.infoText} numberOfLines={1}>
          {userData.email || 'Add Email'}
        </Text>
      </View>
      <View style={styles.infoRow}>
        <View style={styles.infoIconChip}>
          <Ionicons name="location" size={11} color="#FFFFFF" />
        </View>
        <Text style={styles.infoText} numberOfLines={1}>
          {userData.businessAddress || 'Add Address'}
        </Text>
      </View>
    </View>
  );

  // Card 1 - Cosmic Aurora (Purple/Pink gradient with floating orbs)
  const renderCard1 = () => (
    <View style={[cardStyle, styles.card1]} ref={cardRefs[0]}>
      <LinearGradient
        colors={['#1E1B4B', '#312E81', '#4C1D95']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.gradientBackground}
      >
        {/* Decorative orbs */}
        <View style={styles.card1Orb1} />
        <View style={styles.card1Orb2} />
        <View style={styles.card1Orb3} />

        {/* Logo */}
        {renderLogoButton(styles.card1Logo)}

        {/* Business Name */}
        <Text style={styles.card1Name} numberOfLines={1}>
          {userData.businessName || 'Your Business'}
        </Text>
        {userData.serviceDescription ? (
          <Text style={styles.card1Tagline}>
            {userData.serviceDescription}
          </Text>
        ) : null}

        {/* Contact Info */}
        {renderContactInfo()}

        {/* Share Button */}
        <TouchableOpacity style={styles.shareButton} onPress={() => handleSharePress(0)} activeOpacity={0.8}>
          <Ionicons name="share-social" size={18} color="#FFFFFF" />
        </TouchableOpacity>
      </LinearGradient>
    </View>
  );

  // Card 2 - Sunset Blaze (Orange/Red warm gradient)
  const renderCard2 = () => (
    <View style={[cardStyle, styles.card2]} ref={cardRefs[1]}>
      <LinearGradient
        colors={['#DC2626', '#EA580C', '#F97316']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.gradientBackground}
      >
        {/* Decorative elements */}
        <View style={styles.card2Wave} />
        <View style={styles.card2Accent} />
        <View style={styles.card2AccentInner} />

        {/* Logo */}
        {renderLogoButton(styles.card2Logo)}

        {/* Business Name */}
        <Text style={styles.card2Name} numberOfLines={1}>
          {userData.businessName || 'Your Business'}
        </Text>

        {/* Contact Info */}
        {renderContactInfo()}

        {/* Share Button */}
        <TouchableOpacity style={styles.shareButton} onPress={() => handleSharePress(1)} activeOpacity={0.8}>
          <Ionicons name="share-social" size={18} color="#FFFFFF" />
        </TouchableOpacity>
      </LinearGradient>
    </View>
  );

  // Card 3 - Ocean Depth (Teal/Cyan gradient with geometric stripes)
  const renderCard3 = () => (
    <View style={[cardStyle, styles.card3]} ref={cardRefs[2]}>
      <LinearGradient
        colors={['#0F172A', '#164E63', '#0E7490']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.gradientBackground}
      >
        {/* Decorative stripes */}
        <View style={styles.card3Stripe1} />
        <View style={styles.card3Stripe2} />
        <View style={styles.card3Stripe3} />
        <View style={styles.card3Diamond} />

        {/* Logo */}
        {renderLogoButton(styles.card3Logo)}

        {/* Business Name */}
        <Text style={styles.card3Name} numberOfLines={1}>
          {userData.businessName || 'Your Business'}
        </Text>

        {/* Contact Info */}
        {renderContactInfo()}

        {/* Share Button */}
        <TouchableOpacity style={styles.shareButton} onPress={() => handleSharePress(2)} activeOpacity={0.8}>
          <Ionicons name="share-social" size={18} color="#FFFFFF" />
        </TouchableOpacity>
      </LinearGradient>
    </View>
  );

  // Card 4 - Emerald Luxe (Green/Gold premium gradient)
  const renderCard4 = () => (
    <View style={[cardStyle, styles.card4]} ref={cardRefs[3]}>
      <LinearGradient
        colors={['#064E3B', '#047857', '#059669']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.gradientBackground}
      >
        {/* Decorative elements */}
        <View style={styles.card4Pattern}>
          <View style={styles.card4Hex1} />
          <View style={styles.card4Hex2} />
        </View>

        {/* Logo */}
        {renderLogoButton(styles.card4Logo)}

        {/* Business Name */}
        <Text style={styles.card4Name} numberOfLines={1}>
          {userData.businessName || 'Your Business'}
        </Text>

        {/* Contact Info */}
        {renderContactInfo()}

        {/* Share Button */}
        <TouchableOpacity style={styles.shareButton} onPress={() => handleSharePress(3)} activeOpacity={0.8}>
          <Ionicons name="share-social" size={18} color="#FFFFFF" />
        </TouchableOpacity>
      </LinearGradient>
    </View>
  );

  return (
    <View style={styles.sliderContainer}>
      <View style={styles.profile91Container}>
        <Profile91Complete percentage={completionPercentage} />
      </View>
      <ScrollView
        horizontal
        pagingEnabled={false}
        showsHorizontalScrollIndicator={false}
        style={styles.scrollContainer}
        // Remove left padding so the first card starts from the very left;
        // keep a small right padding for nicer scroll feel.
        contentContainerStyle={{ paddingRight: 10 }}
        snapToInterval={cardWidth + 10}
        decelerationRate="fast"
      >
        {renderCard1()}
        {renderCard2()}
        {renderCard3()}
        {renderCard4()}
      </ScrollView>
    </View>
  );
};

export default ProfileCardSlider;
