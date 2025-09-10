import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  SafeAreaView,
  Alert,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Theme } from '../../theme';

interface AdviceBuilderModalProps {
  visible: boolean;
  onClose: () => void;
}

interface AdviceCategory {
  id: string;
  label: string;
  description: string;
  icon: string;
  color: string;
  advice: AdviceItem[];
}

interface AdviceItem {
  id: string;
  title: string;
  content: string;
  tips: string[];
}

const ADVICE_CATEGORIES: AdviceCategory[] = [
  {
    id: 'getting_started',
    label: 'Getting Started',
    description: 'New to fitness? Start here',
    icon: 'play-circle',
    color: Theme.colors.accent.success,
    advice: [
      {
        id: 'beginner_guide',
        title: 'Beginner\'s Guide to Fitness',
        content: 'Starting your fitness journey can be overwhelming, but with the right approach, you can build sustainable habits that last.',
        tips: [
          'Start with 2-3 workouts per week',
          'Focus on learning proper form first',
          'Set realistic, achievable goals',
          'Be consistent rather than perfect',
          'Listen to your body and rest when needed',
          'Track your progress to stay motivated'
        ]
      },
      {
        id: 'first_workout',
        title: 'Your First Workout Plan',
        content: 'A simple full-body routine to get you started with basic movements and proper technique.',
        tips: [
          'Warm up for 5-10 minutes before exercising',
          'Start with bodyweight exercises',
          'Focus on major muscle groups',
          'Cool down and stretch after your workout',
          'Aim for 20-30 minutes initially'
        ]
      }
    ]
  },
  {
    id: 'nutrition_basics',
    label: 'Nutrition Basics',
    description: 'Learn healthy eating fundamentals',
    icon: 'nutrition',
    color: Theme.colors.accent.warning,
    advice: [
      {
        id: 'healthy_eating',
        title: 'Fundamentals of Healthy Eating',
        content: 'Good nutrition is the foundation of fitness. Learn the basics of fueling your body properly.',
        tips: [
          'Eat a variety of whole foods',
          'Include protein in every meal',
          'Stay hydrated throughout the day',
          'Plan your meals in advance',
          'Practice portion control',
          'Listen to your hunger cues'
        ]
      },
      {
        id: 'meal_timing',
        title: 'When and How Much to Eat',
        content: 'Timing your meals can help optimize your energy levels and workout performance.',
        tips: [
          'Eat a light meal 2-3 hours before workouts',
          'Have a post-workout snack within 30 minutes',
          'Don\'t skip breakfast',
          'Eat regular, balanced meals',
          'Avoid eating large meals late at night'
        ]
      }
    ]
  },
  {
    id: 'workout_optimization',
    label: 'Workout Optimization',
    description: 'Maximize your training results',
    icon: 'trending-up',
    color: Theme.colors.accent.info,
    advice: [
      {
        id: 'progressive_overload',
        title: 'Progressive Overload Principles',
        content: 'To keep making progress, you need to gradually increase the demands on your muscles.',
        tips: [
          'Increase weight gradually (2.5-5lbs per week)',
          'Add more reps or sets over time',
          'Improve your form and range of motion',
          'Decrease rest time between sets',
          'Try more challenging exercise variations',
          'Track your workouts to monitor progress'
        ]
      },
      {
        id: 'recovery_importance',
        title: 'The Importance of Recovery',
        content: 'Recovery is when your body actually gets stronger. Don\'t underestimate rest days.',
        tips: [
          'Get 7-9 hours of quality sleep',
          'Take at least 1-2 rest days per week',
          'Stay hydrated for better recovery',
          'Manage stress levels',
          'Include active recovery activities',
          'Listen to your body\'s signals'
        ]
      }
    ]
  },
  {
    id: 'motivation_mindset',
    label: 'Motivation & Mindset',
    description: 'Build mental strength & habits',
    icon: 'bulb',
    color: Theme.colors.primary[500],
    advice: [
      {
        id: 'staying_motivated',
        title: 'Staying Motivated Long-Term',
        content: 'Motivation gets you started, but building habits keeps you going. Here\'s how to maintain momentum.',
        tips: [
          'Set specific, measurable goals',
          'Celebrate small victories',
          'Find an accountability partner',
          'Mix up your routine to prevent boredom',
          'Focus on how you feel, not just how you look',
          'Remember your "why" for starting'
        ]
      },
      {
        id: 'overcoming_plateaus',
        title: 'Breaking Through Plateaus',
        content: 'Everyone hits plateaus. Here\'s how to push through and continue progressing.',
        tips: [
          'Change your workout routine every 4-6 weeks',
          'Reassess your nutrition and sleep',
          'Try new exercises or training methods',
          'Take a planned deload week',
          'Focus on other aspects of fitness',
          'Be patient - progress isn\'t always linear'
        ]
      }
    ]
  },
  {
    id: 'injury_prevention',
    label: 'Injury Prevention',
    description: 'Stay safe and healthy',
    icon: 'shield-checkmark',
    color: Theme.colors.accent.warning,
    advice: [
      {
        id: 'proper_form',
        title: 'Importance of Proper Form',
        content: 'Good form prevents injuries and ensures you\'re targeting the right muscles effectively.',
        tips: [
          'Start with lighter weights to learn movements',
          'Use mirrors to check your form',
          'Ask for help from experienced gym members',
          'Watch instructional videos',
          'Focus on controlled movements',
          'Never sacrifice form for heavier weight'
        ]
      },
      {
        id: 'warmup_cooldown',
        title: 'Warm-up and Cool-down Routines',
        content: 'Proper preparation and recovery help prevent injuries and improve performance.',
        tips: [
          'Always warm up before intense exercise',
          'Include dynamic stretches in your warm-up',
          'Cool down with light cardio and static stretches',
          'Pay attention to tight or sore areas',
          'Use foam rolling for muscle recovery',
          'Don\'t rush through warm-ups and cool-downs'
        ]
      }
    ]
  }
];

