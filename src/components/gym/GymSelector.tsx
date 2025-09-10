import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  SafeAreaView,
  ScrollView,
  TextInput,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Location from 'expo-location';
import { supabase } from '../../config/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { HerculixColors, HerculixGradients } from '../../theme/colors';

interface GymData {
  gym_id: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  rating?: number;
  user_ratings_total?: number;
  photo_url?: string;
  yolked_user_count?: number;
  distance?: string;
}

interface GymSelectorProps {
  onGymChange?: () => void;
}

// Google Places API helper functions
const GOOGLE_PLACES_API_KEY = process.env.EXPO_PUBLIC_GOOGLE_PLACES_API_KEY;

const searchNearbyGyms = async (latitude: number, longitude: number, radius: number = 5000) => {
  const url = `https://maps.googleapis.com/maps/api/place/nearbysearch/json?location=${latitude},${longitude}&radius=${radius}&type=gym&key=${GOOGLE_PLACES_API_KEY}`;
  
  try {
    const response = await fetch(url);
    const data = await response.json();
    
    if (data.status !== 'OK' && data.status !== 'ZERO_RESULTS') {
      throw new Error(`Google Places API error: ${data.status}`);
    }
    
    return data.results || [];
  } catch (error) {
    console.error('Error searching nearby gyms:', error);
    return [];
  }
};

const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
  const R = 6371; // Radius of the Earth in kilometers
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = 
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
    Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  const distance = R * c;
  
  if (distance < 1) {
    return `${Math.round(distance * 1000)}m`;
  } else {
    return `${distance.toFixed(1)}km`;
  }
};

