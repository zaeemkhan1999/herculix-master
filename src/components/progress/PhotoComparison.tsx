import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  Image,
  TouchableOpacity,
  Modal,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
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

interface PhotoComparisonProps {
  visible: boolean;
  onClose: () => void;
  photos: ProgressPhoto[];
  initialPhotoId?: string;
}

export default function PhotoComparison({ 
  visible, 
  onClose, 
  photos, 
  initialPhotoId 
}: PhotoComparisonProps) {
  const [selectedPhoto1, setSelectedPhoto1] = useState<ProgressPhoto | null>(null);
  const [selectedPhoto2, setSelectedPhoto2] = useState<ProgressPhoto | null>(null);
  const [showPhotoSelector, setShowPhotoSelector] = useState(false);
  const [selectingFor, setSelectingFor] = useState<'photo1' | 'photo2'>('photo1');
  const [loadingPhotos, setLoadingPhotos] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (visible && photos.length > 0) {
      // Set initial photo if provided
      if (initialPhotoId) {
        const initialPhoto = photos.find(p => p.id === initialPhotoId);
        if (initialPhoto) {
          setSelectedPhoto1(initialPhoto);
        }
      } else {
        // Set first photo as default
        setSelectedPhoto1(photos[0]);
      }
      setSelectedPhoto2(null);
    }
  }, [visible, photos, initialPhotoId]);

  const handlePhotoSelect = (photo: ProgressPhoto) => {
    if (selectingFor === 'photo1') {
      setSelectedPhoto1(photo);
    } else {
      setSelectedPhoto2(photo);
    }
    setShowPhotoSelector(false);
  };

  const handlePhotoLoadStart = (photoId: string) => {
    setLoadingPhotos(prev => new Set(prev).add(photoId));
  };

  const handlePhotoLoadEnd = (photoId: string) => {
    setLoadingPhotos(prev => {
      const newSet = new Set(prev);
      newSet.delete(photoId);
      return newSet;
    });
  };

  const calculateComparison = () => {
    if (!selectedPhoto1 || !selectedPhoto2) return null;

    const date1 = new Date(selectedPhoto1.photo_date);
    const date2 = new Date(selectedPhoto2.photo_date);
    const daysDiff = Math.abs(Math.floor((date2.getTime() - date1.getTime()) / (1000 * 60 * 60 * 24)));
    
    const weightDiff = selectedPhoto2.weight_kg - selectedPhoto1.weight_kg;
    const weightChange = weightDiff >= 0 ? `+${weightDiff.toFixed(1)}` : `${weightDiff.toFixed(1)}`;

    return {
      daysDiff,
      weightChange,
      weightDiff
    };
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const comparison = calculateComparison();

  if (!visible) return null;

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="fullScreen">
      <SafeAreaView style={styles.container}>
        <LinearGradient
          colors={['rgba(0,0,0,0.9)', 'rgba(0,0,0,0.8)', 'rgba(0,0,0,0.9)']}
          style={styles.gradient}
        >
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={28} color="white" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Photo Comparison</Text>
            <View style={{ width: 28 }} />
          </View>

          {/* Comparison Summary */}
          {comparison && (
            <View style={styles.comparisonSummary}>
              <Text style={styles.summaryText}>
                {comparison.daysDiff} days between these two photos
              </Text>
              <Text style={styles.summaryText}>
                {comparison.weightChange} kg weight difference
              </Text>
            </View>
          )}

          {/* Photos Container */}
          <View style={styles.photosContainer}>
            {/* Photo 1 */}
            <View style={styles.photoSection}>
              <TouchableOpacity
                style={styles.photoContainer}
                onPress={() => {
                  setSelectingFor('photo1');
                  setShowPhotoSelector(true);
                }}
              >
                                 {selectedPhoto1 ? (
                   <Image
                     source={{ 
                       uri: selectedPhoto1.photo_url,
                       cache: 'force-cache'
                     }}
                     style={styles.photo}
                     resizeMode="cover"
                     fadeDuration={0}
                     onLoadStart={() => handlePhotoLoadStart(selectedPhoto1.id)}
                     onLoad={() => handlePhotoLoadEnd(selectedPhoto1.id)}
                   />
                 ) : (
                  <View style={styles.photoPlaceholder}>
                    <Ionicons name="camera-outline" size={48} color="rgba(255,255,255,0.5)" />
                    <Text style={styles.placeholderText}>Select Photo 1</Text>
                  </View>
                )}
              </TouchableOpacity>

              {/* Photo 1 Details */}
              {selectedPhoto1 && (
                <View style={styles.photoDetails}>
                  <View style={styles.detailRow}>
                    <View style={styles.bulletPoint} />
                    <Text style={styles.detailText}>Date: {formatDate(selectedPhoto1.photo_date)}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <View style={styles.bulletPoint} />
                    <Text style={styles.detailText}>Weight: {selectedPhoto1.weight_kg} kg</Text>
                  </View>
                  {selectedPhoto1.body_fat_percentage && (
                    <View style={styles.detailRow}>
                      <View style={styles.bulletPoint} />
                      <Text style={styles.detailText}>Body Fat: {selectedPhoto1.body_fat_percentage}%</Text>
                    </View>
                  )}
                  {selectedPhoto1.notes && (
                    <View style={styles.detailRow}>
                      <View style={styles.bulletPoint} />
                      <Text style={styles.detailText}>Notes: {selectedPhoto1.notes}</Text>
                    </View>
                  )}
                </View>
              )}
            </View>

            {/* Photo 2 */}
            <View style={styles.photoSection}>
              <TouchableOpacity
                style={styles.photoContainer}
                onPress={() => {
                  setSelectingFor('photo2');
                  setShowPhotoSelector(true);
                }}
              >
                                 {selectedPhoto2 ? (
                   <Image
                     source={{ 
                       uri: selectedPhoto2.photo_url,
                       cache: 'force-cache'
                     }}
                     style={styles.photo}
                     resizeMode="cover"
                     fadeDuration={0}
                     onLoadStart={() => handlePhotoLoadStart(selectedPhoto2.id)}
                     onLoad={() => handlePhotoLoadEnd(selectedPhoto2.id)}
                   />
                 ) : (
                  <View style={styles.photoPlaceholder}>
                    <Ionicons name="camera-outline" size={48} color="rgba(255,255,255,0.5)" />
                    <Text style={styles.placeholderText}>Select Photo 2</Text>
                  </View>
                )}
              </TouchableOpacity>

              {/* Photo 2 Details */}
              {selectedPhoto2 && (
                <View style={styles.photoDetails}>
                  <View style={styles.detailRow}>
                    <View style={styles.bulletPoint} />
                    <Text style={styles.detailText}>Date: {formatDate(selectedPhoto2.photo_date)}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <View style={styles.bulletPoint} />
                    <Text style={styles.detailText}>Weight: {selectedPhoto2.weight_kg} kg</Text>
                  </View>
                  {selectedPhoto2.body_fat_percentage && (
                    <View style={styles.detailRow}>
                      <View style={styles.bulletPoint} />
                      <Text style={styles.detailText}>Body Fat: {selectedPhoto2.body_fat_percentage}%</Text>
                    </View>
                  )}
                  {selectedPhoto2.notes && (
                    <View style={styles.detailRow}>
                      <View style={styles.bulletPoint} />
                      <Text style={styles.detailText}>Notes: {selectedPhoto2.notes}</Text>
                    </View>
                  )}
                </View>
              )}
            </View>
          </View>

          {/* Bottom Actions */}
          <View style={styles.bottomActions}>
            <TouchableOpacity style={styles.backButton} onPress={onClose}>
              <Text style={styles.backButtonText}>Back</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.compareButton}
              onPress={() => {
                setSelectingFor('photo2');
                setShowPhotoSelector(true);
              }}
              disabled={!selectedPhoto1}
            >
              <Text style={styles.compareButtonText}>Compare</Text>
            </TouchableOpacity>
          </View>
        </LinearGradient>

        {/* Photo Selector Modal */}
        <Modal visible={showPhotoSelector} transparent animationType="slide">
          <View style={styles.selectorOverlay}>
            <View style={styles.selectorContent}>
              <View style={styles.selectorHeader}>
                <Text style={styles.selectorTitle}>
                  Select Photo {selectingFor === 'photo1' ? '1' : '2'}
                </Text>
                <TouchableOpacity onPress={() => setShowPhotoSelector(false)}>
                  <Ionicons name="close" size={24} color="white" />
                </TouchableOpacity>
              </View>
              
                             <ScrollView style={styles.photoList} showsVerticalScrollIndicator={false}>
                 {photos.map((photo) => {
                   const isSelected = (selectingFor === 'photo1' && selectedPhoto1?.id === photo.id) ||
                                    (selectingFor === 'photo2' && selectedPhoto2?.id === photo.id);
                   const isLoading = loadingPhotos.has(photo.id);
                   
                   return (
                     <TouchableOpacity
                       key={photo.id}
                       style={[
                         styles.photoOption,
                         isSelected && styles.photoOptionSelected
                       ]}
                       onPress={() => handlePhotoSelect(photo)}
                       disabled={isSelected}
                     >
                       <View style={styles.photoThumbnailContainer}>
                         <Image
                           source={{ 
                             uri: photo.photo_url,
                             cache: 'force-cache'
                           }}
                           style={styles.photoThumbnail}
                           resizeMode="cover"
                           fadeDuration={0}
                           onLoadStart={() => handlePhotoLoadStart(photo.id)}
                           onLoad={() => handlePhotoLoadEnd(photo.id)}
                         />
                         {isLoading && (
                           <View style={styles.photoThumbnailLoading}>
                             <ActivityIndicator size="small" color="white" />
                           </View>
                         )}
                         {isSelected && (
                           <View style={styles.photoThumbnailSelected}>
                             <Ionicons name="checkmark-circle" size={24} color="white" />
                           </View>
                         )}
                       </View>
                       <View style={styles.photoOptionDetails}>
                         <Text style={[
                           styles.photoOptionDate,
                           isSelected && styles.photoOptionDateSelected
                         ]}>
                           {formatDate(photo.photo_date)}
                         </Text>
                         <Text style={[
                           styles.photoOptionWeight,
                           isSelected && styles.photoOptionWeightSelected
                         ]}>
                           {photo.weight_kg} kg
                         </Text>
                       </View>
                     </TouchableOpacity>
                   );
                 })}
               </ScrollView>
            </View>
          </View>
        </Modal>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  gradient: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  closeButton: {
    padding: 8,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 20,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: 'white',
  },
  comparisonSummary: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  summaryText: {
    fontSize: 16,
    color: 'white',
    textAlign: 'center',
    marginBottom: 4,
    textDecorationLine: 'underline',
  },
  photosContainer: {
    flex: 1,
    flexDirection: 'row',
    paddingHorizontal: 10,
    gap: 10,
  },
  photoSection: {
    flex: 1,
  },
  photoContainer: {
    flex: 1,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  photo: {
    width: '100%',
    height: '100%',
  },
  photoPlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  placeholderText: {
    color: 'rgba(255,255,255,0.7)',
    marginTop: 8,
    fontSize: 14,
  },
  photoDetails: {
    padding: 12,
    backgroundColor: 'rgba(0,0,0,0.7)',
    borderRadius: 8,
    marginTop: 8,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  bulletPoint: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'white',
    marginRight: 8,
  },
  detailText: {
    color: 'white',
    fontSize: 12,
    flex: 1,
  },
  bottomActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 20,
    gap: 16,
  },
  backButton: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingVertical: 12,
    borderRadius: 25,
    alignItems: 'center',
  },
  backButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  compareButton: {
    flex: 1,
    backgroundColor: Theme.colors.primary[500],
    paddingVertical: 12,
    borderRadius: 25,
    alignItems: 'center',
  },
  compareButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  selectorOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.8)',
    justifyContent: 'flex-end',
  },
  selectorContent: {
    backgroundColor: 'rgba(0,0,0,0.95)',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: screenHeight * 0.75,
  },
  selectorHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 20,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.15)',
  },
  selectorTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: 'white',
  },
  photoList: {
    paddingHorizontal: 24,
    paddingVertical: 16,
  },
  photoOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 16,
    marginBottom: 8,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  photoThumbnail: {
    width: 70,
    height: 70,
    borderRadius: 12,
    marginRight: 16,
  },
  photoOptionDetails: {
    flex: 1,
  },
  photoOptionDate: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  photoOptionWeight: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 14,
    fontWeight: '500',
  },
  photoOptionSelected: {
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderColor: Theme.colors.primary[500],
  },
  photoThumbnailContainer: {
    position: 'relative',
  },
  photoThumbnailLoading: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  photoThumbnailSelected: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: Theme.colors.primary[500],
    borderRadius: 12,
    padding: 2,
  },
  photoOptionDateSelected: {
    color: Theme.colors.primary[500],
  },
  photoOptionWeightSelected: {
    color: 'rgba(255,255,255,0.9)',
  },
});
