import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
  Modal,
  TextInput,
  ActivityIndicator,
  Dimensions,
  Animated,
  RefreshControl,
  SafeAreaView,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../config/supabase';
import * as ImagePicker from 'expo-image-picker';
import { LineChart } from 'react-native-chart-kit';
import { Theme } from '../../theme';
import { HCard, HButton, HChip, HProgressRing, HBottomSheet } from '../ui';
import HHeatmapCalendar from '../ui/HHeatmapCalendar';
import ProgressMemoriesV2 from './ProgressMemoriesV2';
import PhotoComparison from './PhotoComparison';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

interface ProgressPhoto {
  id: string;
  photo_url: string;
  weight_kg: number;
  body_fat_percentage?: number;
  notes?: string;
  photo_date: string;
  created_at: string;
}

interface WeightLog {
  id: string;
  weight_kg: number;
  log_date: string;
  notes?: string;
}

interface ActivityLog {
  activity_date: string;
  has_workout: boolean;
  has_nutrition_log: boolean;
  workout_count: number;
  nutrition_entries_count: number;
  date?: string;
}

export default function ProgressHubV2() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'photos'>('overview');
  // Always show all-time; remove timeframe state
  
  // Data states
  const [photos, setPhotos] = useState<ProgressPhoto[]>([]);
  const [weightLogs, setWeightLogs] = useState<WeightLog[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  const [currentStreak, setCurrentStreak] = useState(0);
  const [longestStreak, setLongestStreak] = useState(0);
  
  // Modal states
  const [showPhotoUpload, setShowPhotoUpload] = useState(false);
  const [showWeightInput, setShowWeightInput] = useState(false);
  const [showMemories, setShowMemories] = useState(false);
  const [showPhotoComparison, setShowPhotoComparison] = useState(false);
  const [uploading, setUploading] = useState(false);
  
  // Form states
  const [newWeight, setNewWeight] = useState('');
  const [newBodyFat, setNewBodyFat] = useState('');
  const [photoNotes, setPhotoNotes] = useState('');
  const [selectedImage, setSelectedImage] = useState<any>(null);
  const [hasMorePhotos, setHasMorePhotos] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  const scrollY = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (user) {
      loadAllData();
    }
  }, [user]);

  const loadAllData = async () => {
    setLoading(true);
    try {
      await Promise.all([
        loadProgressPhotos(),
        loadWeightLogs(),
        loadActivityLogs(),
      ]);
    } catch (error) {
      console.error('Error loading progress data:', error);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadAllData();
    setRefreshing(false);
  };

  const loadProgressPhotos = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('user_progress_photos')
        .select('*')
        .eq('user_id', user.id)
        .order('photo_date', { ascending: false })
        .limit(20); // Load only recent photos initially for faster loading

      if (error) throw error;

      // Use public URLs instead of signed URLs for faster loading
      // If photos are stored with public access, we can use direct URLs
      const photosWithUrls = (data || []).map((photo) => {
        // If the photo_url is already a full URL, use it directly
        if (photo.photo_url.startsWith('http')) {
          return photo;
        }
        
        // Otherwise, construct the public URL
        const publicUrl = `${supabase.storage.from('progress-photos').getPublicUrl(photo.photo_url).data.publicUrl}`;
        
        return {
          ...photo,
          photo_url: publicUrl,
        };
      });

      // Optimize photo URLs for faster loading
      const optimizedPhotos = photosWithUrls.map((photo) => {
        // Add query parameters for optimization
        const optimizedUrl = photo.photo_url.includes('?') 
          ? `${photo.photo_url}&w=400&h=400&fit=crop&q=80`
          : `${photo.photo_url}?w=400&h=400&fit=crop&q=80`;
        
        return {
          ...photo,
          photo_url: optimizedUrl,
        };
      });

      setPhotos(optimizedPhotos);
      setHasMorePhotos(optimizedPhotos.length >= 20);
      
      // Note: Removed browser Image preloading to avoid Node.js compatibility issues
      // React Native Image components handle caching automatically
    } catch (error) {
      console.error('Error loading photos:', error);
    }
  };

  const loadMorePhotos = async () => {
    if (loadingMore || !hasMorePhotos) return;
    
    setLoadingMore(true);
    try {
      const { data, error } = await supabase
        .from('user_progress_photos')
        .select('*')
        .eq('user_id', user.id)
        .order('photo_date', { ascending: false })
        .range(photos.length, photos.length + 9);

      if (error) throw error;

      const photosWithUrls = (data || []).map((photo) => {
        if (photo.photo_url.startsWith('http')) {
          return photo;
        }
        const publicUrl = `${supabase.storage.from('progress-photos').getPublicUrl(photo.photo_url).data.publicUrl}`;
        return { ...photo, photo_url: publicUrl };
      });

      const optimizedPhotos = photosWithUrls.map((photo) => {
        const optimizedUrl = photo.photo_url.includes('?') 
          ? `${photo.photo_url}&w=400&h=400&fit=crop&q=80`
          : `${photo.photo_url}?w=400&h=400&fit=crop&q=80`;
        return { ...photo, photo_url: optimizedUrl };
      });

      setPhotos(prev => [...prev, ...optimizedPhotos]);
      setHasMorePhotos(optimizedPhotos.length >= 10);
      
      // Note: Removed browser Image preloading to avoid Node.js compatibility issues
      // React Native Image components handle caching automatically
    } catch (error) {
      console.error('Error loading more photos:', error);
    } finally {
      setLoadingMore(false);
    }
  };

  const loadWeightLogs = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('user_weight_log')
        .select('*')
        .eq('user_id', user.id)
        .order('log_date', { ascending: false })
        .limit(30);

      if (error) throw error;
      setWeightLogs(data || []);
    } catch (error) {
      console.error('Error loading weight logs:', error);
    }
  };

  const loadActivityLogs = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('daily_activity_log')
        .select('*')
        .eq('user_id', user.id)
        .order('activity_date', { ascending: false })
        .limit(365);

      if (error) throw error;
      
      const logs = data || [];
      setActivityLogs(logs);
      
      // Calculate streaks
      calculateStreaks(logs);
    } catch (error) {
      console.error('Error loading activity logs:', error);
    }
  };

  const calculateStreaks = (logs: ActivityLog[]) => {
    if (!logs || logs.length === 0) {
      setCurrentStreak(0);
      setLongestStreak(0);
      return;
    }

    let current = 0;
    let longest = 0;
    let tempStreak = 0;
    const today = new Date().toISOString().split('T')[0];
    
    // Sort logs by date descending
    const sortedLogs = [...logs].sort((a, b) => 
      new Date(b.date || b.activity_date).getTime() - new Date(a.date || a.activity_date).getTime()
    );

    // Check if today or yesterday has activity for current streak
    const firstLogDate = new Date(sortedLogs[0].date || sortedLogs[0].activity_date);
    const todayDate = new Date(today);
    const diffDays = Math.floor((todayDate.getTime() - firstLogDate.getTime()) / (1000 * 60 * 60 * 24));
    
    if (diffDays <= 1 && (sortedLogs[0].has_workout || sortedLogs[0].has_nutrition_log)) {
      current = 1;
      
      for (let i = 1; i < sortedLogs.length; i++) {
        const currentDate = new Date(sortedLogs[i].date || sortedLogs[i].activity_date);
        const prevDate = new Date(sortedLogs[i - 1].date || sortedLogs[i - 1].activity_date);
        const dayDiff = Math.floor((prevDate.getTime() - currentDate.getTime()) / (1000 * 60 * 60 * 24));
        
        if (dayDiff === 1 && (sortedLogs[i].has_workout || sortedLogs[i].has_nutrition_log)) {
          current++;
        } else {
          break;
        }
      }
    }

    // Calculate longest streak
    for (let i = 0; i < sortedLogs.length; i++) {
      if (sortedLogs[i].has_workout || sortedLogs[i].has_nutrition_log) {
        tempStreak = 1;
        
        for (let j = i + 1; j < sortedLogs.length; j++) {
          const currentDate = new Date(sortedLogs[j].date || sortedLogs[j].activity_date);
          const prevDate = new Date(sortedLogs[j - 1].date || sortedLogs[j - 1].activity_date);
          const dayDiff = Math.floor((prevDate.getTime() - currentDate.getTime()) / (1000 * 60 * 60 * 24));
          
          if (dayDiff === 1 && (sortedLogs[j].has_workout || sortedLogs[j].has_nutrition_log)) {
            tempStreak++;
          } else {
            break;
          }
        }
        
        longest = Math.max(longest, tempStreak);
      }
    }

    setCurrentStreak(current);
    setLongestStreak(longest);
  };

  const pickImage = async () => {
    const preferredMediaTypes = (ImagePicker as any).MediaType?.Images
      ? [(ImagePicker as any).MediaType.Images]
      : (ImagePicker as any).MediaType?.image
        ? [(ImagePicker as any).MediaType.image]
        : (ImagePicker as any).MediaTypeOptions?.Images || ImagePicker.MediaTypeOptions.Images;

    const result = await ImagePicker.launchImageLibraryAsync({
      // Prefer new API if available; fallback to deprecated to avoid runtime errors on older types
      mediaTypes: preferredMediaTypes as any,
      allowsEditing: true,
      aspect: [3, 4],
      quality: 0.8,
    });

    if (!result.canceled) {
      setSelectedImage(result.assets[0]);
      setShowPhotoUpload(true);
    }
  };

  const uploadProgressPhoto = async () => {
    if (!user || !selectedImage || !newWeight) return;

    setUploading(true);
    try {
      // Upload image to Supabase storage
      const fileName = `${user.id}/${Date.now()}.jpg`;
      const formData = new FormData();
      formData.append('file', {
        uri: selectedImage.uri,
        type: 'image/jpeg',
        name: fileName,
      } as any);

      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('progress-photos')
        .upload(fileName, formData);

      if (uploadError) throw uploadError;

      // Save photo record
      const { error: dbError } = await supabase
        .from('user_progress_photos')
        .insert({
          user_id: user.id,
          photo_url: fileName,
          weight_kg: parseFloat(newWeight),
          body_fat_percentage: newBodyFat ? parseFloat(newBodyFat) : null,
          notes: photoNotes,
          photo_date: new Date().toISOString().split('T')[0],
        });

      if (dbError) throw dbError;

      // Also log weight (upsert to avoid duplicate user/date)
      await supabase
        .from('user_weight_log')
        .upsert([
          {
            user_id: user.id,
            weight_kg: parseFloat(newWeight),
            log_date: new Date().toISOString().split('T')[0],
            notes: 'Progress photo weight',
          },
        ], { onConflict: 'user_id,log_date' });

      Alert.alert('Success', 'Progress photo uploaded!');
      resetPhotoForm();
      loadAllData();
    } catch (error) {
      console.error('Error uploading photo:', error);
      Alert.alert('Error', 'Failed to upload photo');
    } finally {
      setUploading(false);
    }
  };

  const resetPhotoForm = () => {
    setSelectedImage(null);
    setNewWeight('');
    setNewBodyFat('');
    setPhotoNotes('');
    setShowPhotoUpload(false);
  };

  const logWeight = async () => {
    if (!user || !newWeight) return;

    try {
      const { error } = await supabase
        .from('user_weight_log')
        .upsert([
          {
            user_id: user.id,
            weight_kg: parseFloat(newWeight),
            log_date: new Date().toISOString().split('T')[0],
          },
        ], { onConflict: 'user_id,log_date' });

      if (error) throw error;

      Alert.alert('Success', 'Weight logged!');
      setNewWeight('');
      setShowWeightInput(false);
      loadWeightLogs();
    } catch (error) {
      console.error('Error logging weight:', error);
      Alert.alert('Error', 'Failed to log weight');
    }
  };

  const getHeatmapData = () => {
    const data: any = {};
    
    activityLogs.forEach(log => {
      const date = log.date || log.activity_date;
      let value = 0;
      
      if (log.has_workout && log.has_nutrition_log) {
        value = 100; // Both activities
      } else if (log.has_workout) {
        value = 66; // Just workout
      } else if (log.has_nutrition_log) {
        value = 33; // Just nutrition
      }
      
      data[date] = { value, data: log };
    });
    
    return data;
  };

  const getWeightChartData = () => {
    // All-time chart: sort & show all points with monthly labels for readability
    const sortedLogs = [...weightLogs].sort((a, b) =>
      new Date(a.log_date).getTime() - new Date(b.log_date).getTime()
    );
    
    return {
      labels: sortedLogs.map((log, idx) => {
        const date = new Date(log.log_date);
        // Show fewer labels to reduce clutter
        return idx % Math.ceil(sortedLogs.length / 8) === 0
          ? `${date.getMonth() + 1}/${date.getFullYear().toString().slice(-2)}`
          : '';
      }),
      datasets: [{
        data: sortedLogs.map(log => log.weight_kg),
        color: (opacity = 1) => Theme.colors.primary[500],
        strokeWidth: 2,
      }],
    };
  };

  const renderOverviewTab = () => (
    <ScrollView
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={Theme.colors.primary[500]}
        />
      }
    >
      {/* Streak Cards */}
      <View style={styles.streakContainer}>
        <HCard variant="gradient" gradientColors={Theme.colors.gradients.fire} style={styles.streakCard}>
          <Ionicons name="flame" size={32} color={Theme.colors.text.primary} />
          <Text style={styles.streakNumber}>{currentStreak}</Text>
          <Text style={styles.streakLabel}>Current Streak</Text>
        </HCard>
        
        <HCard variant="gradient" gradientColors={Theme.colors.gradients.purple} style={styles.streakCard}>
          <Ionicons name="trophy" size={32} color={Theme.colors.text.primary} />
          <Text style={styles.streakNumber}>{longestStreak}</Text>
          <Text style={styles.streakLabel}>Longest Streak</Text>
        </HCard>
      </View>

      {/* Activity Heatmap */}
      <HCard variant="elevated" style={styles.heatmapCard}>
        <Text style={styles.sectionTitle}>Activity Overview</Text>
        <Text style={styles.sectionSubtitle}>Your consistency over the past year</Text>
        
        <HHeatmapCalendar
          data={getHeatmapData()}
          onDayPress={(date, data) => {
            if (data) {
              Alert.alert(
                `Activity on ${date}`,
                `Workout: ${data.has_workout ? 'Yes' : 'No'}\nNutrition: ${data.has_nutrition_log ? 'Yes' : 'No'}`
              );
            }
          }}
        />
        
        <View style={styles.legendContainer}>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: Theme.colors.accent.error }]} />
            <Text style={styles.legendText}>Workout Only</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: Theme.colors.accent.info }]} />
            <Text style={styles.legendText}>Nutrition Only</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: Theme.colors.accent.warning }]} />
            <Text style={styles.legendText}>Both</Text>
          </View>
        </View>
      </HCard>

      {/* Weight Progress */}
      <HCard variant="elevated" style={styles.chartCard}>
        <View style={styles.chartHeader}>
          <Text style={styles.sectionTitle}>Weight Progress</Text>
          <View style={styles.chartControls}>
            <TouchableOpacity onPress={() => setShowWeightInput(true)}>
              <Ionicons name="add-circle" size={24} color={Theme.colors.primary[500]} />
            </TouchableOpacity>
          </View>
        </View>
        
        {weightLogs.length > 0 ? (
          <>
            <LineChart
              data={getWeightChartData()}
              width={screenWidth - Theme.spacing.lg * 4}
              height={200}
              chartConfig={{
                backgroundColor: 'transparent',
                backgroundGradientFrom: Theme.colors.background.primary,
                backgroundGradientTo: Theme.colors.background.primary,
                decimalPlaces: 1,
                color: (opacity = 1) => Theme.colors.primary[500],
                labelColor: (opacity = 1) => Theme.colors.text.secondary,
                style: {
                  borderRadius: Theme.radius.md,
                },
                propsForDots: {
                  r: '6',
                  strokeWidth: '2',
                  stroke: Theme.colors.primary[500],
                },
              }}
              bezier
              style={styles.chart}
            />
            
            {weightLogs.length > 0 && (
              <View style={styles.weightStats}>
                <View style={styles.weightStat}>
                  <Text style={styles.weightStatLabel}>Current</Text>
                  <Text style={styles.weightStatValue}>{weightLogs[0].weight_kg} kg</Text>
                </View>
                <View style={styles.weightStat}>
                  <Text style={styles.weightStatLabel}>Change</Text>
                  <Text style={[
                    styles.weightStatValue,
                    { color: weightLogs[0].weight_kg < weightLogs[weightLogs.length - 1].weight_kg 
                      ? Theme.colors.accent.success 
                      : Theme.colors.accent.error 
                    }
                  ]}>
                    {(weightLogs[0].weight_kg - weightLogs[weightLogs.length - 1].weight_kg).toFixed(1)} kg
                  </Text>
                </View>
              </View>
            )}
          </>
        ) : (
          <View style={styles.emptyChart}>
            <Text style={styles.emptyText}>No weight data yet</Text>
            <HButton
              title="Log Weight"
              variant="primary"
              size="small"
              onPress={() => setShowWeightInput(true)}
            />
          </View>
        )}
      </HCard>
    </ScrollView>
  );

  const renderPhotosTab = () => (
    <View style={styles.photosContainer}>
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Theme.colors.primary[500]} />
          <Text style={styles.loadingText}>Loading photos...</Text>
        </View>
      ) : photos.length > 0 ? (
        <>
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.photosGrid}
          >
            {photos.map((photo, index) => (
              <TouchableOpacity
                key={photo.id}
                style={styles.photoCard}
                onPress={() => setShowMemories(true)}
              >
                                 <Image 
                   source={{ 
                     uri: photo.photo_url,
                     cache: 'force-cache'
                   }} 
                   style={styles.photoImage}
                   resizeMode="cover"
                   fadeDuration={0}
                   onLoadStart={() => {
                     console.log('🔄 Loading photo:', photo.photo_url);
                   }}
                   onLoad={() => {
                     console.log('✅ Photo loaded successfully');
                   }}
                 />
          <LinearGradient
            colors={['transparent' as any, 'rgba(0,0,0,0.8)' as any]}
                  style={styles.photoOverlay}
                >
                  <Text style={styles.photoDate}>
                    {new Date(photo.photo_date).toLocaleDateString()}
                  </Text>
                  <Text style={styles.photoWeight}>{photo.weight_kg} kg</Text>
                </LinearGradient>
              </TouchableOpacity>
            ))}
          </ScrollView>
          
          {/* Load More Button */}
          {hasMorePhotos && (
            <View style={styles.loadMoreContainer}>
              <HButton
                title={loadingMore ? "Loading..." : "Load More Photos"}
                variant="outline"
                size="small"
                onPress={loadMorePhotos}
                disabled={loadingMore}
                leftIcon={loadingMore ? 
                  <ActivityIndicator size="small" color={Theme.colors.primary[500]} /> : 
                  <Ionicons name="add-circle-outline" size={16} color={Theme.colors.primary[500]} />
                }
              />
            </View>
          )}
          
          <TouchableOpacity style={styles.fab} onPress={pickImage}>
            <LinearGradient
              colors={Theme.colors.gradients.primary as any}
              style={styles.fabGradient}
            >
              <Ionicons name="camera" size={24} color={Theme.colors.text.primary} />
            </LinearGradient>
          </TouchableOpacity>
          
          {photos.length > 1 && (
            <TouchableOpacity 
              style={[styles.fab, styles.compareFab]} 
              onPress={() => setShowPhotoComparison(true)}
            >
              <LinearGradient
                colors={[Theme.colors.accent.amber, Theme.colors.accent.coral] as any}
                style={styles.fabGradient}
              >
                <Ionicons name="git-compare" size={24} color={Theme.colors.text.primary} />
              </LinearGradient>
            </TouchableOpacity>
          )}
        </>
      ) : (
        <View style={styles.emptyPhotos}>
          <Ionicons name="images-outline" size={64} color={Theme.colors.text.tertiary} />
          <Text style={styles.emptyTitle}>No Progress Photos Yet</Text>
          <Text style={styles.emptyDescription}>
            Track your transformation by taking regular progress photos
          </Text>
          <HButton
            title="Take First Photo"
            variant="gradient"
            size="medium"
            onPress={pickImage}
            leftIcon={<Ionicons name="camera" size={20} color={Theme.colors.text.primary} />}
            style={styles.firstPhotoButton}
          />
        </View>
      )}
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Progress Hub</Text>
      </View>

      {/* Tab Navigation */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'overview' && styles.activeTab]}
          onPress={() => setActiveTab('overview')}
        >
          <Ionicons 
            name="analytics" 
            size={20} 
            color={activeTab === 'overview' ? Theme.colors.primary[500] : Theme.colors.text.secondary}
            style={styles.tabIcon}
          />
          <Text style={[styles.tabText, activeTab === 'overview' && styles.activeTabText]}>
            Overview
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[styles.tab, activeTab === 'photos' && styles.activeTab]}
          onPress={() => setActiveTab('photos')}
        >
          <Ionicons 
            name="camera" 
            size={20} 
            color={activeTab === 'photos' ? Theme.colors.primary[500] : Theme.colors.text.secondary}
            style={styles.tabIcon}
          />
          <Text style={[styles.tabText, activeTab === 'photos' && styles.activeTabText]}>
            Photos
          </Text>
        </TouchableOpacity>
        

      </View>

      {/* Content */}
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Theme.colors.primary[500]} />
        </View>
      ) : (
        <View style={styles.content}>
          {activeTab === 'overview' && renderOverviewTab()}
          {activeTab === 'photos' && renderPhotosTab()}
        </View>
      )}

      {/* Photo Upload Modal */}
      <HBottomSheet
        visible={showPhotoUpload}
        onClose={() => !uploading && resetPhotoForm()}
        title="Log Progress Photo"
        height={Math.min(screenHeight * 0.9, 700)}
      >
        <KeyboardAvoidingView 
          style={styles.keyboardAvoidingView}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          keyboardVerticalOffset={Platform.OS === 'ios' ? 100 : 0}
        >
          <ScrollView 
            style={styles.uploadForm}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {selectedImage && (
              <Image source={{ uri: selectedImage.uri }} style={styles.previewImage} />
            )}
            
            <View style={styles.inputRow}>
              <Text style={styles.inputLabel}>Weight (kg)</Text>
              <TextInput
                style={styles.input}
                value={newWeight}
                onChangeText={setNewWeight}
                keyboardType="numeric"
                placeholder="0.0"
                placeholderTextColor={Theme.colors.text.tertiary}
              />
            </View>
            
            <View style={styles.inputRow}>
              <Text style={styles.inputLabel}>Body Fat % (optional)</Text>
              <TextInput
                style={styles.input}
                value={newBodyFat}
                onChangeText={setNewBodyFat}
                keyboardType="numeric"
                placeholder="0.0"
                placeholderTextColor={Theme.colors.text.tertiary}
              />
            </View>
            
            <TextInput
              style={[styles.input, styles.notesInput]}
              value={photoNotes}
              onChangeText={setPhotoNotes}
              placeholder="Notes (optional)"
              placeholderTextColor={Theme.colors.text.tertiary}
              multiline
              numberOfLines={3}
            />
            
            <View style={styles.buttonSpacing}>
              <HButton
                title="Upload Photo"
                variant="gradient"
                size="large"
                fullWidth
                loading={uploading}
                onPress={uploadProgressPhoto}
                disabled={!newWeight || uploading}
              />
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </HBottomSheet>

      {/* Weight Input Modal */}
      <HBottomSheet
        visible={showWeightInput}
        onClose={() => {
          setShowWeightInput(false);
          setNewWeight('');
        }}
        title="Log Weight"
        height={Math.min(screenHeight * 0.9, 600)}
      >
        <KeyboardAvoidingView 
          style={styles.keyboardAvoidingView}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          keyboardVerticalOffset={Platform.OS === 'ios' ? 100 : 0}
        >
          <View style={styles.weightForm}>
            <Text style={styles.weightInputLabel}>Weight (kg)</Text>
            <TextInput
              style={styles.weightInput}
              value={newWeight}
              onChangeText={setNewWeight}
              keyboardType="numeric"
              placeholder="0.0"
              placeholderTextColor={Theme.colors.text.tertiary}
              autoFocus
            />
            
            <View style={styles.buttonSpacing}>
              <HButton
                title="Log Weight"
                variant="gradient"
                size="large"
                fullWidth
                onPress={logWeight}
                disabled={!newWeight}
              />
            </View>
          </View>
        </KeyboardAvoidingView>
      </HBottomSheet>

      {/* Progress Memories Modal */}
      {showMemories && photos.length > 0 && (
        <ProgressMemoriesV2
          photos={photos}
          visible={showMemories}
          onClose={() => setShowMemories(false)}
          onComparePress={() => {
            setShowMemories(false);
            setShowPhotoComparison(true);
          }}
        />
      )}

      {/* Photo Comparison Modal */}
      {showPhotoComparison && photos.length > 0 && (
        <PhotoComparison
          photos={photos}
          visible={showPhotoComparison}
          onClose={() => setShowPhotoComparison(false)}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.background.secondary,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Theme.spacing.lg,
    paddingVertical: Theme.spacing.md,
    backgroundColor: Theme.colors.background.primary,
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.neutral[100],
  },
  headerTitle: {
    ...Theme.typography.heading.h4,
    color: Theme.colors.text.primary,
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: Theme.colors.background.primary,
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.neutral[100],
  },
  tab: {
    flex: 1,
    paddingVertical: Theme.spacing.md,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
  },
  activeTab: {
    borderBottomWidth: 2,
    borderBottomColor: Theme.colors.primary[500],
  },
  tabText: {
    ...Theme.typography.body.medium,
    color: Theme.colors.text.secondary,
  },
  activeTabText: {
    color: Theme.colors.primary[500],
    fontWeight: '600',
  },
  tabIcon: {
    marginRight: Theme.spacing.xs,
  },
  content: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  streakContainer: {
    flexDirection: 'row',
    paddingHorizontal: Theme.spacing.lg,
    paddingTop: Theme.spacing.lg,
    gap: Theme.spacing.md,
  },
  streakCard: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: Theme.spacing.lg,
  },
  streakNumber: {
    ...Theme.typography.heading.h2,
    color: Theme.colors.text.primary,
    marginVertical: Theme.spacing.xs,
  },
  streakLabel: {
    ...Theme.typography.caption.medium,
    color: 'rgba(255,255,255,0.8)',
  },
  heatmapCard: {
    marginHorizontal: Theme.spacing.lg,
    marginTop: Theme.spacing.lg,
  },
  sectionTitle: {
    ...Theme.typography.heading.h5,
    color: Theme.colors.text.primary,
    marginBottom: Theme.spacing.xs,
  },
  sectionSubtitle: {
    ...Theme.typography.body.small,
    color: Theme.colors.text.secondary,
    marginBottom: Theme.spacing.md,
  },
  legendContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: Theme.spacing.lg,
    marginTop: Theme.spacing.md,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Theme.spacing.xs,
  },
  legendDot: {
    width: 12,
    height: 12,
    borderRadius: 2,
  },
  legendText: {
    ...Theme.typography.caption.medium,
    color: Theme.colors.text.secondary,
  },
  chartCard: {
    marginHorizontal: Theme.spacing.lg,
    marginTop: Theme.spacing.lg,
    marginBottom: Theme.spacing.xl,
  },
  chartHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Theme.spacing.md,
  },
  chart: {
    marginVertical: Theme.spacing.sm,
    borderRadius: Theme.radius.md,
  },
  emptyChart: {
    alignItems: 'center',
    paddingVertical: Theme.spacing.xl,
  },
  emptyText: {
    ...Theme.typography.body.medium,
    color: Theme.colors.text.tertiary,
    marginBottom: Theme.spacing.md,
  },
  weightStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: Theme.spacing.md,
  },
  weightStat: {
    alignItems: 'center',
  },
  weightStatLabel: {
    ...Theme.typography.caption.medium,
    color: Theme.colors.text.secondary,
  },
  weightStatValue: {
    ...Theme.typography.heading.h5,
    color: Theme.colors.text.primary,
    marginTop: Theme.spacing.xxs,
  },
  photosContainer: {
    flex: 1,
  },
  photosGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: Theme.spacing.sm,
  },
  photoCard: {
    width: (screenWidth - Theme.spacing.sm * 4) / 3,
    height: (screenWidth - Theme.spacing.sm * 4) / 3 * 1.33,
    margin: Theme.spacing.sm,
    borderRadius: Theme.radius.md,
    overflow: 'hidden',
  },
  photoImage: {
    width: '100%',
    height: '100%',
  },
  photoOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: Theme.spacing.xs,
  },
  photoDate: {
    ...Theme.typography.caption.small,
    color: Theme.colors.text.primary,
  },
  photoWeight: {
    ...Theme.typography.caption.medium,
    color: Theme.colors.text.primary,
    fontWeight: '600',
  },
  emptyPhotos: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Theme.spacing.xl,
  },
  emptyTitle: {
    ...Theme.typography.heading.h5,
    color: Theme.colors.text.primary,
    marginTop: Theme.spacing.lg,
    marginBottom: Theme.spacing.sm,
  },
  emptyDescription: {
    ...Theme.typography.body.medium,
    color: Theme.colors.text.secondary,
    textAlign: 'center',
    marginBottom: Theme.spacing.xl,
  },
  firstPhotoButton: {
    minWidth: 200,
  },
  fab: {
    position: 'absolute',
    bottom: Theme.spacing.xl,
    right: Theme.spacing.lg,
  },
  compareFab: {
    bottom: Theme.spacing.xl + 70,
  },
  fabGradient: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    ...Theme.shadows.lg,
  },
  comingSoon: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  comingSoonText: {
    ...Theme.typography.heading.h5,
    color: Theme.colors.text.tertiary,
  },
  uploadForm: {
    padding: Theme.spacing.lg,
  },
  previewImage: {
    width: '100%',
    height: 150,
    borderRadius: Theme.radius.md,
    marginBottom: Theme.spacing.lg,
  },
  inputRow: {
    marginBottom: Theme.spacing.md,
  },
  inputLabel: {
    ...Theme.typography.label.medium,
    color: Theme.colors.text.primary,
    marginBottom: Theme.spacing.xs,
  },
  input: {
    backgroundColor: Theme.colors.neutral[50],
    borderRadius: Theme.radius.md,
    padding: Theme.spacing.md,
    ...Theme.typography.body.medium,
    color: Theme.colors.text.primary,
  },
  notesInput: {
    minHeight: 60,
    textAlignVertical: 'top',
    marginBottom: Theme.spacing.lg,
  },
  weightForm: {
    padding: Theme.spacing.lg,
    alignItems: 'center',
  },
  weightInputLabel: {
    ...Theme.typography.label.large,
    color: Theme.colors.text.primary,
    marginBottom: Theme.spacing.md,
  },
  weightInput: {
    fontSize: 32,
    fontWeight: 'bold',
    textAlign: 'center',
    color: Theme.colors.text.primary,
    borderBottomWidth: 2,
    borderBottomColor: Theme.colors.primary[500],
    paddingVertical: Theme.spacing.sm,
    paddingHorizontal: Theme.spacing.xl,
    marginBottom: Theme.spacing.xl,
    minWidth: 150,
  },
  chartControls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  keyboardAvoidingView: {
    flex: 1,
  },
  buttonSpacing: {
    marginTop: Theme.spacing.lg,
  },
  loadingText: {
    ...Theme.typography.body.medium,
    color: Theme.colors.text.secondary,
    marginTop: Theme.spacing.md,
  },
  loadMoreContainer: {
    paddingHorizontal: Theme.spacing.lg,
    paddingVertical: Theme.spacing.md,
    alignItems: 'center',
  },
});

// named export already defaulted above via function declaration