export default function GymSelector({ onGymChange }: GymSelectorProps) {
  const { user } = useAuth();
  const [currentGym, setCurrentGym] = useState<GymData | null>(null);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [searchMode, setSearchMode] = useState<'nearby' | 'search'>('nearby');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchLoading, setSearchLoading] = useState(false);
  const [location, setLocation] = useState<Location.LocationObject | null>(null);
  const [nearbyGyms, setNearbyGyms] = useState<any[]>([]);

  useEffect(() => {
    loadCurrentGym();
    requestLocationPermission();
  }, []);

  const requestLocationPermission = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'Location permission is required to find nearby gyms');
        return;
      }
      
      const userLocation = await Location.getCurrentPositionAsync({});
      setLocation(userLocation);
    } catch (error) {
      console.error('Error getting location:', error);
    }
  };

  const loadCurrentGym = async () => {
    try {
      setLoading(true);
      
      if (!user) {
        setLoading(false);
        return;
      }

      const { data: userData } = await supabase
        .from('user')
        .select(`
          default_gym_id,
          gym_location!fk_user_default_gym (
            gym_id,
            name,
            address,
            latitude,
            longitude
          )
        `)
        .eq('user_id', user.id)
        .single();

      if (userData?.gym_location && !Array.isArray(userData.gym_location)) {
        setCurrentGym(userData.gym_location as GymData);
      } else {
        setCurrentGym(null);
      }
    } catch (error) {
      console.error('Error loading current gym:', error);
      setCurrentGym(null);
    } finally {
      setLoading(false);
    }
  };

  const loadNearbyGyms = async () => {
    if (!location) {
      console.log('No location available');
      return;
    }

    setSearchLoading(true);
    try {
      console.log('Loading nearby gyms...');
      const places = await searchNearbyGyms(
        location.coords.latitude,
        location.coords.longitude,
        5000
      );

      const gymData = places.map((place: any) => ({
        place_id: place.place_id,
        name: place.name,
        address: place.vicinity || 'Address not available',
        latitude: place.geometry.location.lat,
        longitude: place.geometry.location.lng,
        rating: place.rating,
        user_ratings_total: place.user_ratings_total,
        distance: calculateDistance(
          location.coords.latitude,
          location.coords.longitude,
          place.geometry.location.lat,
          place.geometry.location.lng
        ),
      }));

      setNearbyGyms(gymData);
      console.log(`Found ${gymData.length} nearby gyms`);
    } catch (error) {
      console.error('Error loading nearby gyms:', error);
      // Fallback to database gyms
      loadDatabaseGyms();
    } finally {
      setSearchLoading(false);
    }
  };

  const loadDatabaseGyms = async () => {
    if (!location) return;

    try {
      const { data: dbGyms, error } = await supabase
        .from('gym_location')
        .select('*');

      if (error) throw error;

      // Filter gyms within 10km
      const nearbyGyms = (dbGyms || []).filter(gym => {
        const distance = calculateDistance(
          location.coords.latitude,
          location.coords.longitude,
          gym.latitude,
          gym.longitude
        );
        return distance.includes('km') ? parseFloat(distance) <= 10 : true;
      });

      const gymData = nearbyGyms.map(gym => ({
        place_id: gym.gym_id,
        name: gym.name,
        address: gym.address,
        latitude: gym.latitude,
        longitude: gym.longitude,
        distance: calculateDistance(
          location.coords.latitude,
          location.coords.longitude,
          gym.latitude,
          gym.longitude
        ),
      }));

      setNearbyGyms(gymData);
      console.log(`Loaded ${gymData.length} gyms from database`);
    } catch (error) {
      console.error('Error loading database gyms:', error);
    }
  };

  const selectGym = async (gym: any) => {
    try {
      if (!user) return;

      console.log('Selecting gym:', gym.name);
      setSearchLoading(true);

      // Insert or update gym in database
      const { data: gymData, error: gymError } = await supabase
        .from('gym_location')
        .upsert({
          gym_id: gym.place_id,
          name: gym.name,
          address: gym.address,
          latitude: gym.latitude,
          longitude: gym.longitude,
        })
        .select()
        .single();

      if (gymError) throw gymError;

      // Update user's default gym
      const { error: userError } = await supabase
        .from('user')
        .update({ default_gym_id: gym.place_id })
        .eq('user_id', user.id);

      if (userError) throw userError;

      setCurrentGym(gymData);
      setModalVisible(false);
      onGymChange?.();

      Alert.alert('Success', `${gym.name} set as your default gym!`);
    } catch (error) {
      console.error('Error selecting gym:', error);
      Alert.alert('Error', 'Failed to set gym. Please try again.');
    } finally {
      setSearchLoading(false);
    }
  };

  const openGymModal = () => {
    setModalVisible(true);
    if (searchMode === 'nearby' && location) {
      loadNearbyGyms();
    }
  };

  if (loading) {
    return (
      <TouchableOpacity style={styles.gymCard} onPress={openGymModal}>
        <View style={styles.gymCardContent}>
          <ActivityIndicator size="small" color={HerculixColors.primary.ocean} />
          <Text style={styles.loadingText}>Loading gym...</Text>
        </View>
      </TouchableOpacity>
    );
  }

  return (
    <>
      {currentGym ? (
        <TouchableOpacity style={styles.gymCard} onPress={openGymModal}>
          <LinearGradient
            colors={[HerculixColors.opacity.ocean20, HerculixColors.opacity.charcoal20]}
            style={styles.gymCardGradient}
          >
            <View style={styles.gymCardContent}>
              <View style={styles.gymIcon}>
                <Ionicons name="fitness" size={24} color={HerculixColors.primary.ocean} />
              </View>
              <View style={styles.gymInfo}>
                <Text style={styles.gymName}>{currentGym.name}</Text>
                <Text style={styles.gymAddress}>{currentGym.address}</Text>
              </View>
              <View style={styles.changeButton}>
                <Text style={styles.changeButtonText}>CHANGE</Text>
                <Ionicons name="chevron-forward" size={16} color={HerculixColors.primary.ocean} />
              </View>
            </View>
          </LinearGradient>
        </TouchableOpacity>
      ) : (
        <TouchableOpacity style={styles.selectGymCard} onPress={openGymModal}>
          <View style={styles.selectGymIcon}>
            <Text style={styles.plusIcon}>+</Text>
          </View>
          <View style={styles.selectGymContent}>
            <Text style={styles.selectGymTitle}>SELECT YOUR GYM</Text>
            <Text style={styles.selectGymSubtitle}>Find and choose your training location</Text>
          </View>
          <View style={styles.arrowIcon}>
            <Ionicons name="arrow-forward" size={20} color={HerculixColors.primary.ocean} />
          </View>
        </TouchableOpacity>
      )}

      {/* Gym Selection Modal */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        presentationStyle="fullScreen"
      >
        <LinearGradient
          colors={HerculixGradients.dark as any}
          style={styles.modalContainer}
        >
          <SafeAreaView style={styles.modalSafeArea}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>SELECT YOUR GYM</Text>
              <TouchableOpacity
                style={styles.modalCloseButton}
                onPress={() => setModalVisible(false)}
              >
                <Ionicons name="close" size={24} color={HerculixColors.light.snow} />
              </TouchableOpacity>
            </View>

            {/* Mode Toggle */}
            <View style={styles.modeToggle}>
              <TouchableOpacity
                style={[styles.modeButton, searchMode === 'nearby' && styles.activeModeButton]}
                onPress={() => {
                  setSearchMode('nearby');
                  if (location) loadNearbyGyms();
                }}
              >
                <Ionicons 
                  name="location" 
                  size={16} 
                  color={searchMode === 'nearby' ? HerculixColors.light.snow : HerculixColors.secondary.silver} 
                />
                <Text style={[
                  styles.modeButtonText,
                  searchMode === 'nearby' && styles.activeModeButtonText
                ]}>
                  Nearby
                </Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[styles.modeButton, searchMode === 'search' && styles.activeModeButton]}
                onPress={() => setSearchMode('search')}
              >
                <Ionicons 
                  name="search" 
                  size={16} 
                  color={searchMode === 'search' ? HerculixColors.light.snow : HerculixColors.secondary.silver} 
                />
                <Text style={[
                  styles.modeButtonText,
                  searchMode === 'search' && styles.activeModeButtonText
                ]}>
                  Search
                </Text>
              </TouchableOpacity>
            </View>

            {/* Search Bar (only in search mode) */}
            {searchMode === 'search' && (
              <View style={styles.searchContainer}>
                <TextInput
                  style={styles.searchInput}
                  placeholder="Search for gyms..."
                  placeholderTextColor={HerculixColors.secondary.silver}
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  autoFocus={true}
                />
              </View>
            )}

            <ScrollView style={styles.modalContent}>
              {searchLoading ? (
                <View style={styles.loadingContainer}>
                  <ActivityIndicator size="large" color={HerculixColors.primary.ocean} />
                  <Text style={styles.loadingText}>
                    {searchMode === 'nearby' ? 'Finding nearby gyms...' : 'Searching...'}
                  </Text>
                </View>
              ) : (
                <>
                  <Text style={styles.modalSectionTitle}>
                    {searchMode === 'nearby' ? 'NEARBY GYMS' : 'SEARCH RESULTS'}
                  </Text>
                  {nearbyGyms.map((gym, index) => (
                    <TouchableOpacity
                      key={gym.place_id || index}
                      style={styles.gymListItem}
                      onPress={() => selectGym(gym)}
                    >
                      <View style={styles.gymListIcon}>
                        <Ionicons name="fitness" size={20} color={HerculixColors.primary.ocean} />
                      </View>
                      <View style={styles.gymListInfo}>
                        <Text style={styles.gymListName}>{gym.name}</Text>
                        <Text style={styles.gymListAddress}>{gym.address}</Text>
                        {gym.distance && (
                          <Text style={styles.gymListDistance}>{gym.distance} away</Text>
                        )}
                      </View>
                      <Ionicons name="chevron-forward" size={16} color={HerculixColors.secondary.silver} />
                    </TouchableOpacity>
                  ))}
                  
                  {nearbyGyms.length === 0 && !searchLoading && (
                    <View style={styles.emptyState}>
                      <Ionicons name="location-outline" size={48} color={HerculixColors.secondary.silver} />
                      <Text style={styles.emptyText}>
                        {searchMode === 'nearby' ? 'No nearby gyms found' : 'No gyms found'}
                      </Text>
                      <Text style={styles.emptySubtext}>
                        {searchMode === 'nearby' ? 'Try expanding your search area' : 'Try a different search term'}
                      </Text>
                    </View>
                  )}
                </>
              )}
            </ScrollView>
          </SafeAreaView>
        </LinearGradient>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  gymCard: {
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 16,
  },
  gymCardGradient: {
    padding: 20,
  },
  gymCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  gymIcon: {
    width: 50,
    height: 50,
    backgroundColor: HerculixColors.opacity.ocean20,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  gymInfo: {
    flex: 1,
  },
  gymName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: HerculixColors.light.snow,
    marginBottom: 4,
  },
  gymAddress: {
    fontSize: 14,
    color: HerculixColors.secondary.silver,
  },
  changeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: HerculixColors.opacity.ocean20,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
  },
  changeButtonText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: HerculixColors.primary.ocean,
    marginRight: 4,
    letterSpacing: 1,
    fontFamily: 'monospace',
  },
  selectGymCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: HerculixColors.opacity.white10,
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: HerculixColors.opacity.ocean20,
  },
  selectGymIcon: {
    width: 50,
    height: 50,
    backgroundColor: HerculixColors.primary.ocean,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  plusIcon: {
    fontSize: 24,
    fontWeight: 'bold',
    color: HerculixColors.light.snow,
  },
  selectGymContent: {
    flex: 1,
  },
  selectGymTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: HerculixColors.light.snow,
    marginBottom: 4,
    letterSpacing: 1,
    fontFamily: 'monospace',
  },
  selectGymSubtitle: {
    fontSize: 12,
    color: HerculixColors.secondary.silver,
  },
  arrowIcon: {
    marginLeft: 12,
  },
  loadingText: {
    fontSize: 14,
    color: HerculixColors.secondary.silver,
    marginLeft: 12,
  },
  modalContainer: {
    flex: 1,
  },
  modalSafeArea: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 20,
    borderBottomWidth: 1,
    borderBottomColor: HerculixColors.dark.slate,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: HerculixColors.light.snow,
    letterSpacing: 2,
    fontFamily: 'monospace',
  },
  modalCloseButton: {
    padding: 8,
  },
  modeToggle: {
    flexDirection: 'row',
    marginHorizontal: 24,
    marginVertical: 16,
    backgroundColor: HerculixColors.dark.coal,
    borderRadius: 12,
    padding: 4,
  },
  modeButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  activeModeButton: {
    backgroundColor: HerculixColors.primary.ocean,
  },
  modeButtonText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: HerculixColors.secondary.silver,
    marginLeft: 8,
    letterSpacing: 1,
    fontFamily: 'monospace',
  },
  activeModeButtonText: {
    color: HerculixColors.light.snow,
  },
  searchContainer: {
    paddingHorizontal: 24,
    marginBottom: 16,
  },
  searchInput: {
    backgroundColor: HerculixColors.opacity.white10,
    borderRadius: 12,
    padding: 16,
    color: HerculixColors.light.snow,
    fontSize: 16,
    borderWidth: 1,
    borderColor: HerculixColors.opacity.ocean20,
  },
  modalContent: {
    flex: 1,
    paddingHorizontal: 24,
  },
  modalSectionTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: HerculixColors.secondary.silver,
    letterSpacing: 1,
    marginBottom: 16,
    fontFamily: 'monospace',
  },
  gymListItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: HerculixColors.opacity.white10,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: HerculixColors.opacity.ocean20,
  },
  gymListIcon: {
    width: 40,
    height: 40,
    backgroundColor: HerculixColors.opacity.ocean20,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  gymListInfo: {
    flex: 1,
  },
  gymListName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: HerculixColors.light.snow,
    marginBottom: 2,
  },
  gymListAddress: {
    fontSize: 12,
    color: HerculixColors.secondary.silver,
    marginBottom: 2,
  },
  gymListDistance: {
    fontSize: 10,
    color: HerculixColors.primary.ocean,
    fontFamily: 'monospace',
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    fontSize: 16,
    color: HerculixColors.light.snow,
    marginTop: 16,
    fontWeight: '600',
  },
  emptySubtext: {
    fontSize: 12,
    color: HerculixColors.secondary.silver,
    marginTop: 4,
    textAlign: 'center',
  },
}); 