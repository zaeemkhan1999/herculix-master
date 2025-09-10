import Purchases, { PurchasesOffering, PurchasesPackage } from 'react-native-purchases';
import { Platform } from 'react-native';

// RevenueCat API Keys from environment
// For development, we'll use test keys. In production, replace these with real keys from RevenueCat dashboard
const REVENUECAT_APPLE_API_KEY = process.env.EXPO_PUBLIC_REVENUECAT_APPLE_API_KEY || 'appl_test_key_for_development';
const REVENUECAT_GOOGLE_API_KEY = process.env.EXPO_PUBLIC_REVENUECAT_GOOGLE_API_KEY || 'goog_test_key_for_development';

// Product IDs from App Store Connect
export const PRODUCT_IDS = {
  MONTHLY: 'app.herculix.ai.Monthly',
  YEARLY: 'app.herculix.ai.Annual',
} as const;

// Initialize RevenueCat
export const initializeRevenueCat = async (userId?: string) => {
  try {
    // ALWAYS USE REAL REVENUECAT NOW (not test mode)
    console.log('🚀 RevenueCat: Running in PRODUCTION mode');
    
    // Production configuration
    if (Platform.OS === 'ios') {
      if (REVENUECAT_APPLE_API_KEY.includes('test_key')) {
        console.warn('⚠️ Using test API key for iOS. Please set EXPO_PUBLIC_REVENUECAT_APPLE_API_KEY');
        return false;
      }
      await Purchases.configure({ apiKey: REVENUECAT_APPLE_API_KEY });
    } else if (Platform.OS === 'android') {
      if (REVENUECAT_GOOGLE_API_KEY.includes('test_key')) {
        console.warn('⚠️ Using test API key for Android. Please set EXPO_PUBLIC_REVENUECAT_GOOGLE_API_KEY');
        return false;
      }
      await Purchases.configure({ apiKey: REVENUECAT_GOOGLE_API_KEY });
    } else {
      console.log('📱 Platform not supported for RevenueCat:', Platform.OS);
      return false;
    }
    
    // Set user ID if provided
    if (userId) {
      await Purchases.logIn(userId);
    }
    
    console.log('✅ RevenueCat initialized successfully');
    return true;
  } catch (error) {
    console.error('❌ Failed to initialize RevenueCat:', error);
    return false;
  }
};

// Get available offerings
export const getOfferings = async (): Promise<PurchasesOffering | null> => {
  try {
    const offerings = await Purchases.getOfferings();
    if (offerings.current !== null) {
      console.log('📦 Available offerings:', offerings.current);
      return offerings.current;
    } else {
      console.warn('No current offering available');
      return null;
    }
  } catch (error) {
    console.error('Failed to get offerings:', error);
    return null;
  }
};

// Purchase a package
export const purchasePackage = async (purchasePackage: PurchasesPackage) => {
  try {
    console.log('💳 Starting purchase for package:', purchasePackage.identifier);
    
    // Check if we're in Preview mode (Expo Go)
    const isPreviewMode = purchasePackage.identifier.includes('preview-') || 
                         purchasePackage.product.identifier.includes('preview-');
    
    if (isPreviewMode) {
      console.warn('⚠️ Running in Preview mode (Expo Go) - purchase will be simulated');
      console.warn('⚠️ To test real payments, build the app with EAS Build or use a physical device');
      
      // Simulate successful purchase for Preview mode
      return {
        success: true,
        isPremium: true, // Simulate premium access
        customerInfo: {
          entitlements: {
            active: {
              'Pro': {
                identifier: 'Pro',
                isActive: true,
                willRenew: true,
                periodType: 'normal',
                latestPurchaseDate: new Date().toISOString(),
                originalPurchaseDate: new Date().toISOString(),
                expirationDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), // 7 days from now
                store: 'app_store',
                productIdentifier: purchasePackage.identifier,
                isSandbox: true,
                unsubscribeDetectedAt: null,
                billingIssueDetectedAt: null,
              }
            }
          }
        },
        previewMode: true
      };
    }
    
    const { customerInfo } = await Purchases.purchasePackage(purchasePackage);
    
    // Check if user is now premium
    const isPremium = customerInfo.entitlements.active['Pro'] !== undefined;
    
    console.log('✅ Purchase successful. Is premium:', isPremium);
    console.log('📊 Customer info:', customerInfo);
    
    return {
      success: true,
      isPremium,
      customerInfo,
    };
  } catch (error: any) {
    console.error('❌ Purchase failed:', error);
    
    if (error.userCancelled) {
      return {
        success: false,
        error: 'Purchase was cancelled',
        userCancelled: true,
      };
    } else {
      return {
        success: false,
        error: error.message || 'Purchase failed',
        userCancelled: false,
      };
    }
  }
};

