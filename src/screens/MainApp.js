import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Alert,
  ScrollView,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { fillerAPI } from '../config/supabase';


const MainApp = () => {
  const handleSignOut = async () => {
    try {
      const result = await fillerAPI.signOut();
      if (result.success) {
        // Sign out successful, App.js will handle the navigation
        console.log('Signed out successfully');
      } else {
        Alert.alert('Error', 'Failed to sign out');
      }
    } catch (error) {
      console.error('Sign out error:', error);
      Alert.alert('Error', 'An error occurred while signing out');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient
        colors={['#1a1a1a', '#2a2a2a']}
        style={styles.gradient}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.logoContainer}>
            <LinearGradient
              colors={['#FF6B35', '#FF8C42']}
              style={styles.logoGradient}
            >
              <Ionicons name="barbell" size={32} color="#fff" />
            </LinearGradient>
            <Text style={styles.logoText}>HERCULIX</Text>
          </View>
          
          <TouchableOpacity onPress={handleSignOut} style={styles.signOutButton}>
            <Ionicons name="log-out" size={24} color="#FF6B35" />
          </TouchableOpacity>
        </View>

        {/* Main Content */}
        <View style={styles.content}>
          <Text style={styles.welcomeTitle}>Welcome to HERCULIX!</Text>
          <Text style={styles.welcomeSubtitle}>
            Your fitness journey starts here
          </Text>



          {/* Feature Cards */}
          <View style={styles.featuresContainer}>
            <View style={styles.featureCard}>
              <View style={styles.featureIcon}>
                <Ionicons name="barbell" size={32} color="#FF6B35" />
              </View>
              <Text style={styles.featureTitle}>TRAIN</Text>
              <Text style={styles.featureDescription}>
                Track your workouts and progress
              </Text>
              <TouchableOpacity style={styles.featureButton}>
                <Text style={styles.featureButtonText}>Coming Soon</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.featureCard}>
              <View style={styles.featureIcon}>
                <Ionicons name="nutrition" size={32} color="#FF6B35" />
              </View>
              <Text style={styles.featureTitle}>FUEL</Text>
              <Text style={styles.featureDescription}>
                Monitor your nutrition and macros
              </Text>
              <TouchableOpacity style={styles.featureButton}>
                <Text style={styles.featureButtonText}>Coming Soon</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.featureCard}>
              <View style={styles.featureIcon}>
                <Ionicons name="trending-up" size={32} color="#FF6B35" />
              </View>
              <Text style={styles.featureTitle}>GROW</Text>
              <Text style={styles.featureDescription}>
                Analyze your progress and results
              </Text>
              <TouchableOpacity style={styles.featureButton}>
                <Text style={styles.featureButtonText}>Coming Soon</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Success Message */}
          <View style={styles.successCard}>
            <Ionicons name="checkmark-circle" size={48} color="#4CAF50" />
            <Text style={styles.successTitle}>Setup Complete!</Text>
            <Text style={styles.successDescription}>
              Your personalized fitness profile has been created. The full app features are currently in development.
            </Text>
          </View>
        </View>
      </LinearGradient>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a1a1a',
  },
  gradient: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 20,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  logoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  logoGradient: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  logoText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FF6B35',
    letterSpacing: 1,
  },
  signOutButton: {
    padding: 8,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 40,
  },
  welcomeTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
    textAlign: 'center',
    marginBottom: 8,
  },
  welcomeSubtitle: {
    fontSize: 16,
    color: '#fff',
    textAlign: 'center',
    opacity: 0.8,
    marginBottom: 40,
  },
  featuresContainer: {
    marginBottom: 30,
  },
  featureCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 107, 53, 0.3)',
  },
  featureIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(255, 107, 53, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  featureTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FF6B35',
    marginBottom: 8,
  },
  featureDescription: {
    fontSize: 14,
    color: '#fff',
    opacity: 0.8,
    marginBottom: 16,
    lineHeight: 20,
  },
  featureButton: {
    backgroundColor: 'rgba(255, 107, 53, 0.2)',
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  featureButtonText: {
    color: '#FF6B35',
    fontSize: 14,
    fontWeight: '600',
  },
  successCard: {
    backgroundColor: 'rgba(76, 175, 80, 0.1)',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(76, 175, 80, 0.3)',
  },
  successTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#4CAF50',
    marginVertical: 12,
  },
  successDescription: {
    fontSize: 14,
    color: '#fff',
    textAlign: 'center',
    opacity: 0.8,
    lineHeight: 20,
  },
});

export default MainApp; 