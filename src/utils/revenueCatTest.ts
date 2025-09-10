// Test utility to verify RevenueCat integration
import { Platform } from 'react-native';
import { initializeRevenueCat, getOfferings } from '../config/revenuecat';

export const testRevenueCatIntegration = async (): Promise<boolean> => {
  try {
    console.log('🧪 Testing RevenueCat integration...');
    
    // Test initialization
    const initSuccess = await initializeRevenueCat();
    if (!initSuccess) {
      console.error('❌ RevenueCat initialization failed');
      return false;
    }
    
    console.log('✅ RevenueCat initialized successfully');
    
    // Test offerings fetch
    const offerings = await getOfferings();
    if (offerings) {
      console.log('✅ Offerings fetched successfully:', offerings.identifier);
      console.log('📦 Available packages:', offerings.availablePackages?.length || 0);
    } else {
      console.warn('⚠️ No offerings available (this is normal for development)');
    }
    
    console.log('🎉 RevenueCat integration test completed successfully');
    return true;
    
  } catch (error) {
    console.error('❌ RevenueCat integration test failed:', error);
    return false;
  }
};

export const logRevenueCatInfo = () => {
  console.log('📱 Platform:', Platform.OS);
  console.log('🔑 Apple API Key:', process.env.EXPO_PUBLIC_REVENUECAT_APPLE_API_KEY ? 'Set' : 'Not Set');
  console.log('🔑 Google API Key:', process.env.EXPO_PUBLIC_REVENUECAT_GOOGLE_API_KEY ? 'Set' : 'Not Set');
};