// Restore purchases
export const restorePurchases = async () => {
  try {
    console.log('🔄 Restoring purchases...');
    
    const { customerInfo } = await Purchases.restorePurchases();
    
    // Check if user has premium access
    const isPremium = customerInfo.entitlements.active['Pro'] !== undefined;
    
    console.log('✅ Restore successful. Is premium:', isPremium);
    console.log('📊 Customer info:', customerInfo);
    
    return {
      success: true,
      isPremium,
      customerInfo,
    };
  } catch (error: any) {
    console.error('❌ Restore failed:', error);
    
    // Check if we're in Preview mode
    if (error.message && error.message.includes('Preview API mode')) {
      console.warn('⚠️ Running in Preview mode (Expo Go) - restore will be simulated');
      console.warn('⚠️ To test real restores, build the app with EAS Build or use a physical device');
      
      // Simulate successful restore for Preview mode
      return {
        success: true,
        isPremium: false, // No active subscription in Preview mode
        customerInfo: {
          entitlements: {
            active: {},
            all: {},
            verification: 'NOT_REQUESTED'
          }
        },
        previewMode: true
      };
    }
    
    // Handle other errors gracefully
    return {
      success: false,
      error: error.message || 'Restore failed',
      customerInfo: {
        entitlements: {
          active: {},
          all: {},
          verification: 'NOT_REQUESTED'
        }
      }
    };
  }
};

// Check current subscription status
export const getSubscriptionStatus = async () => {
  try {
    console.log('🔍 Checking subscription status...');
    
    const customerInfo = await Purchases.getCustomerInfo();
    const isPremium = customerInfo.entitlements.active['Pro'] !== undefined;
    
    console.log('📊 Subscription status - Is premium:', isPremium);
    console.log('📊 Customer info:', customerInfo);
    
    return {
      success: true,
      isPremium,
      customerInfo,
    };
  } catch (error) {
    console.error('❌ Failed to get subscription status:', error);
    return {
      success: false,
      error: error.message || 'Failed to get subscription status',
      isPremium: false,
    };
  }
};

// Subscription packages interface
export interface SubscriptionPackage {
  identifier: string;
  packageType: string;
  product: {
    identifier: string;
    description: string;
    title: string;
    price: number;
    priceString: string;
    currencyCode: string;
  };
  offeringIdentifier: string;
}

// Subscription plans configuration
export const SUBSCRIPTION_PLANS = {
  monthly: {
    id: 'app.herculix.ai.Monthly',
    price: 3.99,
    priceString: '$3.99',
    period: 'month',
    savings: null,
  },
  yearly: {
    id: 'app.herculix.ai.Annual',
    price: 39.99,
    priceString: '$39.99',
    period: 'year',
    savings: 'Save 17%',
  },
};

// Premium features list
export const PREMIUM_FEATURES = [
  {
    icon: 'sparkles',
    title: 'AI Workout Generation',
    description: 'Unlimited personalized workout plans generated by AI',
  },
  {
    icon: 'nutrition',
    title: 'Advanced Nutrition',
    description: 'Custom meal plans with macro tracking and recipes',
  },
  {
    icon: 'analytics',
    title: 'Progress Analytics',
    description: 'Detailed insights and progress tracking',
  },
  {
    icon: 'people',
    title: 'Community Access',
    description: 'Connect with trainers and workout partners',
  },
  {
    icon: 'trophy',
    title: 'Challenges & Rewards',
    description: 'Participate in fitness challenges and earn rewards',
  },
  {
    icon: 'cloud-upload',
    title: 'Cloud Sync',
    description: 'Sync your data across all devices',
  },
] as const;