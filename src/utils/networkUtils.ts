// Network utility functions for handling connectivity issues
import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import React from 'react';

export interface NetworkState {
  isConnected: boolean;
  isInternetReachable: boolean;
  type: string;
}

export class NetworkManager {
  private static instance: NetworkManager;
  private networkState: NetworkState = {
    isConnected: false,
    isInternetReachable: false,
    type: 'unknown'
  };
  private listeners: ((state: NetworkState) => void)[] = [];

  static getInstance(): NetworkManager {
    if (!NetworkManager.instance) {
      NetworkManager.instance = new NetworkManager();
    }
    return NetworkManager.instance;
  }

  constructor() {
    this.initializeNetworkMonitoring();
  }

  private async initializeNetworkMonitoring() {
    try {
      // Get initial network state
      const state = await NetInfo.fetch();
      this.updateNetworkState(state);
      
      // Subscribe to network state changes
      NetInfo.addEventListener(state => {
        this.updateNetworkState(state);
      });
      
      console.log('📶 Network monitoring initialized with NetInfo');
    } catch (error) {
      console.warn('📶 NetInfo not available, using fallback mode:', error);
      // Fallback to assuming online
      this.networkState = {
        isConnected: true,
        isInternetReachable: true,
        type: 'unknown'
      };
      console.log('📶 Network monitoring initialized (fallback mode)');
    }
  }

  private updateNetworkState(state: any) {
    this.networkState = {
      isConnected: state.isConnected ?? false,
      isInternetReachable: state.isInternetReachable ?? false,
      type: state.type ?? 'unknown'
    };

    // Notify all listeners
    this.listeners.forEach(listener => listener(this.networkState));
    
    console.log('📶 Network state updated:', this.networkState);
  }

  public getNetworkState(): NetworkState {
    return this.networkState;
  }

  public isOnline(): boolean {
    return this.networkState.isConnected && this.networkState.isInternetReachable;
  }

  public addListener(listener: (state: NetworkState) => void): () => void {
    this.listeners.push(listener);
    
    // Return unsubscribe function
    return () => {
      const index = this.listeners.indexOf(listener);
      if (index > -1) {
        this.listeners.splice(index, 1);
      }
    };
  }

  // Cache management for offline mode
  public async cacheUserData(userId: string, userData: any) {
    try {
      await AsyncStorage.setItem(`herculix_cached_user_${userId}`, JSON.stringify({
        data: userData,
        cachedAt: Date.now()
      }));
      console.log('✅ User data cached for offline use');
    } catch (error) {
      console.error('❌ Failed to cache user data:', error);
    }
  }

  public async getCachedUserData(userId: string): Promise<any | null> {
    try {
      const cached = await AsyncStorage.getItem(`herculix_cached_user_${userId}`);
      if (cached) {
        const { data, cachedAt } = JSON.parse(cached);
        const age = Date.now() - cachedAt;
        const maxAge = 24 * 60 * 60 * 1000; // 24 hours

        if (age < maxAge) {
          console.log('📱 Using cached user data (offline mode)');
          return data;
        } else {
          console.log('⏰ Cached user data expired');
          await AsyncStorage.removeItem(`herculix_cached_user_${userId}`);
        }
      }
      return null;
    } catch (error) {
      console.error('❌ Failed to get cached user data:', error);
      return null;
    }
  }
}

// Helper function for retrying network operations with exponential backoff
export const retryNetworkOperation = async <T>(
  operation: () => Promise<T>,
  maxRetries: number = 3,
  baseDelay: number = 1000,
  onRetry?: (attempt: number, error: any) => void
): Promise<T> => {
  let lastError: any;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await operation();
    } catch (error: any) {
      lastError = error;
      
      const isNetworkError = error.message?.includes('Network request failed') ||
                           error.message?.includes('Failed to fetch') ||
                           error.message?.includes('fetch') ||
                           error.code === 'NETWORK_ERROR' ||
                           error.name === 'AbortError';
      
      if (isNetworkError && attempt < maxRetries) {
        const delay = baseDelay * Math.pow(2, attempt); // Exponential backoff
        console.log(`🔄 Network operation failed (attempt ${attempt + 1}/${maxRetries + 1}), retrying in ${delay}ms...`);
        
        if (onRetry) {
          onRetry(attempt + 1, error);
        }
        
        await new Promise(resolve => setTimeout(resolve, delay));
        continue;
      }
      
      // If not a network error or max retries reached, throw the error
      throw error;
    }
  }

  throw lastError;
};

// Hook for React components to use network state
export const useNetworkState = () => {
  const [networkState, setNetworkState] = React.useState<NetworkState>(
    NetworkManager.getInstance().getNetworkState()
  );

  React.useEffect(() => {
    const networkManager = NetworkManager.getInstance();
    const unsubscribe = networkManager.addListener(setNetworkState);
    
    return unsubscribe;
  }, []);

  return {
    ...networkState,
    isOnline: NetworkManager.getInstance().isOnline()
  };
};

export default NetworkManager;
