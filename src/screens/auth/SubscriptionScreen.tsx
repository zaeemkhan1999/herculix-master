import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useOnboarding } from '../../contexts/OnboardingContext';
import { HerculixColors, HerculixGradients } from '../../theme/colors';
import { 
  initializeRevenueCat, 
  getOfferings, 
  purchasePackage, 
  restorePurchases,
  PREMIUM_FEATURES,
  SubscriptionPackage
} from '../../config/revenuecat';
import { useAuth } from '../../contexts/AuthContext';

interface SubscriptionScreenProps {
  navigation: any;
}

export default function SubscriptionScreen({ navigation }: SubscriptionScreenProps) {
  const { submitOnboarding, isSubmitting } = useOnboarding();
  const { user } = useAuth();
  
  const [loading, setLoading] = useState(true);
  const [purchasing, setPurchasing] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [packages, setPackages] = useState<SubscriptionPackage[]>([]);
  const [selectedPackage, setSelectedPackage] = useState<SubscriptionPackage | null>(null);

  useEffect(() => {
    initializeRevenueCatAndFetchOfferings();
  }, []);

  const initializeRevenueCatAndFetchOfferings = async () => {
    try {
      setLoading(true);
      
      // Initialize RevenueCat with user ID
      const initSuccess = await initializeRevenueCat(user?.id);
      if (!initSuccess) {
        throw new Error('Failed to initialize RevenueCat');
      }

      // Fetch available offerings
      const offering = await getOfferings();
      if (offering && offering.availablePackages) {
        const formattedPackages = offering.availablePackages.map(pkg => ({
          identifier: pkg.identifier,
          packageType: pkg.packageType,
          product: {
            identifier: pkg.product.identifier,
            description: pkg.product.description,
            title: pkg.product.title,
            price: pkg.product.price,
            priceString: pkg.product.priceString,
            currencyCode: pkg.product.currencyCode,
          },
          offeringIdentifier: pkg.offeringIdentifier,
          originalPackage: pkg, // Store original for purchase
        }));
        
        setPackages(formattedPackages);
        
        // Auto-select the yearly package (best value)
        const yearlyPackage = formattedPackages.find(pkg => 
          pkg.packageType === 'ANNUAL' || pkg.identifier.includes('yearly')
        );
        if (yearlyPackage) {
          setSelectedPackage(yearlyPackage);
        } else if (formattedPackages.length > 0) {
          setSelectedPackage(formattedPackages[0]);
        }
      } else {
        // Fallback packages for testing/development
        const fallbackPackages = [
          {
            identifier: 'yearly_premium',
            packageType: 'ANNUAL',
            product: {
              identifier: 'yearly_premium',
              description: 'Herculix Premium Yearly',
              title: 'Herculix Premium (Yearly)',
              price: 59.99,
              priceString: '$59.99',
              currencyCode: 'USD',
            },
            offeringIdentifier: 'default',
          },
          {
            identifier: 'monthly_premium',
            packageType: 'MONTHLY',
            product: {
              identifier: 'monthly_premium',
              description: 'Herculix Premium Monthly',
              title: 'Herculix Premium (Monthly)',
              price: 9.99,
              priceString: '$9.99',
              currencyCode: 'USD',
            },
            offeringIdentifier: 'default',
          },
        ];
        setPackages(fallbackPackages);
        setSelectedPackage(fallbackPackages[0]);
      }
    } catch (error) {
      console.error('Failed to initialize RevenueCat or fetch offerings:', error);
      Alert.alert(
        'Setup Error',
        'Unable to load subscription options. Please try again.',
        [
          {
            text: 'Retry',
            onPress: initializeRevenueCatAndFetchOfferings,
          },
          {
            text: 'Continue Free',
            onPress: handleContinueFree,
          },
        ]
      );
    } finally {
      setLoading(false);
    }
  };

  const handlePurchase = async () => {
    if (!selectedPackage) {
      Alert.alert('Error', 'Please select a subscription plan.');
      return;
    }

    try {
      setPurchasing(true);

      // Use original package if available, otherwise create mock for testing
      const packageToPurchase = (selectedPackage as any).originalPackage;
      
      if (packageToPurchase) {
        const result = await purchasePackage(packageToPurchase);
        
        if (result.success) {
          // Purchase successful
          await handleSubscriptionComplete(true);
        } else if (result.userCancelled) {
          // User cancelled - no action needed
          console.log('Purchase cancelled by user');
        } else {
          Alert.alert('Purchase Failed', result.error || 'Unable to complete purchase');
        }
      } else {
        // For testing - simulate successful purchase
        await handleSubscriptionComplete(true);
      }
    } catch (error) {
      console.error('Purchase error:', error);
      Alert.alert('Purchase Error', 'Something went wrong. Please try again.');
    } finally {
      setPurchasing(false);
    }
  };

  const handleRestore = async () => {
    try {
      setRestoring(true);
      const result = await restorePurchases();
      
      if (result.success) {
        if (result.isPremium) {
          Alert.alert(
            'Purchases Restored',
            'Your premium subscription has been restored!',
            [{ text: 'Continue', onPress: () => handleSubscriptionComplete(true) }]
          );
        } else {
          Alert.alert('No Purchases Found', 'No previous purchases were found.');
        }
      } else {
        Alert.alert('Restore Failed', result.error || 'Unable to restore purchases');
      }
    } catch (error) {
      console.error('Restore error:', error);
      Alert.alert('Restore Error', 'Something went wrong. Please try again.');
    } finally {
      setRestoring(false);
    }
  };

  const handleContinueFree = async () => {
    await handleSubscriptionComplete(false);
  };

  const handleSubscriptionComplete = async (isPremium: boolean) => {
    try {
      const result = await submitOnboarding(isPremium, false);
      
      if (!result.success) {
        Alert.alert(
          'Error',
          result.error || 'There was an error completing your setup. Please try again.',
          [{ text: 'OK' }]
        );
      }
      // Navigation will be handled by the auth context
    } catch (error) {
      console.error('Onboarding completion error:', error);
      Alert.alert(
        'Error',
        'There was an error completing your setup. Please try again.',
        [{ text: 'OK' }]
      );
    }
  };

  const getPackageDisplayName = (pkg: SubscriptionPackage) => {
    if (pkg.packageType === 'ANNUAL' || pkg.identifier.includes('yearly')) {
      return 'Yearly';
    } else if (pkg.packageType === 'MONTHLY' || pkg.identifier.includes('monthly')) {
      return 'Monthly';
    } else if (pkg.packageType === 'WEEKLY' || pkg.identifier.includes('weekly')) {
      return 'Weekly';
    }
    return 'Premium';
  };

  const getSavingsText = (pkg: SubscriptionPackage) => {
    if (pkg.packageType === 'ANNUAL' || pkg.identifier.includes('yearly')) {
      return 'Save 50%';
    }
    return null;
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <LinearGradient colors={HerculixGradients.dark as any} style={styles.gradient}>
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={HerculixColors.primary.ocean} />
            <Text style={styles.loadingText}>Loading subscription options...</Text>
          </View>
        </LinearGradient>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient colors={HerculixGradients.dark as any} style={styles.gradient}>
        <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.title}>Unlock Your Full Potential</Text>
            <Text style={styles.subtitle}>
              Join thousands of users transforming their fitness journey with Herculix Premium
            </Text>
          </View>

          {/* Features */}
          <View style={styles.featuresContainer}>
            {PREMIUM_FEATURES.map((feature, index) => (
              <View key={index} style={styles.featureItem}>
                <View style={styles.featureIconContainer}>
                  <Ionicons 
                    name={feature.icon as any} 
                    size={24} 
                    color={HerculixColors.primary.ocean} 
                  />
                </View>
                <View style={styles.featureContent}>
                  <Text style={styles.featureTitle}>{feature.title}</Text>
                  <Text style={styles.featureDescription}>{feature.description}</Text>
                </View>
              </View>
            ))}
          </View>

          {/* Subscription Plans */}
          <View style={styles.plansContainer}>
            <Text style={styles.plansTitle}>Choose Your Plan</Text>
            {packages.map((pkg, index) => {
              const isSelected = selectedPackage?.identifier === pkg.identifier;
              const savings = getSavingsText(pkg);
              
              return (
                <TouchableOpacity
                  key={index}
                  style={[styles.planItem, isSelected && styles.planItemSelected]}
                  onPress={() => setSelectedPackage(pkg)}
                >
                  {savings && (
                    <View style={styles.savingsBadge}>
                      <Text style={styles.savingsText}>{savings}</Text>
                    </View>
                  )}
                  
                  <View style={styles.planContent}>
                    <View style={styles.planInfo}>
                      <Text style={[styles.planName, isSelected && styles.planNameSelected]}>
                        {getPackageDisplayName(pkg)}
                      </Text>
                      <Text style={[styles.planDescription, isSelected && styles.planDescriptionSelected]}>
                        {pkg.product.description}
                      </Text>
                    </View>
                    
                    <View style={styles.planPricing}>
                      <Text style={[styles.planPrice, isSelected && styles.planPriceSelected]}>
                        {pkg.product.priceString}
                      </Text>
                      {pkg.packageType === 'ANNUAL' && (
                        <Text style={styles.planPeriod}>per year</Text>
                      )}
                      {pkg.packageType === 'MONTHLY' && (
                        <Text style={styles.planPeriod}>per month</Text>
                      )}
                    </View>
                  </View>
                  
                  <View style={[styles.radioButton, isSelected && styles.radioButtonSelected]}>
                    {isSelected && <View style={styles.radioButtonInner} />}
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Action Buttons */}
          <View style={styles.actionContainer}>
            <TouchableOpacity
              style={styles.subscribeButton}
              onPress={handlePurchase}
              disabled={purchasing || isSubmitting}
            >
              <LinearGradient
                colors={HerculixGradients.primary as any}
                style={styles.subscribeButtonGradient}
              >
                {purchasing ? (
                  <ActivityIndicator color={HerculixColors.light.snow} />
                ) : (
                  <Text style={styles.subscribeButtonText}>
                    Start Your Journey - {selectedPackage?.product.priceString || '$9.99'}
                  </Text>
                )}
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.restoreButton}
              onPress={handleRestore}
              disabled={restoring || isSubmitting}
            >
              {restoring ? (
                <ActivityIndicator color={HerculixColors.secondary.silver} />
              ) : (
                <Text style={styles.restoreButtonText}>Restore Purchases</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.skipButton}
              onPress={handleContinueFree}
              disabled={isSubmitting}
            >
              <Text style={styles.skipButtonText}>Continue with Free Version</Text>
            </TouchableOpacity>
          </View>

          {/* Terms */}
          <View style={styles.termsContainer}>
            <Text style={styles.termsText}>
              By subscribing, you agree to our Terms of Service and Privacy Policy. 
              Subscriptions auto-renew and can be cancelled anytime.
            </Text>
          </View>
        </ScrollView>
      </LinearGradient>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  gradient: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: HerculixColors.light.snow,
    fontSize: 16,
    marginTop: 16,
  },
  header: {
    padding: 24,
    alignItems: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: HerculixColors.light.snow,
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: HerculixColors.secondary.silver,
    textAlign: 'center',
    lineHeight: 22,
  },
  featuresContainer: {
    paddingHorizontal: 24,
    marginBottom: 32,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  featureIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: HerculixColors.dark.charcoal,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  featureContent: {
    flex: 1,
  },
  featureTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: HerculixColors.light.snow,
    marginBottom: 4,
  },
  featureDescription: {
    fontSize: 14,
    color: HerculixColors.secondary.silver,
    lineHeight: 20,
  },
  plansContainer: {
    paddingHorizontal: 24,
    marginBottom: 32,
  },
  plansTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: HerculixColors.light.snow,
    marginBottom: 16,
    textAlign: 'center',
  },
  planItem: {
    backgroundColor: HerculixColors.dark.charcoal,
    borderRadius: 16,
    padding: 20,
    marginBottom: 12,
    borderWidth: 2,
    borderColor: 'transparent',
    position: 'relative',
  },
  planItemSelected: {
    borderColor: HerculixColors.primary.ocean,
    backgroundColor: HerculixColors.dark.midnight,
  },
  savingsBadge: {
    position: 'absolute',
    top: -8,
    right: 16,
    backgroundColor: HerculixColors.accent.emerald,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    zIndex: 1,
  },
  savingsText: {
    color: HerculixColors.light.snow,
    fontSize: 12,
    fontWeight: '600',
  },
  planContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  planInfo: {
    flex: 1,
  },
  planName: {
    fontSize: 18,
    fontWeight: '600',
    color: HerculixColors.light.snow,
    marginBottom: 4,
  },
  planNameSelected: {
    color: HerculixColors.primary.ocean,
  },
  planDescription: {
    fontSize: 14,
    color: HerculixColors.secondary.silver,
  },
  planDescriptionSelected: {
    color: HerculixColors.light.snow,
  },
  planPricing: {
    alignItems: 'flex-end',
    marginRight: 40,
  },
  planPrice: {
    fontSize: 24,
    fontWeight: 'bold',
    color: HerculixColors.light.snow,
  },
  planPriceSelected: {
    color: HerculixColors.primary.ocean,
  },
  planPeriod: {
    fontSize: 12,
    color: HerculixColors.secondary.silver,
  },
  radioButton: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: HerculixColors.secondary.silver,
    justifyContent: 'center',
    alignItems: 'center',
  },
  radioButtonSelected: {
    borderColor: HerculixColors.primary.ocean,
  },
  radioButtonInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: HerculixColors.primary.ocean,
  },
  actionContainer: {
    paddingHorizontal: 24,
    marginBottom: 24,
  },
  subscribeButton: {
    marginBottom: 16,
  },
  subscribeButtonGradient: {
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  subscribeButtonText: {
    color: HerculixColors.light.snow,
    fontSize: 18,
    fontWeight: '600',
  },
  restoreButton: {
    paddingVertical: 12,
    alignItems: 'center',
    marginBottom: 8,
  },
  restoreButtonText: {
    color: HerculixColors.secondary.silver,
    fontSize: 16,
  },
  skipButton: {
    paddingVertical: 12,
    alignItems: 'center',
  },
  skipButtonText: {
    color: HerculixColors.secondary.silver,
    fontSize: 14,
    textDecorationLine: 'underline',
  },
  termsContainer: {
    paddingHorizontal: 24,
    paddingBottom: 24,
  },
  termsText: {
    fontSize: 12,
    color: HerculixColors.secondary.silver,
    textAlign: 'center',
    lineHeight: 16,
  },
});