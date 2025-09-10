import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
  Animated,
  Dimensions,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useOnboarding } from '../../contexts/OnboardingContext';
import OnboardingButton from '../../components/ui/OnboardingButton';
import OnboardingOptionCard from '../../components/common/OnboardingOptionCard';

const { width } = Dimensions.get('window');

const SubscriptionChoiceScreen = ({ navigation }: any) => {
  const { completeOnboarding } = useOnboarding();
  const [selectedPlan] = useState<'premium'>('premium'); // Only premium option

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 500,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const handleContinue = async () => {
    try {
      // Always navigate to payment screen since there's no free option
      navigation.navigate('PaymentScreen');
    } catch (error) {
      console.error('Error navigating to payment:', error);
      Alert.alert('Error', 'Failed to proceed. Please try again.');
    }
  };

  const subscriptionPlans = [
    {
      value: 'premium' as const,
      title: 'Premium Plan',
      subtitle: '7-Day Free Trial',
      description: 'Start your 7-day free trial, then $3.99/month. Cancel anytime during trial.',
      icon: 'diamond' as const,
      color: '#6A5AE0',
      features: [
        'AI Personal Trainer',
        'Advanced Progress Analytics',
        'Personalized Meal Plans',
        'Unlimited Workouts',
        'Priority Support'
      ],
      recommended: true,
      trialInfo: '7-Day Free Trial'
    }
  ];

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        <Animated.View style={[styles.content, { opacity: fadeAnim }]}>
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
                <Animated.View 
                  style={[
                    styles.progressFill, 
                    { 
                      width: '100%'
                    }
                  ]} 
                />
              </View>
              <Text style={styles.progressText}>10 of 10</Text>
            </View>
          </View>

          {/* Title Section */}
          <Animated.View 
            style={[
              styles.titleSection,
              { transform: [{ translateY: slideAnim }] }
            ]}
          >
            <View style={styles.iconContainer}>
              <View style={styles.modernIcon}>
                <Ionicons name="star" size={32} color="#6A5AE0" />
              </View>
            </View>
            <Text style={styles.sectionTitle}>Unlock Premium</Text>
            <Text style={styles.sectionSubtitle}>
              Start your 7-day free trial and get unlimited access to all features
            </Text>
          </Animated.View>

          {/* Trial Banner */}
          <Animated.View 
            style={[
              styles.trialBanner,
              { transform: [{ translateY: slideAnim }] }
            ]}
          >
            <View style={styles.trialIcon}>
              <Ionicons name="gift" size={48} color="#6A5AE0" />
            </View>
            <Text style={styles.trialTitle}>7 Days Free</Text>
            <Text style={styles.trialSubtitle}>Then $3.99/month</Text>
            <Text style={styles.trialNote}>Cancel anytime during trial</Text>
          </Animated.View>

          {/* Subscription Options */}
          <Animated.View 
            style={[
              styles.optionsSection,
              { transform: [{ translateY: slideAnim }] }
            ]}
          >
            {subscriptionPlans.map((plan) => (
              <OnboardingOptionCard
                key={plan.value}
                title={plan.title}
                subtitle={plan.subtitle}
                description={plan.description}
                icon={plan.icon}
                selected={selectedPlan === plan.value}
                onPress={() => {}} // No selection needed since only one option
                features={plan.features}
                recommended={plan.recommended}
                color={plan.color}
              />
            ))}
          </Animated.View>

          {/* Continue Button */}
          <Animated.View 
            style={[
              styles.buttonSection,
              { transform: [{ translateY: slideAnim }] }
            ]}
          >
            <OnboardingButton
              variant="primary"
              size="large"
              title="Start Free Trial"
              rightIcon={<Ionicons name="arrow-forward" size={20} color="#FFFFFF" />}
              onPress={handleContinue}
              fullWidth
            />
          </Animated.View>

          {/* Terms */}
          <Text style={styles.terms}>
            By starting your trial, you agree to our Terms of Service and Privacy Policy. 
            Your subscription will automatically renew unless cancelled at least 24 hours before the end of the trial period.
          </Text>
        </Animated.View>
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
  optionsSection: {
    flex: 1,
    marginBottom: 24,
  },
  buttonSection: {
    paddingTop: 24,
  },
  terms: {
    fontSize: 12,
    color: '#94A3B8',
    textAlign: 'center',
    lineHeight: 16,
    paddingHorizontal: 20,
    marginTop: 16,
  },
});

export default SubscriptionChoiceScreen;