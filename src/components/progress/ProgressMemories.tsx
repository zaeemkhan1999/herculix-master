import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  Animated,
  Image,
  TouchableOpacity,
  Modal,
  ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Theme } from '../../theme';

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

interface ProgressMemoriesProps {
  photos: ProgressPhoto[];
  visible: boolean;
  onClose: () => void;
  initialIndex?: number;
}

export default function ProgressMemories({ 
  photos, 
  visible, 
  onClose, 
  initialIndex = 0 
}: ProgressMemoriesProps) {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [showProgress, setShowProgress] = useState(false);
  const [photoLoading, setPhotoLoading] = useState(false);
  const progressAnimation = useRef(new Animated.Value(0)).current;
  const swipeAnimation = useRef(new Animated.Value(0)).current;
  const scaleAnimation = useRef(new Animated.Value(1)).current;
  const progressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  
  const STORY_DURATION = 5000; // 5 seconds per photo

  useEffect(() => {
    if (visible) {
      setCurrentIndex(initialIndex);
      startProgress();
      preloadPhotos();
    } else {
      stopProgress();
    }
    
    return () => {
      if (progressTimer.current) {
        clearTimeout(progressTimer.current);
      }
    };
  }, [visible, initialIndex]);

  const preloadPhotos = () => {
    // Note: Removed browser Image preloading to avoid Node.js compatibility issues
    // React Native Image components handle caching automatically
    console.log(`📸 Photos ready for display: ${photos.length}`);
  };

  useEffect(() => {
    if (visible && photos.length > 0) {
      startProgress();
    }
  }, [currentIndex, visible]);

  const startProgress = () => {
    if (progressTimer.current) {
      clearTimeout(progressTimer.current);
    }
    
    progressAnimation.setValue(0);
    
    const animation = Animated.timing(progressAnimation, {
      toValue: 1,
      duration: STORY_DURATION,
      useNativeDriver: false,
    });

    animation.start(({ finished }) => {
      if (finished) {
        nextPhoto();
      }
    });

    progressTimer.current = setTimeout(() => {
      nextPhoto();
    }, STORY_DURATION);
  };

  const stopProgress = () => {
    if (progressTimer.current) {
      clearTimeout(progressTimer.current);
      progressTimer.current = null;
    }
    progressAnimation.stopAnimation();
  };

  const pauseProgress = () => {
    stopProgress();
  };

  const resumeProgress = () => {
    const currentProgress = progressAnimation._value;
    const remainingDuration = STORY_DURATION * (1 - currentProgress);
    
    const animation = Animated.timing(progressAnimation, {
      toValue: 1,
      duration: remainingDuration,
      useNativeDriver: false,
    });

    animation.start(({ finished }) => {
      if (finished) {
        nextPhoto();
      }
    });

    progressTimer.current = setTimeout(() => {
      nextPhoto();
    }, remainingDuration);
  };

  const nextPhoto = () => {
    if (currentIndex < photos.length - 1) {
      setCurrentIndex(currentIndex + 1);
    } else {
      onClose();
    }
  };

  const previousPhoto = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
    }
  };

  const handleTap = (event: any) => {
    const { locationX } = event.nativeEvent;
    const tapZone = screenWidth * 0.3;
    
    if (locationX < tapZone) {
      // Left side tap - previous photo
      previousPhoto();
    } else if (locationX > screenWidth - tapZone) {
      // Right side tap - next photo
      nextPhoto();
    } else {
      // Center tap - toggle progress display
      setShowProgress(!showProgress);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - date.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
    if (diffDays < 365) return `${Math.floor(diffDays / 30)} months ago`;
    return `${Math.floor(diffDays / 365)} years ago`;
  };

  const calculateWeightChange = () => {
    if (photos.length < 2 || !photos[0].weight_kg || !photos[currentIndex].weight_kg) {
      return null;
    }
    
    const firstWeight = photos[0].weight_kg;
    const currentWeight = photos[currentIndex].weight_kg;
    const change = currentWeight - firstWeight;
    
    return {
      change: Math.abs(change),
      direction: change >= 0 ? 'gained' : 'lost'
    };
  };

  if (!visible || photos.length === 0) {
    return null;
  }

  const currentPhoto = photos[currentIndex];
  const weightChange = calculateWeightChange();

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.container}>
        <LinearGradient
          colors={['rgba(0,0,0,0.8)', 'rgba(0,0,0,0.9)', 'rgba(0,0,0,0.8)']}
          style={styles.gradient}
        >
          {/* Progress Bars */}
          <View style={styles.progressContainer}>
            {photos.map((_, index) => (
              <View key={index} style={styles.progressBarBackground}>
                <Animated.View
                  style={[
                    styles.progressBarFill,
                    {
                      width: index === currentIndex 
                        ? progressAnimation.interpolate({
                            inputRange: [0, 1],
                            outputRange: ['0%', '100%'],
                          })
                        : index < currentIndex ? '100%' : '0%'
                    }
                  ]}
                />
              </View>
            ))}
          </View>

          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <View style={styles.dateContainer}>
                <Text style={styles.dateText}>{formatDate(currentPhoto.photo_date)}</Text>
                <Text style={styles.fullDateText}>
                  {new Date(currentPhoto.photo_date).toLocaleDateString('en-US', {
                    weekday: 'long',
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric'
                  })}
                </Text>
              </View>
            </View>
            
            <TouchableOpacity style={styles.closeButton} onPress={onClose}>
              <Ionicons name="close" size={24} color="white" />
            </TouchableOpacity>
          </View>

          {/* Photo Content */}
          <TouchableOpacity 
            style={styles.photoContainer}
            onPress={handleTap}
            activeOpacity={1}
          >
            <Image
              source={{ uri: currentPhoto.photo_url }}
              style={styles.photo}
              resizeMode="cover"
              onError={(error) => {
                console.error('Error loading photo:', error);
                setPhotoLoading(false);
              }}
              onLoadStart={() => {
                console.log('🔄 Loading photo:', currentPhoto.photo_url);
                setPhotoLoading(true);
              }}
              onLoad={() => {
                console.log('✅ Photo loaded successfully');
                setPhotoLoading(false);
              }}
            />
            {photoLoading && (
              <View style={styles.loadingOverlay}>
                <ActivityIndicator size="large" color="white" />
                <Text style={styles.loadingText}>Loading photo...</Text>
              </View>
            )}
            
            {/* Photo Information Overlay */}
            {showProgress && (
              <Animated.View style={[styles.infoOverlay, { opacity: 1 }]}>
                <View style={styles.statsContainer}>
                  {currentPhoto.weight_kg && (
                    <View style={styles.statCard}>
                      <Ionicons name="fitness" size={20} color={Theme.colors.primary[500]} />
                      <Text style={styles.statLabel}>Weight</Text>
                      <Text style={styles.statValue}>{currentPhoto.weight_kg}kg</Text>
                    </View>
                  )}
                  
                  {currentPhoto.body_fat_percentage && (
                    <View style={styles.statCard}>
                      <Ionicons name="analytics" size={20} color={Theme.colors.accent.warning} />
                      <Text style={styles.statLabel}>Body Fat</Text>
                      <Text style={styles.statValue}>{currentPhoto.body_fat_percentage}%</Text>
                    </View>
                  )}
                  
                  {weightChange && (
                    <View style={styles.statCard}>
                      <Ionicons 
                        name={weightChange.direction === 'gained' ? 'trending-up' : 'trending-down'} 
                        size={20} 
                        color={weightChange.direction === 'gained' ? Theme.colors.accent.success : Theme.colors.accent.error} 
                      />
                      <Text style={styles.statLabel}>Progress</Text>
                      <Text style={[
                        styles.statValue,
                        { color: weightChange.direction === 'gained' ? Theme.colors.accent.success : Theme.colors.accent.error }
                      ]}>
                        {weightChange.direction === 'gained' ? '+' : '-'}{weightChange.change.toFixed(1)}kg
                      </Text>
                    </View>
                  )}
                </View>
                
                {currentPhoto.notes && (
                  <View style={styles.notesContainer}>
                    <Text style={styles.notesText}>{currentPhoto.notes}</Text>
                  </View>
                )}
              </Animated.View>
            )}
          </TouchableOpacity>

          {/* Bottom Controls */}
          <View style={styles.bottomContainer}>
            <View style={styles.navigationHints}>
              <View style={styles.hintItem}>
                <Ionicons name="chevron-back" size={16} color={Theme.colors.text.secondary} />
                <Text style={styles.hintText}>Previous</Text>
              </View>
              
              <View style={styles.hintItem}>
                <Ionicons name="information-circle" size={16} color={Theme.colors.text.secondary} />
                <Text style={styles.hintText}>Tap for info</Text>
              </View>
              
              <View style={styles.hintItem}>
                <Text style={styles.hintText}>Next</Text>
                <Ionicons name="chevron-forward" size={16} color={Theme.colors.text.secondary} />
              </View>
            </View>
            
            <View style={styles.photoCounter}>
              <Text style={styles.counterText}>
                {currentIndex + 1} of {photos.length}
              </Text>
            </View>
          </View>
        </LinearGradient>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'black',
  },
  gradient: {
    flex: 1,
  },
  progressContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 10,
    gap: 4,
  },
  progressBarBackground: {
    flex: 1,
    height: 3,
    backgroundColor: 'rgba(255,255,255,0.3)',
    borderRadius: 2,
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: 'white',
    borderRadius: 2,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  headerLeft: {
    flex: 1,
  },
  dateContainer: {
    flex: 1,
  },
  dateText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: 'white',
  },
  fullDateText: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.7)',
    marginTop: 2,
  },
  closeButton: {
    padding: 8,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 20,
  },
  photoContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  photo: {
    width: screenWidth,
    height: screenHeight * 0.8,
    borderRadius: 0,
  },
  infoOverlay: {
    position: 'absolute',
    bottom: 20,
    left: 20,
    right: 20,
    backgroundColor: 'rgba(0,0,0,0.8)',
    borderRadius: 16,
    padding: 20,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 16,
  },
  statCard: {
    alignItems: 'center',
    flex: 1,
  },
  statLabel: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.7)',
    marginTop: 4,
    marginBottom: 2,
  },
  statValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: 'white',
  },
  notesContainer: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.2)',
    paddingTop: 16,
  },
  notesText: {
    fontSize: 14,
    color: 'white',
    lineHeight: 20,
    textAlign: 'center',
  },
  bottomContainer: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  navigationHints: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  hintItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  hintText: {
    fontSize: 12,
    color: Theme.colors.text.secondary,
  },
  photoCounter: {
    alignItems: 'center',
  },
  counterText: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
    fontWeight: '500',
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: 'white',
    fontSize: 16,
    marginTop: 12,
  },
});