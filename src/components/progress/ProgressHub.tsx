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
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../config/supabase';
import * as ImagePicker from 'expo-image-picker';
import { LineChart } from 'react-native-chart-kit';
import { Calendar } from 'react-native-calendars';
import { Theme } from '../../theme';
import ProgressMemories from './ProgressMemories';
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
}

interface StreakData {
  currentStreak: number;
  longestStreak: number;
  totalActiveDays: number;
}

export default function ProgressHub() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [progressPhotos, setProgressPhotos] = useState<ProgressPhoto[]>([]);
  const [weightLogs, setWeightLogs] = useState<WeightLog[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  const [streakData, setStreakData] = useState<StreakData>({ currentStreak: 0, longestStreak: 0, totalActiveDays: 0 });
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [currentPhotoIndex, setCurrentPhotoIndex] = useState(0);
  const [showPhotoModal, setShowPhotoModal] = useState(false);
  const [showMemoriesModal, setShowMemoriesModal] = useState(false);
  const [showAddPhotoModal, setShowAddPhotoModal] = useState(false);
  const [showWeightModal, setShowWeightModal] = useState(false);
  const [showPhotoComparison, setShowPhotoComparison] = useState(false);
  const [weightInput, setWeightInput] = useState('');
  const [bodyFatInput, setBodyFatInput] = useState('');
  const [notesInput, setNotesInput] = useState('');
  const [graphSliderValue, setGraphSliderValue] = useState(0);
  const [selectedWeightPoint, setSelectedWeightPoint] = useState<WeightLog | null>(null);
  const [activeTab, setActiveTab] = useState<'calendar' | 'photos' | 'weight' | 'stats'>('calendar');

  const sliderAnimation = useRef(new Animated.Value(0)).current;
  const photoSwipeAnimation = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (user) {
      loadProgressData();
    }
  }, [user]);

  const loadProgressData = async () => {
    if (!user) return;
    
    setLoading(true);
    try {
      await Promise.all([
        loadProgressPhotos(),
        loadWeightLogs(),
        loadActivityLogs()
      ]);
    } catch (error) {
      console.error('Error loading progress data:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadProgressPhotos = async () => {
    console.log('🔄 Loading progress photos for user:', user?.id);
    
    const { data, error } = await supabase
      .from('user_progress_photos')
      .select('*')
      .eq('user_id', user?.id)
      .order('photo_date', { ascending: false })
      .limit(20); // Load only recent photos initially for faster loading

    if (error) {
      console.error('❌ Error loading progress photos:', error);
      return;
    }

    console.log('📸 Raw photo data from database:', data);

    if (data && data.length > 0) {
      // Use public URLs for faster loading
      const photosWithUrls = data.map((photo) => {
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

      console.log('📸 Photos with optimized URLs:', optimizedPhotos);
      setProgressPhotos(optimizedPhotos);
    } else {
      console.log('📭 No photos found');
      setProgressPhotos([]);
    }
  };

  const loadWeightLogs = async () => {
    const { data, error } = await supabase
      .from('user_weight_log')
      .select('*')
      .eq('user_id', user?.id)
      .order('log_date', { ascending: true });

    if (error) {
      console.error('Error loading weight logs:', error);
      return;
    }

    setWeightLogs(data || []);
    if (data && data.length > 0) {
      setGraphSliderValue(data.length - 1);
      setSelectedWeightPoint(data[data.length - 1]);
    }
  };

  const loadActivityLogs = async () => {
    // Get last 365 days of activity
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(endDate.getDate() - 365);

    const { data, error } = await supabase
      .from('daily_activity_log')
      .select('*')
      .eq('user_id', user?.id)
      .gte('activity_date', startDate.toISOString().split('T')[0])
      .lte('activity_date', endDate.toISOString().split('T')[0])
      .order('activity_date', { ascending: true });

    if (error) {
      console.error('Error loading activity logs:', error);
      return;
    }

    setActivityLogs(data || []);
    calculateStreakData(data || []);
  };

  const calculateStreakData = (logs: ActivityLog[]) => {
    if (logs.length === 0) {
      setStreakData({ currentStreak: 0, longestStreak: 0, totalActiveDays: 0 });
      return;
    }

    const sortedLogs = logs.sort((a, b) => new Date(b.activity_date).getTime() - new Date(a.activity_date).getTime());
    const activeDays = sortedLogs.filter(log => log.has_workout || log.has_nutrition_log);
    
    let currentStreak = 0;
    let longestStreak = 0;
    let tempStreak = 0;
    
    const today = new Date().toISOString().split('T')[0];
    let checkDate = new Date();
    
    // Calculate current streak
    for (let i = 0; i < 30; i++) { // Check last 30 days
      const dateStr = checkDate.toISOString().split('T')[0];
      const dayLog = activeDays.find(log => log.activity_date === dateStr);
      
      if (dayLog) {
        if (dateStr === today || i > 0) {
          currentStreak++;
        }
      } else if (dateStr !== today) {
        break;
      }
      
      checkDate.setDate(checkDate.getDate() - 1);
    }
    
    // Calculate longest streak
    activeDays.forEach((log, index) => {
      const currentDate = new Date(log.activity_date);
      if (index === 0) {
        tempStreak = 1;
      } else {
        const prevDate = new Date(activeDays[index - 1].activity_date);
        const dayDiff = Math.abs((currentDate.getTime() - prevDate.getTime()) / (1000 * 60 * 60 * 24));
        
        if (dayDiff === 1) {
          tempStreak++;
        } else {
          longestStreak = Math.max(longestStreak, tempStreak);
          tempStreak = 1;
        }
      }
    });
    longestStreak = Math.max(longestStreak, tempStreak);

    setStreakData({
      currentStreak,
      longestStreak,
      totalActiveDays: activeDays.length
    });
  };

  const getCalendarMarkedDates = () => {
    const marked: any = {};
    
    activityLogs.forEach(log => {
      let color = Theme.colors.text.secondary;
      
      if (log.has_workout && log.has_nutrition_log) {
        color = Theme.colors.accent.warning; // Yellow for both
      } else if (log.has_workout) {
        color = Theme.colors.accent.error; // Red for workout
      } else if (log.has_nutrition_log) {
        color = Theme.colors.primary[500]; // Blue for nutrition
      }
      
      if (log.has_workout || log.has_nutrition_log) {
        marked[log.activity_date] = {
          selected: true,
          selectedColor: color,
          customStyles: {
            container: {
              backgroundColor: color,
              borderRadius: 15,
            },
            text: {
              color: 'white',
              fontWeight: 'bold'
            }
          }
        };
      }
    });

    return marked;
  };

  const handleAddPhoto = async () => {
    const preferredMediaTypes = (ImagePicker as any).MediaType?.Images
      ? [(ImagePicker as any).MediaType.Images]
      : (ImagePicker as any).MediaType?.image
        ? [(ImagePicker as any).MediaType.image]
        : (ImagePicker as any).MediaTypeOptions?.Images || ImagePicker.MediaTypeOptions.Images;

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: preferredMediaTypes as any,
      allowsEditing: true,
      aspect: [3, 4],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      await uploadProgressPhoto(result.assets[0]);
    }
  };

  const uploadProgressPhoto = async (asset: ImagePicker.ImagePickerAsset) => {
    if (!user) return;

    setLoading(true);
    try {
      const fileName = `${user.id}/${Date.now()}.jpg`;
      
      // Convert image to blob for upload
      const response = await fetch(asset.uri);
      const blob = await response.blob();

      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('progress-photos')
        .upload(fileName, blob, {
          contentType: 'image/jpeg',
          upsert: true
        });

      if (uploadError) throw uploadError;

      // Save photo record to database
      const { error: dbError } = await supabase
        .from('user_progress_photos')
        .insert({
          user_id: user.id,
          photo_url: fileName, // Store the file path
          weight_kg: parseFloat(weightInput) || null,
          body_fat_percentage: parseFloat(bodyFatInput) || null,
          notes: notesInput || null,
          photo_date: selectedDate
        });

      if (dbError) throw dbError;

      setShowAddPhotoModal(false);
      setWeightInput('');
      setBodyFatInput('');
      setNotesInput('');
      
      // Reload photos to get the new one with signed URL
      await loadProgressPhotos();
      
      Alert.alert('Success', 'Progress photo added successfully!');
    } catch (error) {
      console.error('Error uploading photo:', error);
      Alert.alert('Error', 'Failed to upload photo. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const addWeightLog = async () => {
    if (!user || !weightInput) return;

    try {
      await supabase
        .from('user_weight_log')
        .upsert({
          user_id: user.id,
          weight_kg: parseFloat(weightInput),
          log_date: selectedDate,
          notes: notesInput || null
        });

      setShowWeightModal(false);
      setWeightInput('');
      setNotesInput('');
      loadWeightLogs();
      
      Alert.alert('Success', 'Weight logged successfully!');
    } catch (error) {
      console.error('Error logging weight:', error);
      Alert.alert('Error', 'Failed to log weight. Please try again.');
    }
  };

  const renderStreakCalendar = () => (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Ionicons name="calendar" size={24} color={Theme.colors.primary[500]} />
        <Text style={styles.sectionTitle}>Activity Streak</Text>
      </View>
      
      <View style={styles.streakStats}>
        <View style={styles.streakCard}>
          <Text style={styles.streakNumber}>{streakData.currentStreak}</Text>
          <Text style={styles.streakLabel}>Current Streak</Text>
        </View>
        <View style={styles.streakCard}>
          <Text style={styles.streakNumber}>{streakData.longestStreak}</Text>
          <Text style={styles.streakLabel}>Best Streak</Text>
        </View>
        <View style={styles.streakCard}>
          <Text style={styles.streakNumber}>{streakData.totalActiveDays}</Text>
          <Text style={styles.streakLabel}>Total Days</Text>
        </View>
      </View>

      <View style={styles.legendContainer}>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: Theme.colors.accent.error }]} />
          <Text style={styles.legendText}>Workout</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: Theme.colors.primary[500] }]} />
          <Text style={styles.legendText}>Nutrition</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: Theme.colors.accent.warning }]} />
          <Text style={styles.legendText}>Both</Text>
        </View>
      </View>

      <Calendar
        style={styles.calendar}
        theme={{
          backgroundColor: 'transparent',
          calendarBackground: 'transparent',
          textSectionTitleColor: Theme.colors.text.primary,
          dayTextColor: Theme.colors.text.primary,
          todayTextColor: Theme.colors.primary[500],
          selectedDayTextColor: 'white',
          monthTextColor: Theme.colors.text.primary,
          arrowColor: Theme.colors.primary[500],
        }}
        markedDates={getCalendarMarkedDates()}
        onDayPress={(day) => setSelectedDate(day.dateString)}
        markingType="custom"
      />
    </View>
  );

  const renderWeightGraph = () => {
    if (!Array.isArray(weightLogs) || weightLogs.length < 2) {
      return (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="trending-up" size={24} color={Theme.colors.primary[500]} />
            <Text style={styles.sectionTitle}>Weight Progress</Text>
          </View>
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateText}>Add more weight entries to see your progress graph</Text>
          </View>
        </View>
      );
    }

    const chartData = {
      labels: Array.isArray(weightLogs) ? weightLogs.map(log => {
        const date = new Date(log.log_date);
        return `${date.getMonth() + 1}/${date.getDate()}`;
      }) : [],
      datasets: [{
        data: Array.isArray(weightLogs) ? weightLogs.map(log => log.weight_kg) : [],
        color: (opacity = 1) => `rgba(26, 188, 156, ${opacity})`,
        strokeWidth: 3
      }]
    };

    return (
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Ionicons name="trending-up" size={24} color={Theme.colors.primary[500]} />
          <Text style={styles.sectionTitle}>Weight Progress</Text>
          <TouchableOpacity
            style={styles.addButton}
            onPress={() => setShowWeightModal(true)}
          >
            <Ionicons name="add" size={20} color="white" />
          </TouchableOpacity>
        </View>

        {selectedWeightPoint && (
          <View style={styles.weightInfoCard}>
            <Text style={styles.weightInfoDate}>
              {new Date(selectedWeightPoint.log_date).toLocaleDateString()}
            </Text>
            <Text style={styles.weightInfoValue}>
              {selectedWeightPoint.weight_kg} kg
            </Text>
            {selectedWeightPoint.notes && (
              <Text style={styles.weightInfoNotes}>{selectedWeightPoint.notes}</Text>
            )}
          </View>
        )}

        <LineChart
          data={chartData}
          width={screenWidth - 40}
          height={220}
          chartConfig={{
            backgroundColor: Theme.colors.background.secondary,
            backgroundGradientFrom: Theme.colors.background.secondary,
            backgroundGradientTo: Theme.colors.background.tertiary,
            decimalPlaces: 1,
            color: (opacity = 1) => `rgba(26, 188, 156, ${opacity})`,
            labelColor: (opacity = 1) => `rgba(255, 255, 255, ${opacity})`,
            style: {
              borderRadius: 16
            },
            propsForDots: {
              r: "6",
              strokeWidth: "2",
              stroke: Theme.colors.primary[500]
            }
          }}
          bezier
          style={styles.chart}
          onDataPointClick={(data) => {
            setGraphSliderValue(data.index);
            setSelectedWeightPoint(weightLogs[data.index]);
          }}
        />
      </View>
    );
  };

  const renderProgressPhotos = () => (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Ionicons name="camera" size={24} color={Theme.colors.primary[500]} />
        <Text style={styles.sectionTitle}>Progress Photos</Text>
        <View style={styles.headerButtons}>
          {Array.isArray(progressPhotos) && progressPhotos.length > 1 && (
            <TouchableOpacity
              style={[styles.addButton, { marginRight: 8 }]}
              onPress={() => setShowPhotoComparison(true)}
            >
              <Ionicons name="git-compare" size={20} color="white" />
            </TouchableOpacity>
          )}
          {Array.isArray(progressPhotos) && progressPhotos.length > 0 && (
            <TouchableOpacity
              style={[styles.addButton, { marginRight: 8 }]}
              onPress={() => setShowMemoriesModal(true)}
            >
              <Ionicons name="play" size={20} color="white" />
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={styles.addButton}
            onPress={() => setShowAddPhotoModal(true)}
          >
            <Ionicons name="add" size={20} color="white" />
          </TouchableOpacity>
        </View>
      </View>

      {loading ? (
        <View style={styles.emptyState}>
          <ActivityIndicator size="large" color={Theme.colors.primary[500]} />
          <Text style={styles.emptyStateText}>Loading photos...</Text>
        </View>
      ) : (!Array.isArray(progressPhotos) || progressPhotos.length === 0) ? (
        <View style={styles.emptyState}>
          <Ionicons name="camera-outline" size={48} color={Theme.colors.text.secondary} />
          <Text style={styles.emptyStateText}>No progress photos yet</Text>
          <Text style={styles.emptyStateSubtext}>Take your first photo to track your transformation</Text>
        </View>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.photosContainer}>
          {progressPhotos.map((photo, index) => (
            <TouchableOpacity
              key={photo.id}
              style={styles.photoCard}
              onPress={() => {
                console.log('📱 Opening photo modal for:', photo);
                setCurrentPhotoIndex(index);
                setShowPhotoModal(true);
              }}
            >
                             <Image
                 source={{ 
                   uri: photo.photo_url,
                   cache: 'force-cache'
                 }}
                 style={styles.progressPhoto}
                 resizeMode="cover"
                 fadeDuration={0}
                 onError={(error) => {
                   console.error('❌ Error loading progress photo:', error);
                 }}
                 onLoadStart={() => {
                   console.log('🔄 Loading photo:', photo.photo_url);
                 }}
                 onLoad={() => {
                   console.log('✅ Photo loaded successfully');
                 }}
               />
              <View style={styles.photoOverlay}>
                <Text style={styles.photoDate}>
                  {new Date(photo.photo_date).toLocaleDateString()}
                </Text>
                {photo.weight_kg && (
                  <Text style={styles.photoWeight}>{photo.weight_kg}kg</Text>
                )}
              </View>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}
    </View>
  );

  const renderTabBar = () => (
    <View style={styles.tabBar}>
      {[
        { id: 'calendar', icon: 'calendar', label: 'Calendar' },
        { id: 'weight', icon: 'trending-up', label: 'Weight' },
        { id: 'photos', icon: 'camera', label: 'Photos' },
        { id: 'stats', icon: 'stats-chart', label: 'Stats' }
      ].map((tab) => (
        <TouchableOpacity
          key={tab.id}
          style={[styles.tabItem, activeTab === tab.id && styles.activeTab]}
          onPress={() => setActiveTab(tab.id as any)}
        >
          <Ionicons
            name={tab.icon as any}
            size={24}
            color={activeTab === tab.id ? Theme.colors.primary[500] : Theme.colors.text.secondary}
          />
          <Text style={[
            styles.tabLabel,
            activeTab === tab.id && styles.activeTabLabel
          ]}>
            {tab.label}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );

  const renderContent = () => {
    switch (activeTab) {
      case 'calendar':
        return renderStreakCalendar();
      case 'weight':
        return renderWeightGraph();
      case 'photos':
        return renderProgressPhotos();
      case 'stats':
        return (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Coming Soon</Text>
            <Text style={styles.emptyStateText}>More analytics and insights coming soon!</Text>
          </View>
        );
      default:
        return renderStreakCalendar();
    }
  };

  return (
    <LinearGradient
      colors={[Theme.colors.neutral[900], Theme.colors.background.secondary]}
      style={styles.container}
    >
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.title}>Progress Hub</Text>
          <Text style={styles.subtitle}>Track your transformation journey</Text>
        </View>

        {renderTabBar()}
        {renderContent()}
      </ScrollView>

      {/* Add Photo Modal */}
      <Modal visible={showAddPhotoModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            keyboardVerticalOffset={Platform.OS === 'ios' ? 80 : 0}
            style={{ width: '100%', alignItems: 'center' }}
          >
            <View style={[styles.modalContent, { maxHeight: screenHeight * 0.9 }]}> 
            <Text style={styles.modalTitle}>Add Progress Photo</Text>
            
            <TextInput
              style={styles.input}
              placeholder="Weight (kg)"
              placeholderTextColor={Theme.colors.text.secondary}
              value={weightInput}
              onChangeText={setWeightInput}
              keyboardType="numeric"
            />
            
            <TextInput
              style={styles.input}
              placeholder="Body Fat % (optional)"
              placeholderTextColor={Theme.colors.text.secondary}
              value={bodyFatInput}
              onChangeText={setBodyFatInput}
              keyboardType="numeric"
            />
            
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Notes (optional)"
              placeholderTextColor={Theme.colors.text.secondary}
              value={notesInput}
              onChangeText={setNotesInput}
              multiline
              numberOfLines={3}
            />

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => setShowAddPhotoModal(false)}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[styles.modalButton, styles.confirmButton]}
                onPress={handleAddPhoto}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color="white" />
                ) : (
                  <Text style={styles.confirmButtonText}>Choose Photo</Text>
                )}
              </TouchableOpacity>
            </View>
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>

      {/* Add Weight Modal */}
      <Modal visible={showWeightModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            keyboardVerticalOffset={Platform.OS === 'ios' ? 80 : 0}
            style={{ width: '100%', alignItems: 'center' }}
          >
            <View style={[styles.modalContent, { maxHeight: screenHeight * 0.9 }]}> 
            <Text style={styles.modalTitle}>Log Weight</Text>
            
            <TextInput
              style={styles.input}
              placeholder="Weight (kg)"
              placeholderTextColor={Theme.colors.text.secondary}
              value={weightInput}
              onChangeText={setWeightInput}
              keyboardType="numeric"
            />
            
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Notes (optional)"
              placeholderTextColor={Theme.colors.text.secondary}
              value={notesInput}
              onChangeText={setNotesInput}
              multiline
              numberOfLines={3}
            />

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => setShowWeightModal(false)}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[styles.modalButton, styles.confirmButton]}
                onPress={addWeightLog}
                disabled={!weightInput}
              >
                <Text style={styles.confirmButtonText}>Save</Text>
              </TouchableOpacity>
            </View>
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>

      {/* Photo Viewer Modal */}
      <Modal visible={showPhotoModal} transparent animationType="fade">
        <View style={styles.photoModalOverlay}>
          <TouchableOpacity
            style={styles.closeButton}
            onPress={() => setShowPhotoModal(false)}
          >
            <Ionicons name="close" size={30} color="white" />
          </TouchableOpacity>
          
          {progressPhotos[currentPhotoIndex] && (
            <View style={styles.photoModalContent}>
              <Image
                source={{ uri: progressPhotos[currentPhotoIndex].photo_url }}
                style={styles.fullScreenPhoto}
                resizeMode="cover"
                onLoadStart={() => {
                  console.log('🔄 Loading photo:', progressPhotos[currentPhotoIndex].photo_url);
                }}
                onLoad={() => {
                  console.log('✅ Photo loaded successfully');
                }}
              />
              
              <View style={styles.photoInfo}>
                <Text style={styles.photoModalDate}>
                  {new Date(progressPhotos[currentPhotoIndex].photo_date).toLocaleDateString()}
                </Text>
                {progressPhotos[currentPhotoIndex].weight_kg && (
                  <Text style={styles.photoModalWeight}>
                    Weight: {progressPhotos[currentPhotoIndex].weight_kg}kg
                  </Text>
                )}
                {progressPhotos[currentPhotoIndex].body_fat_percentage && (
                  <Text style={styles.photoModalBodyFat}>
                    Body Fat: {progressPhotos[currentPhotoIndex].body_fat_percentage}%
                  </Text>
                )}
                {progressPhotos[currentPhotoIndex].notes && (
                  <Text style={styles.photoModalNotes}>
                    {progressPhotos[currentPhotoIndex].notes}
                  </Text>
                )}
              </View>
            </View>
          )}
        </View>
      </Modal>

      {/* Progress Memories Modal */}
      <ProgressMemories
        photos={progressPhotos}
        visible={showMemoriesModal}
        onClose={() => setShowMemoriesModal(false)}
        initialIndex={currentPhotoIndex}
      />

      {/* Photo Comparison Modal */}
      <PhotoComparison
        photos={progressPhotos}
        visible={showPhotoComparison}
        onClose={() => setShowPhotoComparison(false)}
      />
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  header: {
    padding: 20,
    paddingTop: 60,
    alignItems: 'center',
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: Theme.colors.text.primary,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: Theme.colors.text.secondary,
    textAlign: 'center',
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: Theme.colors.background.secondary,
    marginHorizontal: 20,
    borderRadius: 16,
    padding: 4,
    marginBottom: 20,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
    borderRadius: 12,
  },
  activeTab: {
    backgroundColor: Theme.colors.primary[500],
  },
  tabLabel: {
    fontSize: 12,
    color: Theme.colors.text.secondary,
    marginTop: 4,
    fontWeight: '500',
  },
  activeTabLabel: {
    color: 'white',
  },
  section: {
    backgroundColor: Theme.colors.background.secondary,
    marginHorizontal: 20,
    marginBottom: 20,
    borderRadius: 20,
    padding: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: Theme.colors.text.primary,
    marginLeft: 12,
    flex: 1,
  },
  headerButtons: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  addButton: {
    backgroundColor: Theme.colors.primary[500],
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  streakStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  streakCard: {
    backgroundColor: Theme.colors.background.tertiary,
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    flex: 1,
    marginHorizontal: 4,
  },
  streakNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: Theme.colors.primary[500],
  },
  streakLabel: {
    fontSize: 12,
    color: Theme.colors.text.secondary,
    marginTop: 4,
    textAlign: 'center',
  },
  legendContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 16,
    paddingHorizontal: 16,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  legendDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 8,
  },
  legendText: {
    fontSize: 12,
    color: Theme.colors.text.secondary,
  },
  calendar: {
    borderRadius: 16,
    backgroundColor: 'transparent',
  },
  chart: {
    borderRadius: 16,
    marginVertical: 8,
  },
  weightInfoCard: {
    backgroundColor: Theme.colors.background.tertiary,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    alignItems: 'center',
  },
  weightInfoDate: {
    fontSize: 14,
    color: Theme.colors.text.secondary,
  },
  weightInfoValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: Theme.colors.primary[500],
    marginVertical: 4,
  },
  weightInfoNotes: {
    fontSize: 12,
    color: Theme.colors.text.secondary,
    textAlign: 'center',
  },
  photosContainer: {
    flexDirection: 'row',
  },
  photoCard: {
    marginRight: 16,
    borderRadius: 16,
    overflow: 'hidden',
    width: 120,
    height: 160,
  },
  progressPhoto: {
    width: '100%',
    height: '100%',
  },
  photoOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0,0,0,0.7)',
    padding: 8,
  },
  photoDate: {
    fontSize: 10,
    color: 'white',
    fontWeight: '500',
  },
  photoWeight: {
    fontSize: 12,
    color: Theme.colors.primary[500],
    fontWeight: 'bold',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyStateText: {
    fontSize: 16,
    color: Theme.colors.text.secondary,
    textAlign: 'center',
    marginTop: 16,
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: Theme.colors.text.secondary,
    textAlign: 'center',
    marginTop: 8,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.8)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: Theme.colors.background.secondary,
    borderRadius: 20,
    padding: 24,
    width: screenWidth - 48,
    maxHeight: screenHeight * 0.8,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: Theme.colors.text.primary,
    textAlign: 'center',
    marginBottom: 24,
  },
  input: {
    backgroundColor: Theme.colors.background.tertiary,
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: Theme.colors.text.primary,
    marginBottom: 16,
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 16,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 12,
    marginHorizontal: 8,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: Theme.colors.background.tertiary,
  },
  confirmButton: {
    backgroundColor: Theme.colors.primary[500],
  },
  cancelButtonText: {
    color: Theme.colors.text.secondary,
    fontSize: 16,
    fontWeight: '600',
  },
  confirmButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  photoModalOverlay: {
    flex: 1,
    backgroundColor: 'black',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButton: {
    position: 'absolute',
    top: 60,
    right: 20,
    zIndex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 20,
    padding: 8,
  },
  photoModalContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  fullScreenPhoto: {
    width: screenWidth,
    height: screenHeight * 0.8,
    borderRadius: 0,
  },
  photoInfo: {
    marginTop: 20,
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.7)',
    borderRadius: 16,
    padding: 16,
  },
  photoModalDate: {
    fontSize: 16,
    color: 'white',
    fontWeight: '500',
    marginBottom: 8,
  },
  photoModalWeight: {
    fontSize: 18,
    color: Theme.colors.primary[500],
    fontWeight: 'bold',
    marginBottom: 4,
  },
  photoModalBodyFat: {
    fontSize: 16,
    color: Theme.colors.accent.warning,
    marginBottom: 8,
  },
  photoModalNotes: {
    fontSize: 14,
    color: Theme.colors.text.secondary,
    textAlign: 'center',
    lineHeight: 20,
  },
});