import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  SafeAreaView,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { useOnboarding } from '../../contexts/OnboardingContext';
import OnboardingButton from '../../components/ui/OnboardingButton';

const LocationScreen = ({ navigation }: any) => {
  const { updateOnboardingData } = useOnboarding();
  const [isLoading, setIsLoading] = useState(false);
  const [locationGranted, setLocationGranted] = useState(false);

  const handleLocationPermission = async () => {
    setIsLoading(true);
    try {
      // Request permission
      const { status } = await Location.requestForegroundPermissionsAsync();
      
      if (status === 'granted') {
        setLocationGranted(true);
        
        // Get current location
        const location = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        
        updateOnboardingData({
          location_permission: true,
          last_latitude: location.coords.latitude,
          last_longitude: location.coords.longitude,
        });
        
        Alert.alert(
          'Location Enabled',
          'We can now help you find gyms and fitness facilities nearby!',
          [{ text: 'Great!', onPress: handleContinue }]
        );
      } else {
        updateOnboardingData({
          location_permission: false,
        });
        
        Alert.alert(
          'Location Permission Denied',
          'You can still use HERCULIX, but some features like finding nearby gyms will be limited.',
          [{ text: 'Continue', onPress: handleContinue }]
        );
      }
    } catch (error) {
      console.error('Error requesting location permission:', error);
      Alert.alert(
        'Error',
        'Failed to access location. You can continue without it.',
        [{ text: 'Continue', onPress: handleContinue }]
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleContinue = () => {
    navigation.navigate('5F_ExperienceLevelScreen');
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        <View style={styles.content}>
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity 
              style={styles.backButton}
              onPress={() => navigation.goBack()}
              activeOpacity={0.7}
            >
              <Ionicons name="arrow-back" size={24} color="#000000" />
            </TouchableOpacity>
            
            <View style={styles.progressContainer}>
              <View style={styles.progressBar}>
                <View style={[styles.progressFill, { width: '40%' }]} />
              </View>
              <Text style={styles.progressText}>4 of 10</Text>
            </View>
          </View>

          {/* Title Section */}
          <View style={styles.titleSection}>
            <View style={styles.iconContainer}>
              <View style={styles.modernIcon}>
                <Ionicons 
                  name={locationGranted ? 'location' : 'location-outline'} 
                  size={32} 
                  color="#6A5AE0" 
                />
              </View>
            </View>
            <Text style={styles.sectionTitle}>Enable Location</Text>
            <Text style={styles.sectionSubtitle}>
              Find gyms and connect with the fitness community near you
            </Text>
          </View>

          {/* Features List */}
          <View style={styles.featuresContainer}>
            <View style={styles.featureItem}>
              <View style={styles.featureIcon}>
                <Ionicons name="map" size={24} color="#6A5AE0" />
              </View>
              <View style={styles.featureTextContainer}>
                <Text style={styles.featureTitle}>Find Nearby Gyms</Text>
                <Text style={styles.featureDescription}>
                  Discover fitness facilities in your area
                </Text>
              </View>
            </View>

            <View style={styles.featureItem}>
              <View style={styles.featureIcon}>
                <Ionicons name="people" size={24} color="#10B981" />
              </View>
              <View style={styles.featureTextContainer}>
                <Text style={styles.featureTitle}>Connect Locally</Text>
                <Text style={styles.featureDescription}>
                  Find workout partners and trainers nearby
                </Text>
              </View>
            </View>

            <View style={styles.featureItem}>
              <View style={styles.featureIcon}>
                <Ionicons name="trending-up" size={24} color="#F59E0B" />
              </View>
              <View style={styles.featureTextContainer}>
                <Text style={styles.featureTitle}>Local Challenges</Text>
                <Text style={styles.featureDescription}>
                  Compete in area-specific fitness challenges
                </Text>
              </View>
            </View>
          </View>

          {/* Privacy Note */}
          <View style={styles.privacyContainer}>
            <View style={styles.privacyIcon}>
              <Ionicons name="lock-closed" size={16} color="#64748B" />
            </View>
            <Text style={styles.privacyText}>
              Your location data is private and only used to enhance your fitness experience
            </Text>
          </View>

          {/* Continue Button */}
          <View style={styles.buttonSection}>
            {isLoading ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#6A5AE0" />
                <Text style={styles.loadingText}>Accessing location...</Text>
              </View>
            ) : (
              <OnboardingButton
                variant="primary"
                size="large"
                title={locationGranted ? 'Continue' : 'Enable Location'}
                rightIcon={<Ionicons name="arrow-forward" size={20} color="#FFFFFF" />}
                onPress={locationGranted ? handleContinue : handleLocationPermission}
                fullWidth
              />
            )}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  scrollView: {
    flex: 1,
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    paddingBottom: 32,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 24,
    marginBottom: 32,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F8FAFC',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#E2E8F0',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  progressContainer: {
    alignItems: 'center',
  },
  progressBar: {
    width: 120,
    height: 6,
    backgroundColor: '#E2E8F0',
    borderRadius: 3,
    marginBottom: 8,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#6A5AE0',
    borderRadius: 3,
  },
  progressText: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '500',
  },
  titleSection: {
    alignItems: 'center',
    marginBottom: 32,
  },
  iconContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  modernIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#F8FAFC',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#E2E8F0',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  sectionTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#000000',
    textAlign: 'center',
    marginBottom: 12,
  },
  sectionSubtitle: {
    fontSize: 16,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: 20,
  },
  featuresContainer: {
    marginBottom: 32,
  },
  featureItem: {
    flexDirection: 'row',
    backgroundColor: '#F8FAFC',
    padding: 20,
    borderRadius: 16,
    marginBottom: 16,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#E2E8F0',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  featureIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
    borderWidth: 2,
    borderColor: '#E2E8F0',
  },
  featureTextContainer: {
    flex: 1,
  },
  featureTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#000000',
    marginBottom: 4,
  },
  featureDescription: {
    fontSize: 14,
    color: '#64748B',
    lineHeight: 20,
  },
  privacyContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    padding: 16,
    borderRadius: 12,
    marginBottom: 32,
    borderWidth: 2,
    borderColor: '#E2E8F0',
  },
  privacyIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  privacyText: {
    flex: 1,
    fontSize: 12,
    color: '#64748B',
    lineHeight: 16,
  },
  buttonSection: {
    paddingTop: 24,
  },
  loadingContainer: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#64748B',
    fontWeight: '500',
  },
});

export default LocationScreen; 