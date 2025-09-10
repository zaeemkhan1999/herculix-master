import React from 'react';
import { View, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { FontAwesome5 } from '@expo/vector-icons';
import { Text } from 'react-native';

type WorkoutStatus = 'not_started' | 'ongoing' | 'completed';

type WorkoutPlanCardProps = {
  planName: string;
  isAIGenerated?: boolean;
  status?: WorkoutStatus;
  estimatedTime?: string;
  exerciseCount?: number;
  onEdit?: () => void;
  onDelete?: () => void;
  onPlay?: () => void;
  onPress?: () => void;
};

const WorkoutPlanCard = ({
  planName,
  isAIGenerated = false,
  status = 'not_started',
  estimatedTime = '45',
  exerciseCount = 0,
  onEdit,
  onDelete,
  onPlay,
  onPress,
}: WorkoutPlanCardProps) => {
  const getStatusColor = () => {
    switch (status) {
      case 'completed':
        return '#10B981'; // Green
      case 'ongoing':
        return '#F59E0B'; // Yellow
      default:
        return '#6B7280'; // Gray
    }
  };

  const getStatusText = () => {
    switch (status) {
      case 'completed':
        return 'Completed';
      case 'ongoing':
        return 'In Progress';
      default:
        return 'Not Started';
    }
  };

  const handleDelete = () => {
    Alert.alert(
      'Delete Workout',
      'Are you sure you want to delete this workout?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: onDelete },
      ]
    );
  };

  return (
    <TouchableOpacity style={styles.container} onPress={onPress} activeOpacity={0.8}>
      <View style={styles.header}>
        <View style={styles.titleSection}>
          <View style={styles.titleRow}>
            <FontAwesome5 
              name={isAIGenerated ? "robot" : "dumbbell"} 
              size={16} 
              color="#0EA5E9" 
            />
            <Text style={styles.title} numberOfLines={1}>
              {planName}
            </Text>
          </View>
          {isAIGenerated && (
            <Text style={styles.aiLabel}>AI Generated</Text>
          )}
        </View>
        <View style={styles.actions}>
          {status === 'completed' ? (
            <FontAwesome5 name="check-circle" size={20} color="#10B981" />
          ) : (
            <TouchableOpacity onPress={onPlay} style={styles.playButton}>
              <FontAwesome5 name="play" size={16} color="#FFFFFF" />
            </TouchableOpacity>
          )}
        </View>
      </View>

      <View style={styles.details}>
        <View style={styles.detailItem}>
          <FontAwesome5 name="clock" size={12} color="#8E8E93" />
          <Text style={styles.detailText}>{estimatedTime} min</Text>
        </View>
        <View style={styles.detailItem}>
          <FontAwesome5 name="list" size={12} color="#8E8E93" />
          <Text style={styles.detailText}>{exerciseCount} exercises</Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor() }]}>
          <Text style={styles.statusText}>{getStatusText()}</Text>
        </View>
      </View>

      <View style={styles.footer}>
        {onEdit && (
          <TouchableOpacity onPress={onEdit} style={styles.actionButton}>
            <FontAwesome5 name="edit" size={16} color="#0EA5E9" />
            <Text style={styles.actionText}>Edit</Text>
          </TouchableOpacity>
        )}
        {onDelete && (
          <TouchableOpacity onPress={handleDelete} style={styles.actionButton}>
            <FontAwesome5 name="trash" size={16} color="#EF4444" />
            <Text style={[styles.actionText, { color: '#EF4444' }]}>Delete</Text>
          </TouchableOpacity>
        )}
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#1C1C1E',
    borderRadius: 16,
    padding: 16,
    marginVertical: 8,
    borderWidth: 1,
    borderColor: '#2C2C2E',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  titleSection: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
    marginLeft: 8,
    flex: 1,
  },
  aiLabel: {
    color: '#0EA5E9',
    fontSize: 12,
    fontWeight: '500',
  },
  actions: {
    marginLeft: 12,
  },
  playButton: {
    backgroundColor: '#0EA5E9',
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  details: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 16,
  },
  detailText: {
    color: '#8E8E93',
    fontSize: 14,
    marginLeft: 6,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginLeft: 'auto',
  },
  statusText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    borderTopWidth: 1,
    borderTopColor: '#2C2C2E',
    paddingTop: 12,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 20,
  },
  actionText: {
    color: '#0EA5E9',
    fontSize: 14,
    fontWeight: '500',
    marginLeft: 6,
  },
});

export default WorkoutPlanCard; 