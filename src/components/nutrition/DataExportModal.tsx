import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  SafeAreaView,
  Alert,
  ActivityIndicator,
  Share,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../config/supabase';
import { HerculixColors } from '../../theme/colors';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';

interface DataExportModalProps {
  visible: boolean;
  onClose: () => void;
}

type ExportFormat = 'csv' | 'json';
type DateRange = '7days' | '30days' | '90days' | 'all';

export default function DataExportModal({ visible, onClose }: DataExportModalProps) {
  const { user } = useAuth();
  const [selectedFormat, setSelectedFormat] = useState<ExportFormat>('csv');
  const [selectedRange, setSelectedRange] = useState<DateRange>('30days');
  const [exporting, setExporting] = useState(false);

  const exportOptions = [
    { id: 'csv' as ExportFormat, label: 'CSV', icon: 'document-text', description: 'Compatible with Excel, Google Sheets' },
    { id: 'json' as ExportFormat, label: 'JSON', icon: 'code', description: 'For developers and advanced analysis' },
  ];

  const dateRanges = [
    { id: '7days' as DateRange, label: 'Last 7 Days', description: 'Recent week' },
    { id: '30days' as DateRange, label: 'Last 30 Days', description: 'Last month' },
    { id: '90days' as DateRange, label: 'Last 90 Days', description: 'Last 3 months' },
    { id: 'all' as DateRange, label: 'All Data', description: 'Complete history' },
  ];

  const getDateRange = (range: DateRange) => {
    const today = new Date();
    let startDate: Date;

    switch (range) {
      case '7days':
        startDate = new Date(today);
        startDate.setDate(today.getDate() - 7);
        break;
      case '30days':
        startDate = new Date(today);
        startDate.setDate(today.getDate() - 30);
        break;
      case '90days':
        startDate = new Date(today);
        startDate.setDate(today.getDate() - 90);
        break;
      case 'all':
        startDate = new Date('2020-01-01'); // Far enough back to get all data
        break;
      default:
        startDate = new Date(today);
        startDate.setDate(today.getDate() - 30);
    }

    return {
      start: startDate.toISOString().split('T')[0],
      end: today.toISOString().split('T')[0],
    };
  };

  const fetchFoodLogData = async () => {
    if (!user) throw new Error('User not authenticated');

    const dateRange = getDateRange(selectedRange);
    
    const { data, error } = await supabase
      .from('food_log')
      .select(`
        id,
        food_name,
        calories,
        protein,
        carbs,
        fat,
        fiber,
        sugar,
        sodium,
        serving_size,
        serving_weight_grams,
        meal_type,
        date,
        source,
        logged_at,
        created_at
      `)
      .eq('user_id', user.id)
      .gte('date', dateRange.start)
      .lte('date', dateRange.end)
      .order('logged_at', { ascending: true });

    if (error) throw error;
    return data || [];
  };

  const generateCSV = (data: any[]) => {
    const headers = [
      'Date',
      'Time',
      'Food Name',
      'Meal Type',
      'Calories',
      'Protein (g)',
      'Carbs (g)',
      'Fat (g)',
      'Fiber (g)',
      'Sugar (g)',
      'Sodium (mg)',
      'Serving Size',
      'Serving Weight (g)',
      'Source',
    ];

    const rows = data.map(item => [
      item.date,
      new Date(item.logged_at).toLocaleTimeString('en-US', { hour12: false }),
      `"${item.food_name.replace(/"/g, '""')}"`, // Escape quotes
      item.meal_type,
      item.calories || 0,
      item.protein || 0,
      item.carbs || 0,
      item.fat || 0,
      item.fiber || 0,
      item.sugar || 0,
      item.sodium || 0,
      `"${item.serving_size || ''}"`,
      item.serving_weight_grams || 0,
      item.source,
    ]);

    return [headers, ...rows].map(row => row.join(',')).join('\n');
  };

  const generateJSON = (data: any[]) => {
    const exportData = {
      export_date: new Date().toISOString(),
      date_range: {
        start: getDateRange(selectedRange).start,
        end: getDateRange(selectedRange).end,
        range_type: selectedRange,
      },
      user_id: user?.id,
      total_entries: data.length,
      food_log: data.map(item => ({
        date: item.date,
        logged_at: item.logged_at,
        food_name: item.food_name,
        meal_type: item.meal_type,
        nutrition: {
          calories: item.calories || 0,
          protein: item.protein || 0,
          carbs: item.carbs || 0,
          fat: item.fat || 0,
          fiber: item.fiber || 0,
          sugar: item.sugar || 0,
          sodium: item.sodium || 0,
        },
        serving: {
          size: item.serving_size,
          weight_grams: item.serving_weight_grams || 0,
        },
        source: item.source,
      })),
      summary: generateSummary(data),
    };

    return JSON.stringify(exportData, null, 2);
  };

  const generateSummary = (data: any[]) => {
    const totalCalories = data.reduce((sum, item) => sum + (item.calories || 0), 0);
    const totalProtein = data.reduce((sum, item) => sum + (item.protein || 0), 0);
    const totalCarbs = data.reduce((sum, item) => sum + (item.carbs || 0), 0);
    const totalFat = data.reduce((sum, item) => sum + (item.fat || 0), 0);

    const mealTypeCounts = data.reduce((acc, item) => {
      acc[item.meal_type] = (acc[item.meal_type] || 0) + 1;
      return acc;
    }, {} as { [key: string]: number });

    const uniqueDays = new Set(data.map(item => item.date)).size;

    return {
      total_entries: data.length,
      unique_days: uniqueDays,
      avg_entries_per_day: uniqueDays > 0 ? Math.round(data.length / uniqueDays * 10) / 10 : 0,
      totals: {
        calories: Math.round(totalCalories),
        protein: Math.round(totalProtein * 10) / 10,
        carbs: Math.round(totalCarbs * 10) / 10,
        fat: Math.round(totalFat * 10) / 10,
      },
      averages_per_day: {
        calories: uniqueDays > 0 ? Math.round(totalCalories / uniqueDays) : 0,
        protein: uniqueDays > 0 ? Math.round(totalProtein / uniqueDays * 10) / 10 : 0,
        carbs: uniqueDays > 0 ? Math.round(totalCarbs / uniqueDays * 10) / 10 : 0,
        fat: uniqueDays > 0 ? Math.round(totalFat / uniqueDays * 10) / 10 : 0,
      },
      meal_type_distribution: mealTypeCounts,
    };
  };

  const handleExport = async () => {
    if (!user) {
      Alert.alert('Error', 'You must be logged in to export data.');
      return;
    }

    setExporting(true);

    try {
      // Fetch the food log data
      const data = await fetchFoodLogData();

      if (data.length === 0) {
        Alert.alert(
          'No Data Found',
          'No food log entries found for the selected date range.'
        );
        return;
      }

      // Generate the export content
      let content: string;
      let filename: string;
      let mimeType: string;

      if (selectedFormat === 'csv') {
        content = generateCSV(data);
        filename = `herculix-food-log-${selectedRange}-${new Date().toISOString().split('T')[0]}.csv`;
        mimeType = 'text/csv';
      } else {
        content = generateJSON(data);
        filename = `herculix-food-log-${selectedRange}-${new Date().toISOString().split('T')[0]}.json`;
        mimeType = 'application/json';
      }

      // Create the file
      const fileUri = FileSystem.documentDirectory + filename;
      await FileSystem.writeAsStringAsync(fileUri, content);

      // Share the file
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(fileUri, {
          mimeType,
          dialogTitle: `Share Your Nutrition Data (${data.length} entries)`,
          UTI: selectedFormat === 'csv' ? 'public.comma-separated-values-text' : 'public.json',
        });
      } else {
        // Fallback to system share
        await Share.share({
          url: fileUri,
          title: 'Herculix Nutrition Data Export',
          message: `Your nutrition data export (${data.length} entries)`,
        });
      }

      Alert.alert(
        'Export Successful',
        `Successfully exported ${data.length} food log entries as ${selectedFormat.toUpperCase()}.`,
        [
          { text: 'Done', onPress: onClose }
        ]
      );

    } catch (error) {
      console.error('Export error:', error);
      Alert.alert(
        'Export Failed',
        'There was an error exporting your data. Please try again.'
      );
    } finally {
      setExporting(false);
    }
  };

  const renderFormatOption = (option: typeof exportOptions[0]) => (
    <TouchableOpacity
      key={option.id}
      style={[
        styles.optionCard,
        selectedFormat === option.id && styles.selectedOptionCard
      ]}
      onPress={() => setSelectedFormat(option.id)}
    >
      <View style={styles.optionHeader}>
        <Ionicons
          name={option.icon as any}
          size={24}
          color={selectedFormat === option.id ? HerculixColors.primary.ocean : HerculixColors.secondary.silver}
        />
        <Text style={[
          styles.optionLabel,
          selectedFormat === option.id && styles.selectedOptionLabel
        ]}>
          {option.label}
        </Text>
        {selectedFormat === option.id && (
          <Ionicons name="checkmark-circle" size={20} color={HerculixColors.primary.ocean} />
        )}
      </View>
      <Text style={styles.optionDescription}>{option.description}</Text>
    </TouchableOpacity>
  );

  const renderDateRangeOption = (option: typeof dateRanges[0]) => (
    <TouchableOpacity
      key={option.id}
      style={[
        styles.optionCard,
        selectedRange === option.id && styles.selectedOptionCard
      ]}
      onPress={() => setSelectedRange(option.id)}
    >
      <View style={styles.optionHeader}>
        <Text style={[
          styles.optionLabel,
          selectedRange === option.id && styles.selectedOptionLabel
        ]}>
          {option.label}
        </Text>
        {selectedRange === option.id && (
          <Ionicons name="checkmark-circle" size={20} color={HerculixColors.primary.ocean} />
        )}
      </View>
      <Text style={styles.optionDescription}>{option.description}</Text>
    </TouchableOpacity>
  );

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <SafeAreaView style={styles.container}>
        <LinearGradient
          colors={['#0a0a0a', '#1a1a1a']}
          style={styles.gradientContainer}
        >
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color={HerculixColors.light.snow} />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Export Data</Text>
            <View style={styles.placeholder} />
          </View>

          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            {/* Export Format Section */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Export Format</Text>
              <Text style={styles.sectionDescription}>
                Choose the format for your exported data
              </Text>
              {exportOptions.map(renderFormatOption)}
            </View>

            {/* Date Range Section */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Date Range</Text>
              <Text style={styles.sectionDescription}>
                Select the time period for your data export
              </Text>
              {dateRanges.map(renderDateRangeOption)}
            </View>

            {/* Export Info */}
            <View style={styles.infoSection}>
              <Ionicons name="information-circle" size={24} color={HerculixColors.primary.ocean} />
              <View style={styles.infoContent}>
                <Text style={styles.infoTitle}>What's Included</Text>
                <Text style={styles.infoText}>
                  • All food entries with complete nutrition data{'\n'}
                  • Meal types and timing information{'\n'}
                  • Serving sizes and weights{'\n'}
                  • Data sources (manual, AI coach, etc.){'\n'}
                  • Summary statistics and trends
                </Text>
              </View>
            </View>

            {/* Privacy Notice */}
            <View style={styles.privacySection}>
              <Ionicons name="shield-checkmark" size={20} color={HerculixColors.accent.coral} />
              <Text style={styles.privacyText}>
                Your data is exported securely and contains only your personal nutrition information. 
                We recommend keeping your exported files private.
              </Text>
            </View>
          </ScrollView>

          {/* Export Button */}
          <View style={styles.buttonContainer}>
            <TouchableOpacity
              style={[styles.exportButton, exporting && styles.disabledButton]}
              onPress={handleExport}
              disabled={exporting}
            >
              {exporting ? (
                <>
                  <ActivityIndicator size="small" color={HerculixColors.light.snow} />
                  <Text style={styles.exportButtonText}>Exporting...</Text>
                </>
              ) : (
                <>
                  <Ionicons name="download" size={20} color={HerculixColors.light.snow} />
                  <Text style={styles.exportButtonText}>
                    Export {selectedFormat.toUpperCase()}
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </LinearGradient>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  gradientContainer: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: HerculixColors.opacity.white10,
  },
  closeButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: HerculixColors.light.snow,
    fontFamily: 'monospace',
  },
  placeholder: {
    width: 40,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  section: {
    marginTop: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: HerculixColors.light.snow,
    marginBottom: 8,
    fontFamily: 'monospace',
  },
  sectionDescription: {
    fontSize: 14,
    color: HerculixColors.secondary.silver,
    marginBottom: 16,
    fontFamily: 'monospace',
    lineHeight: 20,
  },
  optionCard: {
    backgroundColor: HerculixColors.dark.charcoal,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  selectedOptionCard: {
    borderColor: HerculixColors.primary.ocean,
    backgroundColor: HerculixColors.opacity.ocean10,
  },
  optionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  optionLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: HerculixColors.light.snow,
    marginLeft: 12,
    flex: 1,
    fontFamily: 'monospace',
  },
  selectedOptionLabel: {
    color: HerculixColors.primary.ocean,
  },
  optionDescription: {
    fontSize: 14,
    color: HerculixColors.secondary.silver,
    marginLeft: 36,
    fontFamily: 'monospace',
  },
  infoSection: {
    flexDirection: 'row',
    backgroundColor: HerculixColors.dark.charcoal,
    borderRadius: 16,
    padding: 20,
    marginTop: 32,
    alignItems: 'flex-start',
  },
  infoContent: {
    flex: 1,
    marginLeft: 16,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: HerculixColors.light.snow,
    marginBottom: 8,
    fontFamily: 'monospace',
  },
  infoText: {
    fontSize: 14,
    color: HerculixColors.secondary.silver,
    lineHeight: 20,
    fontFamily: 'monospace',
  },
  privacySection: {
    flexDirection: 'row',
    backgroundColor: HerculixColors.opacity.coral10,
    borderRadius: 12,
    padding: 16,
    marginTop: 16,
    alignItems: 'flex-start',
  },
  privacyText: {
    fontSize: 12,
    color: HerculixColors.secondary.silver,
    marginLeft: 12,
    flex: 1,
    lineHeight: 18,
    fontFamily: 'monospace',
  },
  buttonContainer: {
    padding: 20,
    paddingBottom: 40,
  },
  exportButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: HerculixColors.primary.ocean,
    borderRadius: 16,
    paddingVertical: 16,
    paddingHorizontal: 24,
  },
  disabledButton: {
    opacity: 0.6,
  },
  exportButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: HerculixColors.light.snow,
    marginLeft: 8,
    fontFamily: 'monospace',
  },
}); 