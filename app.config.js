import 'dotenv/config';

export default {
  expo: {
    name: 'Herculix',
    slug: 'herculix',
    version: '1.0.0',
    orientation: 'portrait',
    icon: './assets/icon.png',
    userInterfaceStyle: 'automatic',
    splash: {
      image: './assets/splash.png',
      resizeMode: 'contain',
      backgroundColor: '#1a1a1a'
    },
    assetBundlePatterns: [
      '**/*'
    ],
    ios: {
      supportsTablet: true,
      bundleIdentifier: 'com.herculix.app',
      buildNumber: '1',
      infoPlist: {
        NSLocationWhenInUseUsageDescription: 'Herculix uses your location to find nearby gyms and provide location-based features.',
        NSLocationAlwaysAndWhenInUseUsageDescription: 'Herculix uses your location to find nearby gyms and provide location-based features.',
        NSCameraUsageDescription: 'Herculix uses your camera to take progress photos and enhance your fitness journey.',
        NSPhotoLibraryUsageDescription: 'Herculix accesses your photo library to save progress photos and share your fitness journey.',
        NSMicrophoneUsageDescription: 'Herculix uses your microphone for voice notes and coaching features.',
        UIBackgroundModes: ['location', 'fetch', 'remote-notification'],
        CFBundleURLTypes: [
          {
            CFBundleURLName: 'herculix',
            CFBundleURLSchemes: ['herculix']
          }
        ]
      },
      config: {
        usesNonExemptEncryption: false
      }
    },
    android: {
      adaptiveIcon: {
        foregroundImage: './assets/adaptive-icon.png',
        backgroundColor: '#1a1a1a'
      },
      package: 'com.herculix.app',
      versionCode: 1,
      permissions: [
        'ACCESS_FINE_LOCATION',
        'ACCESS_COARSE_LOCATION',
        'CAMERA',
        'READ_EXTERNAL_STORAGE',
        'WRITE_EXTERNAL_STORAGE',
        'RECORD_AUDIO',
        'INTERNET',
        'ACCESS_NETWORK_STATE',
        'WAKE_LOCK'
      ]
    },
    web: {
      favicon: './assets/favicon.png',
      bundler: 'metro'
    },
    plugins: [
      'expo-location',
      'expo-camera',
      'expo-media-library',
      'expo-notifications'
    ],
    extra: {
      eas: {
        projectId: process.env.EAS_PROJECT_ID
      }
    },
    owner: 'herculix',
    runtimeVersion: {
      policy: 'appVersion'
    },
    updates: {
      url: process.env.EXPO_UPDATE_URL
    }
  }
};
