import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRoute, useNavigation } from '@react-navigation/native';
import { Theme } from '../../theme';

export default function FullWorkoutDetailScreen() {
  const route = useRoute();
  const navigation = useNavigation();
  const { workoutId, workoutName } = route.params as any;

  return (
    <LinearGradient
      colors={HerculixGradients.dark as any}
      style={styles.container}
    >
      <SafeAreaView style={styles.safeArea}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={24} color={Theme.colors.text.primary} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Workout Details</Text>
          <View style={styles.headerSpacer} />
        </View>

        <ScrollView style={styles.content}>
          <View style={styles.workoutHeader}>
            <Text style={styles.workoutTitle}>{workoutName || 'Workout'}</Text>
            <Text style={styles.workoutSubtitle}>Workout Details</Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>WORKOUT INFORMATION</Text>
            <View style={styles.infoCard}>
              <Text style={styles.infoText}>
                This is a placeholder screen for viewing completed workout details.
              </Text>
              <Text style={styles.infoText}>
                Workout ID: {workoutId}
              </Text>
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>FEATURES COMING SOON</Text>
            <View style={styles.featuresList}>
              <View style={styles.featureItem}>
                <Ionicons name="checkmark-circle-outline" size={20} color={Theme.colors.primary[500]} />
                <Text style={styles.featureText}>Exercise breakdown</Text>
              </View>
              <View style={styles.featureItem}>
                <Ionicons name="checkmark-circle-outline" size={20} color={Theme.colors.primary[500]} />
                <Text style={styles.featureText}>Performance metrics</Text>
              </View>
              <View style={styles.featureItem}>
                <Ionicons name="checkmark-circle-outline" size={20} color={Theme.colors.primary[500]} />
                <Text style={styles.featureText}>Progress tracking</Text>
              </View>
              <View style={styles.featureItem}>
                <Ionicons name="checkmark-circle-outline" size={20} color={Theme.colors.primary[500]} />
                <Text style={styles.featureText}>Workout history</Text>
              </View>
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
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
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(106, 90, 224, 0.2)',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Theme.colors.text.primary,
    fontFamily: 'monospace',
  },
  headerSpacer: {
    width: 24,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  workoutHeader: {
    paddingVertical: 24,
    alignItems: 'center',
  },
  workoutTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: Theme.colors.text.primary,
    textAlign: 'center',
    marginBottom: 8,
    fontFamily: 'monospace',
  },
  workoutSubtitle: {
    fontSize: 14,
    color: Theme.colors.text.secondary,
    textAlign: 'center',
    fontFamily: 'monospace',
  },
  section: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: Theme.colors.text.secondary,
    letterSpacing: 2,
    marginBottom: 16,
    fontFamily: 'monospace',
  },
  infoCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(106, 90, 224, 0.2)',
  },
  infoText: {
    fontSize: 14,
    color: Theme.colors.text.primary,
    lineHeight: 20,
    marginBottom: 8,
    fontFamily: 'monospace',
  },
  featuresList: {
    gap: 16,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(106, 90, 224, 0.2)',
  },
  featureText: {
    fontSize: 14,
    color: Theme.colors.text.primary,
    marginLeft: 12,
    fontFamily: 'monospace',
  },
}); 