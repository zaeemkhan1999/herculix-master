import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
  TextInput,
  Switch,
  RefreshControl,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { supabase } from '../../config/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { HerculixColors, HerculixGradients } from '../../theme/colors';
import { safeMap, isValidArray } from '../../utils/safeArray';
import WorkoutManagementModal from '../../components/workout/WorkoutManagementModal';

interface PublicWorkout {
  manual_plan_id: string;
  plan_name: string;
  workout_structure_json: any;
  notes: string;
  user_id: string;
  created_at: string;
  user: {
    username: string;
    first_name: string;
    last_name: string;
  };
}

export default function PublicWorkoutsScreen() {
  const navigation = useNavigation();
  const { user } = useAuth();
  
  const [activeTab, setActiveTab] = useState<'browse' | 'my_workouts'>('browse');
  const [publicWorkouts, setPublicWorkouts] = useState<PublicWorkout[]>([]);
  const [myWorkouts, setMyWorkouts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showManagementModal, setShowManagementModal] = useState(false);
  const [selectedWorkout, setSelectedWorkout] = useState<any>(null);
  const [managementMode, setManagementMode] = useState<'create' | 'edit' | 'move' | 'delete'>('create');

  useEffect(() => {
    loadData();
  }, [activeTab]);

  const loadData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'browse') {
        await loadPublicWorkouts();
      } else {
        await loadMyWorkouts();
      }
    } finally {
      setLoading(false);
    }
  };

  const loadPublicWorkouts = async () => {
    try {
      const { data, error } = await supabase
        .from('manual_plan')
        .select(`
          manual_plan_id,
          plan_name,
          workout_structure_json,
          notes,
          user_id,
          created_at,
          user:user(username, first_name, last_name)
        `)
        .eq('published', true)
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) throw error;
      setPublicWorkouts((data as unknown as PublicWorkout[]) || []);
    } catch (error) {
      console.error('Error loading public workouts:', error);
      Alert.alert('Error', 'Failed to load public workouts');
    }
  };

  const loadMyWorkouts = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('manual_plan')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setMyWorkouts(data || []);
    } catch (error) {
      console.error('Error loading my workouts:', error);
      Alert.alert('Error', 'Failed to load your workouts');
    }
  };

  const toggleWorkoutPublicity = async (workout: any) => {
    try {
      const newPublishedState = !workout.published;
      
      const { error } = await supabase
        .from('manual_plan')
        .update({ published: newPublishedState })
        .eq('manual_plan_id', workout.manual_plan_id);

      if (error) throw error;

      // Update local state
      setMyWorkouts(prev => 
        prev.map(w => 
          w.manual_plan_id === workout.manual_plan_id 
            ? { ...w, published: newPublishedState }
            : w
        )
      );

      Alert.alert(
        'Success',
        newPublishedState 
          ? 'Workout is now public and visible to others'
          : 'Workout is now private'
      );
    } catch (error) {
      console.error('Error updating workout publicity:', error);
      Alert.alert('Error', 'Failed to update workout visibility');
    }
  };

  const copyWorkoutToMyPlan = async (publicWorkout: PublicWorkout) => {
    if (!user) return;

    try {
      const workoutStructure = {
        ...publicWorkout.workout_structure_json,
        workout_name: `${publicWorkout.plan_name} (Copy)`,
      };

      const { error } = await supabase
        .from('manual_plan')
        .insert({
          user_id: user.id,
          plan_name: `${publicWorkout.plan_name} (Copy)`,
          scheduled_date: new Date().toISOString().split('T')[0],
          workout_structure_json: workoutStructure,
          notes: `Copied from ${publicWorkout.user.username || publicWorkout.user.first_name}`,
          status: 'not_started',
          published: false,
        });

      if (error) throw error;

      Alert.alert(
        'Success',
        'Workout copied to your plans! You can now customize it and schedule it.',
        [
          { text: 'OK' },
          { 
            text: 'View My Workouts', 
            onPress: () => setActiveTab('my_workouts')
          }
        ]
      );
    } catch (error) {
      console.error('Error copying workout:', error);
      Alert.alert('Error', 'Failed to copy workout');
    }
  };

  const handleWorkoutPress = (workout: any) => {
    // Navigate to workout detail screen
    (navigation as any).navigate('FullWorkoutDetailScreen', {
      workoutId: workout.manual_plan_id,
      workoutName: workout.plan_name,
    });
  };

  const handleWorkoutManagement = (workout: any, mode: 'edit' | 'move' | 'delete') => {
    setSelectedWorkout(workout);
    setManagementMode(mode);
    setShowManagementModal(true);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const filteredPublicWorkouts = publicWorkouts.filter(workout =>
    workout.plan_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    workout.user.username?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    workout.user.first_name?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredMyWorkouts = myWorkouts.filter(workout =>
    workout.plan_name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const renderWorkoutCard = (workout: any, isPublic: boolean = false) => (
    <TouchableOpacity
      key={workout.manual_plan_id}
      style={styles.workoutCard}
      onPress={() => handleWorkoutPress(workout)}
    >
      <View style={styles.workoutHeader}>
        <View style={styles.workoutInfo}>
          <Text style={styles.workoutName}>{workout.plan_name}</Text>
          {isPublic && (
            <Text style={styles.workoutAuthor}>
              by {workout.user.username || `${workout.user.first_name} ${workout.user.last_name}`}
            </Text>
          )}
          <Text style={styles.workoutStats}>
            {workout.workout_structure_json?.exercises?.length || 0} exercises • 
            {workout.workout_structure_json?.estimated_duration_minutes || 45}min
          </Text>
        </View>

        <View style={styles.workoutActions}>
          {isPublic ? (
            <TouchableOpacity
              style={styles.copyButton}
              onPress={(e) => {
                e.stopPropagation();
                copyWorkoutToMyPlan(workout);
              }}
            >
              <Ionicons name="copy" size={20} color={HerculixColors.primary.ocean} />
            </TouchableOpacity>
          ) : (
            <View style={styles.myWorkoutActions}>
              <Switch
                value={workout.published || false}
                onValueChange={() => toggleWorkoutPublicity(workout)}
                trackColor={{
                  false: HerculixColors.opacity.white20,
                  true: HerculixColors.primary.ocean
                }}
                thumbColor={HerculixColors.light.snow}
                style={styles.publishSwitch}
              />
              <TouchableOpacity
                style={styles.actionButton}
                onPress={(e) => {
                  e.stopPropagation();
                  handleWorkoutManagement(workout, 'edit');
                }}
              >
                <Ionicons name="create" size={16} color={HerculixColors.secondary.silver} />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.actionButton}
                onPress={(e) => {
                  e.stopPropagation();
                  handleWorkoutManagement(workout, 'move');
                }}
              >
                <Ionicons name="calendar" size={16} color={HerculixColors.secondary.silver} />
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.actionButton, styles.deleteButton]}
                onPress={(e) => {
                  e.stopPropagation();
                  handleWorkoutManagement(workout, 'delete');
                }}
              >
                <Ionicons name="trash" size={16} color={HerculixColors.accent.crimson} />
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>

      {workout.notes && (
        <Text style={styles.workoutNotes} numberOfLines={2}>
          {workout.notes}
        </Text>
      )}

      <View style={styles.workoutFooter}>
        <View style={styles.workoutTags}>
          {workout.workout_structure_json?.exercises?.slice(0, 3).map((exercise: any, index: number) => (
            <View key={index} style={styles.exerciseTag}>
              <Text style={styles.exerciseTagText}>
                {exercise.exercise_name || `Exercise ${index + 1}`}
              </Text>
            </View>
          ))}
          {(workout.workout_structure_json?.exercises?.length || 0) > 3 && (
            <Text style={styles.moreExercises}>
              +{(workout.workout_structure_json?.exercises?.length || 0) - 3} more
            </Text>
          )}
        </View>

        {isPublic && (
          <Text style={styles.workoutDate}>
            {new Date(workout.created_at).toLocaleDateString()}
          </Text>
        )}
        {!isPublic && (
          <View style={styles.publishStatus}>
            <Ionicons 
              name={workout.published ? "globe" : "lock-closed"} 
              size={12} 
              color={workout.published ? HerculixColors.accent.emerald : HerculixColors.secondary.silver} 
            />
            <Text style={[
              styles.publishStatusText,
              workout.published && styles.publishedText
            ]}>
              {workout.published ? 'Public' : 'Private'}
            </Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color={HerculixColors.light.snow} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Community Workouts</Text>
        <TouchableOpacity
          onPress={() => {
            setSelectedWorkout(null);
            setManagementMode('create');
            setShowManagementModal(true);
          }}
        >
          <Ionicons name="add" size={24} color={HerculixColors.primary.ocean} />
        </TouchableOpacity>
      </View>

      {/* Tab Selector */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'browse' && styles.activeTab]}
          onPress={() => setActiveTab('browse')}
        >
          <Text style={[styles.tabText, activeTab === 'browse' && styles.activeTabText]}>
            Browse
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'my_workouts' && styles.activeTab]}
          onPress={() => setActiveTab('my_workouts')}
        >
          <Text style={[styles.tabText, activeTab === 'my_workouts' && styles.activeTabText]}>
            My Workouts
          </Text>
        </TouchableOpacity>
      </View>

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <Ionicons name="search" size={20} color={HerculixColors.secondary.silver} />
        <TextInput
          style={styles.searchInput}
          placeholder={
            activeTab === 'browse' 
              ? "Search workouts or users..." 
              : "Search your workouts..."
          }
          placeholderTextColor={HerculixColors.secondary.silver}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => setSearchQuery('')}>
            <Ionicons name="close-circle" size={20} color={HerculixColors.secondary.silver} />
          </TouchableOpacity>
        )}
      </View>

      {/* Content */}
      <ScrollView
        style={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={HerculixColors.primary.ocean}
          />
        }
      >
        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={HerculixColors.primary.ocean} />
            <Text style={styles.loadingText}>
              {activeTab === 'browse' ? 'Loading public workouts...' : 'Loading your workouts...'}
            </Text>
          </View>
        ) : (
          <>
            {activeTab === 'browse' ? (
              <>
                {isValidArray(filteredPublicWorkouts) ? (
                  <View style={styles.workoutsList}>
                    {safeMap(filteredPublicWorkouts, (workout) => renderWorkoutCard(workout, true))}
                  </View>
                ) : (
                  <View style={styles.emptyState}>
                    <Ionicons name="fitness" size={48} color={HerculixColors.secondary.silver} />
                    <Text style={styles.emptyStateTitle}>No Public Workouts Found</Text>
                    <Text style={styles.emptyStateText}>
                      {searchQuery ? 'Try adjusting your search terms' : 'Be the first to share a workout!'}
                    </Text>
                  </View>
                )}
              </>
            ) : (
              <>
                {isValidArray(filteredMyWorkouts) ? (
                  <View style={styles.workoutsList}>
                    {safeMap(filteredMyWorkouts, (workout) => renderWorkoutCard(workout, false))}
                  </View>
                ) : (
                  <View style={styles.emptyState}>
                    <Ionicons name="create" size={48} color={HerculixColors.secondary.silver} />
                    <Text style={styles.emptyStateTitle}>No Workouts Yet</Text>
                    <Text style={styles.emptyStateText}>
                      Create your first workout to get started!
                    </Text>
                    <TouchableOpacity
                      style={styles.createButton}
                      onPress={() => {
                        setSelectedWorkout(null);
                        setManagementMode('create');
                        setShowManagementModal(true);
                      }}
                    >
                      <LinearGradient
                        colors={HerculixGradients.primary as any}
                        style={styles.createButtonGradient}
                      >
                        <Text style={styles.createButtonText}>Create Workout</Text>
                      </LinearGradient>
                    </TouchableOpacity>
                  </View>
                )}
              </>
            )}
          </>
        )}
      </ScrollView>

      {/* Workout Management Modal */}
      <WorkoutManagementModal
        visible={showManagementModal}
        onClose={() => {
          setShowManagementModal(false);
          setSelectedWorkout(null);
        }}
        workout={selectedWorkout}
        onWorkoutUpdated={() => {
          loadData();
          setShowManagementModal(false);
          setSelectedWorkout(null);
        }}
        mode={managementMode}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: HerculixColors.background.primary,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: HerculixColors.opacity.ocean20,
  },
  headerTitle: {
    color: HerculixColors.light.snow,
    fontSize: 18,
    fontWeight: 'bold',
    fontFamily: 'monospace',
  },
  tabContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: HerculixColors.opacity.ocean20,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 8,
  },
  activeTab: {
    backgroundColor: HerculixColors.opacity.ocean20,
  },
  tabText: {
    color: HerculixColors.secondary.silver,
    fontSize: 16,
    fontFamily: 'monospace',
  },
  activeTabText: {
    color: HerculixColors.primary.ocean,
    fontWeight: 'bold',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: HerculixColors.opacity.white10,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginHorizontal: 20,
    marginVertical: 16,
  },
  searchInput: {
    flex: 1,
    color: HerculixColors.light.snow,
    fontSize: 16,
    marginLeft: 12,
    fontFamily: 'monospace',
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  loadingContainer: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  loadingText: {
    color: HerculixColors.secondary.silver,
    fontSize: 16,
    marginTop: 16,
    fontFamily: 'monospace',
  },
  workoutsList: {
    paddingBottom: 20,
  },
  workoutCard: {
    backgroundColor: HerculixColors.opacity.white10,
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: HerculixColors.opacity.ocean20,
  },
  workoutHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  workoutInfo: {
    flex: 1,
    marginRight: 16,
  },
  workoutName: {
    color: HerculixColors.light.snow,
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 4,
    fontFamily: 'monospace',
  },
  workoutAuthor: {
    color: HerculixColors.primary.ocean,
    fontSize: 14,
    marginBottom: 4,
    fontFamily: 'monospace',
  },
  workoutStats: {
    color: HerculixColors.secondary.silver,
    fontSize: 12,
    fontFamily: 'monospace',
  },
  workoutActions: {
    alignItems: 'flex-end',
  },
  copyButton: {
    padding: 8,
    backgroundColor: HerculixColors.opacity.ocean20,
    borderRadius: 8,
  },
  myWorkoutActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  publishSwitch: {
    transform: [{ scaleX: 0.8 }, { scaleY: 0.8 }],
  },
  actionButton: {
    padding: 6,
    backgroundColor: HerculixColors.opacity.white20,
    borderRadius: 6,
  },
  deleteButton: {
    backgroundColor: HerculixColors.opacity.crimson10,
  },
  workoutNotes: {
    color: HerculixColors.secondary.mist,
    fontSize: 14,
    marginBottom: 12,
    fontStyle: 'italic',
    fontFamily: 'monospace',
  },
  workoutFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  workoutTags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    flex: 1,
    marginRight: 12,
  },
  exerciseTag: {
    backgroundColor: HerculixColors.opacity.ocean20,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginRight: 6,
    marginBottom: 4,
  },
  exerciseTagText: {
    color: HerculixColors.primary.ocean,
    fontSize: 10,
    fontFamily: 'monospace',
  },
  moreExercises: {
    color: HerculixColors.secondary.silver,
    fontSize: 10,
    fontFamily: 'monospace',
    alignSelf: 'center',
  },
  workoutDate: {
    color: HerculixColors.secondary.silver,
    fontSize: 12,
    fontFamily: 'monospace',
  },
  publishStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  publishStatusText: {
    color: HerculixColors.secondary.silver,
    fontSize: 12,
    fontFamily: 'monospace',
  },
  publishedText: {
    color: HerculixColors.accent.emerald,
  },
  emptyState: {
    paddingVertical: 60,
    alignItems: 'center',
  },
  emptyStateTitle: {
    color: HerculixColors.light.snow,
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 16,
    marginBottom: 8,
    fontFamily: 'monospace',
  },
  emptyStateText: {
    color: HerculixColors.secondary.silver,
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 24,
    fontFamily: 'monospace',
  },
  createButton: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  createButtonGradient: {
    paddingVertical: 16,
    paddingHorizontal: 32,
    alignItems: 'center',
  },
  createButtonText: {
    color: HerculixColors.light.snow,
    fontSize: 16,
    fontWeight: 'bold',
    fontFamily: 'monospace',
  },
}); 