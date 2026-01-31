import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, StatusBar, ScrollView, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAppAlert } from '@/components/App_Components/AppAlertProvider';

const RateApp = () => {
  const { showAlert } = useAppAlert();
  const router = useRouter();
  const [selectedRating, setSelectedRating] = useState<number | null>(null);
  const [feedback, setFeedback] = useState('');

  const handleStarRating = (rating: number) => {
    setSelectedRating(rating);
  };

  const handleSubmit = async () => {
    if (!selectedRating) {
      showAlert({
        type: 'error',
        title: 'Please Rate',
        message: 'Please select a rating before submitting.',
      });
      return;
    }

    try {
      // TODO: Send rating to backend API
      // await submitRating({ rating: selectedRating, feedback });
      
      showAlert({
        type: 'success',
        title: 'Thank You!',
        message: 'Thank you for rating our app. Your feedback helps us improve!',
        primaryLabel: 'OK',
        onPrimaryPress: () => router.back(),
      });
    } catch (error) {
      console.error('Error submitting rating:', error);
      showAlert({
        type: 'error',
        title: 'Error',
        message: 'Failed to submit rating. Please try again.',
      });
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity 
          onPress={() => router.push('/Menu-section/menu')} 
          style={styles.backButton}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={24} color="#000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Rate this App</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView 
        style={styles.scrollView} 
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Main Content */}
        <View style={styles.content}>
          {/* App Icon/Logo Placeholder */}
          <View style={styles.appIconContainer}>
            <Ionicons name="storefront" size={64} color="#c6040a" />
          </View>

          <Text style={styles.title}>How would you rate your experience?</Text>
          <Text style={styles.subtitle}>Your feedback helps us improve</Text>

          {/* Star Rating */}
          <View style={styles.ratingSection}>
            <Text style={styles.sectionTitle}>Tap to rate</Text>
            <View style={styles.starContainer}>
              {[1, 2, 3, 4, 5].map((star) => (
                <TouchableOpacity
                  key={star}
                  onPress={() => handleStarRating(star)}
                  activeOpacity={0.7}
                  style={styles.starButton}
                >
                  <Ionicons
                    name={selectedRating && star <= selectedRating ? 'star' : 'star-outline'}
                    size={40}
                    color={selectedRating && star <= selectedRating ? '#FFD700' : '#E0E0E0'}
                  />
                </TouchableOpacity>
              ))}
            </View>
            {selectedRating && (
              <Text style={styles.ratingText}>
                {selectedRating === 5 ? 'Excellent!' :
                 selectedRating === 4 ? 'Great!' :
                 selectedRating === 3 ? 'Good!' :
                 selectedRating === 2 ? 'Not Bad' :
                 selectedRating === 1 ? 'Needs Improvement' : ''}
              </Text>
            )}
          </View>

          {/* Feedback Section */}
          <View style={styles.feedbackSection}>
            <Text style={styles.sectionTitle}>Tell us more (Optional)</Text>
            <TextInput
              style={styles.feedbackInput}
              placeholder="What can we improve? Share your thoughts..."
              placeholderTextColor="#999"
              value={feedback}
              onChangeText={setFeedback}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />
          </View>
        </View>
      </ScrollView>

      {/* Submit Button */}
      <SafeAreaView style={styles.bottomButtonContainer} edges={["bottom"]}>
        <TouchableOpacity
          style={[styles.submitButton, !selectedRating && styles.submitButtonDisabled]}
          onPress={handleSubmit}
          activeOpacity={0.7}
          disabled={!selectedRating}
        >
          <Text style={styles.submitButtonText}>Submit Rating</Text>
        </TouchableOpacity>
      </SafeAreaView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  backButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#000',
  },
  placeholder: {
    width: 32,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 120,
  },
  content: {
    padding: 20,
    alignItems: 'center',
  },
  appIconContainer: {
    width: 100,
    height: 100,
    borderRadius: 20,
    backgroundColor: '#F5F5F5',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#000',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 32,
  },
  ratingSection: {
    width: '100%',
    marginBottom: 32,
    alignItems: 'center',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 16,
  },
  starContainer: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  starButton: {
    padding: 4,
  },
  ratingText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#c6040a',
    marginTop: 8,
  },
  feedbackSection: {
    width: '100%',
    marginBottom: 32,
  },
  feedbackInput: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 12,
    padding: 16,
    fontSize: 15,
    color: '#000',
    backgroundColor: '#fff',
    minHeight: 120,
    textAlignVertical: 'top',
  },
  bottomButtonContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 16,
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 5,
  },
  submitButton: {
    backgroundColor: '#c6040a',
    paddingVertical: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitButtonDisabled: {
    backgroundColor: '#E0E0E0',
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
});

export default RateApp;

