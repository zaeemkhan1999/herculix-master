import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useOnboarding } from '../../contexts/OnboardingContext';
import OnboardingButton from '../../components/ui/OnboardingButton';

const SubscriptionTrialScreen = ({ navigation }: any) => {
  const { updateOnboardingData } = useOnboarding();

  const handleStartTrial = () => {
    updateOnboardingData({ is_premium: true });
    navigation.navigate('5M_SubscriptionChoiceScreen');
  };

  const handleSkipTrial = () => {
    updateOnboardingData({ is_premium: false });
    navigation.navigate('5M_SubscriptionChoiceScreen');
  };

  const trialFeatures = [
    {
      icon: 'sparkles' as const,
      title: 'AI Workout Generation',
      description: 'Personalized programs adapted to your goals',
      color: '#6A5AE0',
    },
    {
      icon: 'restaurant' as const,
      title: 'Nutrition Tracking',
      description: 'Complete macro and calorie tracking',
      color: '#10B981',
    },
    {
      icon: 'analytics' as const,
      title: 'Advanced Analytics',
      description: 'Detailed progress insights and trends',
      color: '#F59E0B',
    },
    {
      icon: 'people' as const,
      title: 'Community Features',
      description: 'Connect with trainers and workout partners',
      color: '#3B82F6',
    },
    {
      icon: 'trophy' as const,
      title: 'Challenges & Rewards',
      description: 'Compete and earn achievements',
      color: '#EF4444',
    },
  ];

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
                <View style={[styles.progressFill, { width: '100%' }]} />
              </View>
              <Text style={styles.progressText}>10 of 10</Text>
            </View>
          </View>

          {/* Title Section */}
          <View style={styles.titleSection}>
            <View style={styles.iconContainer}>
              <View style={styles.modernIcon}>
                <Ionicons name="star" size={32} color="#6A5AE0" />
              </View>
            </View>
            <Text style={styles.sectionTitle}>Unlock Full Potential</Text>
            <Text style={styles.sectionSubtitle}>
              Start your 7-day free trial
            </Text>
          </View>

          {/* Trial Banner */}
          <View style={styles.trialBanner}>
            <View style={styles.trialIcon}>
              <Ionicons name="gift" size={48} color="#6A5AE0" />
            </View>
            <Text style={styles.trialTitle}>7 Days Free</Text>
            <Text style={styles.trialSubtitle}>Then $3.99/month</Text>
            <Text style={styles.trialNote}>Cancel anytime</Text>
          </View>

          {/* Features List */}
          <View style={styles.featuresContainer}>
            <Text style={styles.featuresTitle}>Premium Features</Text>
            {trialFeatures.map((feature, index) => (
              <View key={index} style={styles.featureItem}>
                <View style={styles.featureIcon}>
                  <Ionicons name={feature.icon} size={24} color={feature.color} />
                </View>
                <View style={styles.featureContent}>
                  <Text style={styles.featureTitle}>{feature.title}</Text>
                  <Text style={styles.featureDescription}>{feature.description}</Text>
                </View>
              </View>
            ))}
          </View>

          {/* Action Buttons */}
          <View style={styles.buttonSection}>
            <OnboardingButton
              variant="primary"
              size="large"
              title="Start Free Trial"
              rightIcon={<Ionicons name="arrow-forward" size={20} color="#FFFFFF" />}
              onPress={handleStartTrial}
              fullWidth
            />
            
            <TouchableOpacity style={styles.skipButton} onPress={handleSkipTrial}>
              <Text style={styles.skipText}>Continue with free version</Text>
            </TouchableOpacity>
          </View>

          {/* Terms */}
          <Text style={styles.terms}>
            By starting your trial, you agree to our Terms of Service and Privacy Policy
          </Text>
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
  trialBanner: {
    backgroundColor: '#F8FAFC',
    borderRadius: 20,
    padding: 30,
    alignItems: 'center',
    marginBottom: 32,
    borderWidth: 2,
    borderColor: '#E2E8F0',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  trialIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 2,
    borderColor: '#E2E8F0',
  },
  trialTitle: {
    fontSize: 32,
    fontWeight: '800',
    color: '#000000',
    marginBottom: 8,
  },
  trialSubtitle: {
    fontSize: 18,
    color: '#6A5AE0',
    marginBottom: 8,
    fontWeight: '600',
  },
  trialNote: {
    fontSize: 14,
    color: '#64748B',
    fontWeight: '500',
  },
  featuresContainer: {
    marginBottom: 32,
  },
  featuresTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#000000',
    marginBottom: 20,
  },
  featureItem: {
    flexDirection: 'row',
    backgroundColor: '#F8FAFC',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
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
  featureContent: {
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
  buttonSection: {
    marginBottom: 24,
  },
  skipButton: {
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 16,
  },
  skipText: {
    fontSize: 16,
    color: '#64748B',
    textDecorationLine: 'underline',
    fontWeight: '500',
  },
  terms: {
    fontSize: 12,
    color: '#94A3B8',
    textAlign: 'center',
    lineHeight: 16,
    paddingHorizontal: 20,
  },
});

export default SubscriptionTrialScreen; 