export default function AdviceBuilderModal({ visible, onClose }: AdviceBuilderModalProps) {
  const [selectedCategory, setSelectedCategory] = useState<AdviceCategory | null>(null);
  const [selectedAdvice, setSelectedAdvice] = useState<AdviceItem | null>(null);

  const handleCategorySelect = (category: AdviceCategory) => {
    setSelectedCategory(category);
  };

  const handleAdviceSelect = (advice: AdviceItem) => {
    setSelectedAdvice(advice);
  };

  const handleBack = () => {
    if (selectedAdvice) {
      setSelectedAdvice(null);
    } else if (selectedCategory) {
      setSelectedCategory(null);
    }
  };

  const handleClose = () => {
    setSelectedCategory(null);
    setSelectedAdvice(null);
    onClose();
  };

  const renderCategories = () => (
    <View style={styles.categoriesContainer}>
      <Text style={styles.title}>Choose a Topic</Text>
      <Text style={styles.subtitle}>What would you like guidance on?</Text>
      
      <View style={styles.categoriesGrid}>
        {ADVICE_CATEGORIES.map((category) => (
          <TouchableOpacity
            key={category.id}
            style={styles.categoryCard}
            onPress={() => handleCategorySelect(category)}
          >
            <View style={[styles.categoryIcon, { backgroundColor: `${category.color}20` }]}>
              <Ionicons name={category.icon as any} size={32} color={category.color} />
            </View>
            <Text style={styles.categoryLabel}>{category.label}</Text>
            <Text style={styles.categoryDescription}>{category.description}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  const renderAdviceList = () => (
    <View style={styles.adviceListContainer}>
      <Text style={styles.title}>{selectedCategory?.label}</Text>
      <Text style={styles.subtitle}>Select a topic to learn more</Text>
      
      <View style={styles.adviceList}>
        {selectedCategory?.advice.map((advice) => (
          <TouchableOpacity
            key={advice.id}
            style={styles.adviceCard}
            onPress={() => handleAdviceSelect(advice)}
          >
            <Text style={styles.adviceTitle}>{advice.title}</Text>
            <Text style={styles.advicePreview}>{advice.content}</Text>
            <View style={styles.adviceFooter}>
              <Text style={styles.tipsCount}>{advice.tips.length} tips included</Text>
              <Ionicons name="chevron-forward" size={16} color={Theme.colors.text.secondary} />
            </View>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  const renderAdviceDetail = () => (
    <View style={styles.adviceDetailContainer}>
      <Text style={styles.title}>{selectedAdvice?.title}</Text>
      
      <View style={styles.adviceContent}>
        <Text style={styles.adviceDescription}>{selectedAdvice?.content}</Text>
        
        <View style={styles.tipsSection}>
          <Text style={styles.tipsTitle}>Key Tips:</Text>
          {selectedAdvice?.tips.map((tip, index) => (
            <View key={index} style={styles.tipItem}>
              <View style={styles.tipBullet}>
                <Text style={styles.tipNumber}>{index + 1}</Text>
              </View>
              <Text style={styles.tipText}>{tip}</Text>
            </View>
          ))}
        </View>
      </View>
    </View>
  );

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <LinearGradient colors={HerculixGradients.dark as any} style={styles.container}>
        <SafeAreaView style={styles.safeArea}>
          {/* Header */}
          <View style={styles.header}>
            {(selectedCategory || selectedAdvice) ? (
              <TouchableOpacity onPress={handleBack} style={styles.backButton}>
                <Ionicons name="arrow-back" size={24} color={Theme.colors.text.inverse} />
              </TouchableOpacity>
            ) : (
              <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
                <Ionicons name="close" size={24} color={Theme.colors.text.inverse} />
              </TouchableOpacity>
            )}
            <Text style={styles.headerTitle}>Fitness Guidance</Text>
            <View style={styles.headerSpacer} />
          </View>

          {/* Content */}
          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            {!selectedCategory && renderCategories()}
            {selectedCategory && !selectedAdvice && renderAdviceList()}
            {selectedAdvice && renderAdviceDetail()}
          </ScrollView>
        </SafeAreaView>
      </LinearGradient>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0, 0, 0, 0.05)',
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Theme.colors.text.inverse,
    fontFamily: 'monospace',
    letterSpacing: 1,
  },
  headerSpacer: {
    width: 40,
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
  },
  categoriesContainer: {
    paddingVertical: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: Theme.colors.text.inverse,
    marginBottom: 8,
    fontFamily: 'monospace',
  },
  subtitle: {
    fontSize: 16,
    color: Theme.colors.text.secondary,
    marginBottom: 32,
    lineHeight: 24,
  },
  categoriesGrid: {
    gap: 16,
  },
  categoryCard: {
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.1)',
  },
  categoryIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  categoryLabel: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Theme.colors.text.inverse,
    marginBottom: 8,
  },
  categoryDescription: {
    fontSize: 14,
    color: Theme.colors.text.secondary,
    lineHeight: 20,
  },
  adviceListContainer: {
    paddingVertical: 24,
  },
  adviceList: {
    gap: 16,
  },
  adviceCard: {
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.1)',
  },
  adviceTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: Theme.colors.text.inverse,
    marginBottom: 8,
  },
  advicePreview: {
    fontSize: 14,
    color: Theme.colors.text.secondary,
    lineHeight: 20,
    marginBottom: 12,
  },
  adviceFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  tipsCount: {
    fontSize: 12,
    color: Theme.colors.primary[500],
    fontWeight: '600',
  },
  adviceDetailContainer: {
    paddingVertical: 24,
  },
  adviceContent: {
    gap: 24,
  },
  adviceDescription: {
    fontSize: 16,
    color: Theme.colors.text.primary,
    lineHeight: 24,
  },
  tipsSection: {
    gap: 16,
  },
  tipsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Theme.colors.text.inverse,
    fontFamily: 'monospace',
  },
  tipItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  tipBullet: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: Theme.colors.primary[500],
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  tipNumber: {
    fontSize: 12,
    fontWeight: 'bold',
    color: Theme.colors.text.inverse,
  },
  tipText: {
    flex: 1,
    fontSize: 14,
    color: Theme.colors.text.primary,
    lineHeight: 20,
  },
}); 