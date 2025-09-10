import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useOnboarding } from '../../contexts/OnboardingContext';
import OnboardingButton from '../../components/ui/OnboardingButton';
import { 
  getOfferings, 
  purchasePackage, 
  restorePurchases,
  PRODUCT_IDS,
  PREMIUM_FEATURES 
} from '../../config/revenuecat';
import { PurchasesOffering, PurchasesPackage } from 'react-native-purchases';

const PaymentScreen = ({ navigation }: any) => {
  const { submitOnboarding } = useOnboarding();
  const [offerings, setOfferings] = useState<PurchasesOffering | null>(null);
  const [selectedPackage, setSelectedPackage] = useState<PurchasesPackage | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isPurchasing, setIsPurchasing] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);

  useEffect(() => {
    loadOfferings();
  }, []);

  const loadOfferings = async () => {
    try {
      setIsLoading(true);
      const offeringsData = await getOfferings();
      setOfferings(offeringsData);
      
      // Auto-select the first available package
      if (offeringsData?.availablePackages?.length > 0) {
        setSelectedPackage(offeringsData.availablePackages[0]);
      }
    } catch (error) {
      console.error('Failed to load offerings:', error);
      Alert.alert('Error', 'Failed to load subscription options. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handlePurchase = async () => {
    if (!selectedPackage) {
      Alert.alert('Error', 'Please select a subscription plan.');
      return;
    }

    try {
      setIsPurchasing(true);
      console.log('Starting purchase for package:', selectedPackage.identifier);
      
      const result = await purchasePackage(selectedPackage);
      
      if (result.success && result.isPremium) {
        console.log('✅ Purchase successful! User is now premium.');
        
        // Check if this was a Preview mode purchase
        const isPreviewMode = (result as any).previewMode;
        
        let successMessage = 'Your 7-day free trial is active! Enjoy all premium features.';
        let alertTitle = 'Welcome to Premium! 🎉';
        
        if (isPreviewMode) {
          successMessage = 'Preview mode: Trial started successfully!\n\nTo test real payments, build the app with EAS Build or use a physical device.';
          alertTitle = 'Preview Mode - Trial Started! 🎉';
        }
        
        // Submit onboarding with premium status - with better error handling
        try {
          const onboardingResult = await submitOnboarding(true, false);
          
          if (onboardingResult.success) {
            Alert.alert(
              alertTitle,
              successMessage,
              [
                {
                  text: 'Get Started',
                  onPress: () => {
                    console.log('Onboarding completed with premium status');
                  }
                }
              ]
            );
          } else {
            // Onboarding failed but purchase was successful
            console.warn('⚠️ Purchase successful but onboarding failed:', onboardingResult.error);
            Alert.alert(
              'Purchase Successful! 🎉',
              `${successMessage}\n\nNote: Your premium access is active, but there was a temporary issue saving your profile. This will be resolved automatically.`,
              [
                {
                  text: 'Continue',
                  onPress: () => {
                    console.log('Continuing with premium status despite onboarding issue');
                  }
                }
              ]
            );
          }
        } catch (onboardingError) {
          // Network error during onboarding - but purchase was successful
          console.warn('⚠️ Network error during onboarding, but purchase was successful:', onboardingError);
          Alert.alert(
            'Purchase Successful! 🎉',
            `${successMessage}\n\nNote: Your premium access is active. Your profile will be saved when network connection is restored.`,
            [
              {
                text: 'Continue',
                onPress: () => {
                  console.log('Continuing with premium status despite network issues');
                }
              }
            ]
          );
        }
      } else if (result.userCancelled) {
        console.log('Purchase was cancelled by user');
      } else {
        console.error('Purchase failed:', result.error);
        Alert.alert('Purchase Failed', result.error || 'Something went wrong. Please try again.');
      }
    } catch (error) {
      console.error('Purchase error:', error);
      Alert.alert('Error', 'Failed to process purchase. Please try again.');
    } finally {
      setIsPurchasing(false);
    }
  };

  const handleRestore = async () => {
    try {
      setIsRestoring(true);
      console.log('Restoring purchases...');
      
      const result = await restorePurchases();
      
      if (result.success && result.isPremium) {
        console.log('✅ Restore successful! User has premium access.');
        
        // Submit onboarding with premium status - with better error handling
        try {
          const onboardingResult = await submitOnboarding(true, false);
          
          if (onboardingResult.success) {
            Alert.alert(
              'Welcome Back! 🎉',
              'Your premium subscription has been restored.',
              [
                {
                  text: 'Continue',
                  onPress: () => {
                    console.log('Onboarding completed with restored premium status');
                  }
                }
              ]
            );
          } else {
            // Onboarding failed but restore was successful
            console.warn('⚠️ Restore successful but onboarding failed:', onboardingResult.error);
            Alert.alert(
              'Subscription Restored! 🎉',
              'Your premium subscription has been restored.\n\nNote: Your premium access is active, but there was a temporary issue saving your profile. This will be resolved automatically.',
              [
                {
                  text: 'Continue',
                  onPress: () => {
                    console.log('Continuing with restored premium status despite onboarding issue');
                  }
                }
              ]
            );
          }
        } catch (onboardingError) {
          // Network error during onboarding - but restore was successful
          console.warn('⚠️ Network error during onboarding, but restore was successful:', onboardingError);
          Alert.alert(
            'Subscription Restored! 🎉',
            'Your premium subscription has been restored.\n\nNote: Your premium access is active. Your profile will be saved when network connection is restored.',
            [
              {
                text: 'Continue',
                onPress: () => {
                  console.log('Continuing with restored premium status despite network issues');
                }
              }
            ]
          );
        }
      } else {
        console.log('No premium subscription found to restore');
        
        // Check if this was a Preview mode restore
        const isPreviewMode = (result as any).previewMode;
        
        if (isPreviewMode) {
          Alert.alert(
            'Preview Mode - No Subscription Found',
            'No active premium subscription was found to restore.\n\nTo test real restores, build the app with EAS Build or use a physical device.',
            [{ text: 'OK', style: 'default' }]
          );
        } else {
          Alert.alert('No Subscription Found', 'No active premium subscription was found to restore.');
        }
      }
    } catch (error) {
      console.error('Restore error:', error);
      Alert.alert('Error', 'Failed to restore purchases. Please try again.');
    } finally {
      setIsRestoring(false);
    }
  };

  const handleSkip = async () => {
    // Remove this function - no free option available
    Alert.alert(
      'Premium Required',
      'Herculix requires a premium subscription to access all features. Please select a subscription plan to continue.',
      [
        {
          text: 'OK',
          style: 'default'
        }
      ]
    );
  };

  const formatPrice = (packageItem: PurchasesPackage) => {
    const price = packageItem.product.price;
    const currency = packageItem.product.currencyCode;
    const priceString = packageItem.product.priceString;
    
    // Determine if it's monthly or yearly
    const isYearly = packageItem.identifier.includes('Annual') || packageItem.identifier.includes('Yearly');
    const period = isYearly ? 'year' : 'month';
    
    // Calculate savings for yearly plan
    let savings = null;
    if (isYearly) {
      const monthlyPrice = 3.99;
      const yearlyPrice = 39.99;
      const monthlyTotal = monthlyPrice * 12;
      const savingsAmount = monthlyTotal - yearlyPrice;
      const savingsPercent = Math.round((savingsAmount / monthlyTotal) * 100);
      savings = `Save ${savingsPercent}%`;
    }
    
    return {
      price: priceString,
      period,
      savings
    };
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#6A5AE0" />
          <Text style={styles.loadingText}>Loading subscription options...</Text>
        </View>
      </SafeAreaView>
    );
  }

  // Show error if no offerings are available
  if (!offerings || !offerings.availablePackages || offerings.availablePackages.length === 0) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Ionicons name="alert-circle" size={64} color="#EF4444" />
          <Text style={styles.errorTitle}>Subscription Unavailable</Text>
          <Text style={styles.errorText}>
            Subscription options are not available at the moment. Please try again later or contact support.
          </Text>
          <TouchableOpacity 
            style={styles.retryButton}
            onPress={loadOfferings}
          >
            <Text style={styles.retryText}>Try Again</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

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
            <Text style={styles.sectionTitle}>Unlock Premium</Text>
            <Text style={styles.sectionSubtitle}>
              Get unlimited access to all Herculix features
            </Text>
          </View>

          {/* Subscription Options */}
          {offerings?.availablePackages && offerings.availablePackages.length > 0 && (
            <View style={styles.optionsSection}>
              <Text style={styles.optionsTitle}>Choose Your Plan</Text>
              
              {offerings.availablePackages.map((packageItem, index) => {
                const priceInfo = formatPrice(packageItem);
                const isSelected = selectedPackage?.identifier === packageItem.identifier;
                
                return (
                  <TouchableOpacity
                    key={packageItem.identifier}
                    style={[
                      styles.packageCard,
                      isSelected && styles.selectedPackage
                    ]}
                    onPress={() => setSelectedPackage(packageItem)}
                    activeOpacity={0.7}
                  >
                    <View style={styles.packageHeader}>
                      <View style={styles.packageInfo}>
                        <Text style={styles.packageTitle}>
                          {packageItem.identifier.includes('Annual') ? 'Yearly' : 'Monthly'}
                        </Text>
                        <Text style={styles.packageSubtitle}>
                          {packageItem.identifier.includes('Annual') ? 'Billed annually' : 'Billed monthly'}
                        </Text>
                      </View>
                      <View style={styles.priceContainer}>
                        <Text style={styles.priceText}>{priceInfo.price}</Text>
                        <Text style={styles.periodText}>/{priceInfo.period}</Text>
                        {priceInfo.savings && (
                          <View style={styles.savingsBadge}>
                            <Text style={styles.savingsText}>{priceInfo.savings}</Text>
                          </View>
                        )}
                      </View>
                    </View>
                    
                    {isSelected && (
                      <View style={styles.selectedIndicator}>
                        <Ionicons name="checkmark-circle" size={20} color="#6A5AE0" />
                      </View>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
          )}

          {/* Features List */}
          <View style={styles.featuresContainer}>
            <Text style={styles.featuresTitle}>Premium Features</Text>
            {PREMIUM_FEATURES.map((feature, index) => (
              <View key={index} style={styles.featureItem}>
                <View style={styles.featureIcon}>
                  <Ionicons name={feature.icon as any} size={24} color="#6A5AE0" />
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
              title={isPurchasing ? "Processing..." : "Start Free Trial"}
              rightIcon={isPurchasing ? null : <Ionicons name="arrow-forward" size={20} color="#FFFFFF" />}
              onPress={handlePurchase}
              disabled={!selectedPackage || isPurchasing}
              fullWidth
            />
            
            <TouchableOpacity 
              style={styles.restoreButton} 
              onPress={handleRestore}
              disabled={isRestoring}
            >
              {isRestoring ? (
                <ActivityIndicator size="small" color="#6A5AE0" />
              ) : (
                <Text style={styles.restoreText}>Restore Purchases</Text>
              )}
            </TouchableOpacity>
          </View>

          {/* Terms */}
          <Text style={styles.terms}>
            By starting your 7-day free trial, you agree to our Terms of Service and Privacy Policy. 
            Your subscription will automatically renew at $3.99/month unless cancelled at least 24 hours before the end of the trial period.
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#64748B',
  },
  errorTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#000000',
    textAlign: 'center',
    marginTop: 24,
    marginBottom: 12,
  },
  errorText: {
    fontSize: 16,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: 20,
    marginBottom: 24,
  },
  retryButton: {
    paddingVertical: 16,
    paddingHorizontal: 32,
    backgroundColor: '#6A5AE0',
    borderRadius: 12,
    alignItems: 'center',
  },
  retryText: {
    fontSize: 16,
    color: '#FFFFFF',
    fontWeight: '600',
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
  optionsSection: {
    marginBottom: 32,
  },
  optionsTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#000000',
    marginBottom: 16,
  },
  packageCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 16,
    padding: 20,
    marginBottom: 12,
    borderWidth: 2,
    borderColor: '#E2E8F0',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  selectedPackage: {
    borderColor: '#6A5AE0',
    backgroundColor: '#F0F0FF',
  },
  packageHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  packageInfo: {
    flex: 1,
  },
  packageTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#000000',
    marginBottom: 4,
  },
  packageSubtitle: {
    fontSize: 14,
    color: '#64748B',
  },
  priceContainer: {
    alignItems: 'flex-end',
  },
  priceText: {
    fontSize: 24,
    fontWeight: '800',
    color: '#6A5AE0',
  },
  periodText: {
    fontSize: 14,
    color: '#64748B',
  },
  savingsBadge: {
    backgroundColor: '#10B981',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginTop: 4,
  },
  savingsText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  selectedIndicator: {
    position: 'absolute',
    top: 16,
    right: 16,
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
  restoreButton: {
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 16,
  },
  restoreText: {
    fontSize: 16,
    color: '#6A5AE0',
    fontWeight: '600',
  },
  skipButton: {
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 8,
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

export default PaymentScreen;
