import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  Image,
  TouchableOpacity,
  Dimensions,
  SafeAreaView,
  Animated,
  PanResponder,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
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
  onComparePress?: () => void;
}

function ProgressMemoriesV2({
  photos,
  visible,
  onClose,
  initialIndex = 0,
  onComparePress,
}: ProgressMemoriesProps) {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const translateX = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(1)).current;

  const currentPhoto = photos[currentIndex];

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, gestureState) => {
        return Math.abs(gestureState.dx) > 5;
      },
      onPanResponderMove: (_, gestureState) => {
        translateX.setValue(gestureState.dx);
        const newOpacity = 1 - Math.abs(gestureState.dx) / (screenWidth / 2);
        opacity.setValue(newOpacity);
      },
      onPanResponderRelease: (_, gestureState) => {
        if (Math.abs(gestureState.dx) > screenWidth / 3) {
          if (gestureState.dx > 0 && currentIndex > 0) {
            // Swipe right - previous photo
            animateTransition('right');
          } else if (gestureState.dx < 0 && currentIndex < photos.length - 1) {
            // Swipe left - next photo
            animateTransition('left');
          } else {
            // Bounce back
            resetPosition();
          }
        } else {
          resetPosition();
        }
      },
    })
  ).current;

  const animateTransition = (direction: 'left' | 'right') => {
    const toValue = direction === 'left' ? -screenWidth : screenWidth;
    
    Animated.parallel([
      Animated.timing(translateX, {
        toValue,
        duration: 250,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 0,
        duration: 250,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setCurrentIndex(direction === 'left' ? currentIndex + 1 : currentIndex - 1);
      translateX.setValue(0);
      opacity.setValue(1);
    });
  };

  const resetPosition = () => {
    Animated.parallel([
      Animated.spring(translateX, {
        toValue: 0,
        useNativeDriver: true,
      }),
      Animated.spring(opacity, {
        toValue: 1,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const goToPrevious = () => {
    if (currentIndex > 0) {
      animateTransition('right');
    }
  };

  const goToNext = () => {
    if (currentIndex < photos.length - 1) {
      animateTransition('left');
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const today = new Date();
    const diffTime = Math.abs(today.getTime() - date.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
    if (diffDays < 365) return `${Math.floor(diffDays / 30)} months ago`;
    return `${Math.floor(diffDays / 365)} years ago`;
  };

  return (
    <Modal
      visible={visible}
      animationType="fade"
      presentationStyle="fullScreen"
      onRequestClose={onClose}
    >
      <SafeAreaView style={styles.container}>
        {/* Header */}
        <LinearGradient
          colors={['rgba(0,0,0,0.8)', 'transparent']}
          style={styles.header}
        >
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={28} color="white" />
          </TouchableOpacity>
          
          <View style={styles.progressIndicator}>
            {photos.map((_, index) => (
              <View
                key={index}
                style={[
                  styles.progressDot,
                  index === currentIndex && styles.progressDotActive,
                ]}
              />
            ))}
          </View>
        </LinearGradient>

        {/* Photo Container */}
        <Animated.View
          style={[
            styles.photoContainer,
            {
              transform: [{ translateX }],
              opacity,
            },
          ]}
          {...panResponder.panHandlers}
        >
          <Image 
            source={{ uri: currentPhoto.photo_url }} 
            style={styles.photo}
            resizeMode="cover"
            onLoadStart={() => {
              console.log('🔄 Loading photo:', currentPhoto.photo_url);
            }}
            onLoad={() => {
              console.log('✅ Photo loaded successfully');
            }}
          />
        </Animated.View>

        {/* Navigation Hints */}
        {currentIndex > 0 && (
          <TouchableOpacity style={styles.navLeft} onPress={goToPrevious}>
            <Ionicons name="chevron-back" size={32} color="white" />
          </TouchableOpacity>
        )}
        
        {currentIndex < photos.length - 1 && (
          <TouchableOpacity style={styles.navRight} onPress={goToNext}>
            <Ionicons name="chevron-forward" size={32} color="white" />
          </TouchableOpacity>
        )}

        {/* Photo Info */}
        <LinearGradient
          colors={['transparent', 'rgba(0,0,0,0.9)']}
          style={styles.infoContainer}
        >
          <View style={styles.dateContainer}>
            <Text style={styles.dateText}>{formatDate(currentPhoto.photo_date)}</Text>
            <Text style={styles.fullDate}>
              {new Date(currentPhoto.photo_date).toLocaleDateString('en-US', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric',
              })}
            </Text>
          </View>

          <View style={styles.statsContainer}>
            <View style={styles.statItem}>
              <Ionicons name="scale" size={24} color="white" />
              <Text style={styles.statValue}>{currentPhoto.weight_kg} kg</Text>
              <Text style={styles.statLabel}>Weight</Text>
            </View>
            
            {currentPhoto.body_fat_percentage && (
              <View style={styles.statDivider} />
            )}
            
            {currentPhoto.body_fat_percentage && (
              <View style={styles.statItem}>
                <Ionicons name="body" size={24} color="white" />
                <Text style={styles.statValue}>{currentPhoto.body_fat_percentage}%</Text>
                <Text style={styles.statLabel}>Body Fat</Text>
              </View>
            )}
          </View>

          {currentPhoto.notes && (
            <View style={styles.notesContainer}>
              <Text style={styles.notesText}>{currentPhoto.notes}</Text>
            </View>
          )}

          {/* Comparison Button */}
          {photos.length > 1 && (
            <TouchableOpacity style={styles.compareButton} onPress={onComparePress}>
              <Ionicons name="git-compare" size={20} color="white" />
              <Text style={styles.compareText}>Compare Photos</Text>
            </TouchableOpacity>
          )}
        </LinearGradient>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'black',
  },
  header: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
    paddingTop: 60,
    paddingHorizontal: Theme.spacing.lg,
    paddingBottom: Theme.spacing.xl,
  },
  closeButton: {
    alignSelf: 'flex-start',
    padding: Theme.spacing.sm,
  },
  progressIndicator: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: Theme.spacing.xs,
    marginTop: Theme.spacing.md,
  },
  progressDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.3)',
  },
  progressDotActive: {
    backgroundColor: 'white',
    width: 24,
  },
  photoContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  photo: {
    width: screenWidth,
    height: screenHeight * 0.8,
  },
  navLeft: {
    position: 'absolute',
    left: Theme.spacing.lg,
    top: '50%',
    padding: Theme.spacing.sm,
  },
  navRight: {
    position: 'absolute',
    right: Theme.spacing.lg,
    top: '50%',
    padding: Theme.spacing.sm,
  },
  infoContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: Theme.spacing.lg,
    paddingTop: Theme.spacing.xl,
    paddingBottom: Theme.spacing.xl,
  },
  dateContainer: {
    marginBottom: Theme.spacing.lg,
  },
  dateText: {
    ...Theme.typography.heading.h4,
    color: 'white',
    marginBottom: Theme.spacing.xxs,
  },
  fullDate: {
    ...Theme.typography.body.small,
    color: 'rgba(255,255,255,0.7)',
  },
  statsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: Theme.radius.lg,
    padding: Theme.spacing.lg,
    marginBottom: Theme.spacing.md,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statDivider: {
    width: 1,
    height: 40,
    backgroundColor: 'rgba(255,255,255,0.2)',
    marginHorizontal: Theme.spacing.lg,
  },
  statValue: {
    ...Theme.typography.heading.h5,
    color: 'white',
    marginTop: Theme.spacing.xs,
  },
  statLabel: {
    ...Theme.typography.caption.small,
    color: 'rgba(255,255,255,0.7)',
    marginTop: Theme.spacing.xxs,
  },
  notesContainer: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: Theme.radius.md,
    padding: Theme.spacing.md,
    marginBottom: Theme.spacing.md,
  },
  notesText: {
    ...Theme.typography.body.medium,
    color: 'rgba(255,255,255,0.9)',
    lineHeight: 22,
  },
  compareButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: Theme.radius.full,
    paddingVertical: Theme.spacing.sm,
    paddingHorizontal: Theme.spacing.lg,
    gap: Theme.spacing.xs,
  },
  compareText: {
    ...Theme.typography.body.medium,
    color: 'white',
    fontWeight: '600',
  },
});

export default ProgressMemoriesV2;