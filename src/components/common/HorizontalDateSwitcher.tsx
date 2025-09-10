import React from 'react';
import {
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ViewStyle,
  Platform,
} from 'react-native';
import { Text } from 'react-native';

interface HorizontalDateSwitcherProps {
  selectedDate: string; // format: 'yyyy-MM-dd'
  onDateSelect: (date: string) => void;
  daysOffset?: number[]; // Array of day offsets to show
  containerStyle?: ViewStyle;
}

const HorizontalDateSwitcher: React.FC<HorizontalDateSwitcherProps> = ({
  selectedDate,
  onDateSelect,
  daysOffset = [-2, -1, 0, 1, 2, 3], // default 6 days
  containerStyle,
}) => {
  const styles = createStyles();

  const today = new Date();

  const formatDate = (date: Date, format: string) => {
    if (format === 'd') return date.getDate().toString();
    if (format === 'MMM dd') return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    if (format === 'yyyy-MM-dd') {
      return date.getFullYear() + '-' + 
             String(date.getMonth() + 1).padStart(2, '0') + '-' + 
             String(date.getDate()).padStart(2, '0');
    }
    return date.toLocaleDateString();
  };

  const formatDayLabel = (date: Date, offset: number) => {
    const isToday = offset === 0;
    if (isToday) {
      return `Today, ${formatDate(date, 'MMM dd')}`;
    }
    return formatDate(date, 'd');
  };

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={[styles.container, containerStyle]}
    >
      {daysOffset.map((offset) => {
        const date = new Date(today);
        date.setDate(today.getDate() + offset);
        const dateString = formatDate(date, 'yyyy-MM-dd');
        const isToday = offset === 0;
        const isSelected = dateString === selectedDate;

        return (
          <TouchableOpacity
            key={offset}
            style={[
              styles.dayItem,
              isToday && styles.dayItemToday,
              isSelected && styles.dayItemSelected,
            ]}
            onPress={() => onDateSelect(dateString)}
            activeOpacity={0.7}
          >
            <Text
              style={[
                styles.dayText,
                isToday && styles.dayTextToday,
                isSelected && styles.dayTextSelected,
              ]}
            >
              {formatDayLabel(date, offset)}
            </Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
};

const createStyles = () => StyleSheet.create({
  container: {
    paddingVertical: 12,
  },
  dayItem: {
    minWidth: 38,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 24,
    backgroundColor: '#1C1C1E',
    marginRight: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayItemToday: {
    backgroundColor: '#2C2C2E',
  },
  dayItemSelected: {
    backgroundColor: '#0EA5E9',
  },
  dayText: {
    color: '#8E8E93',
    fontSize: Platform.OS === "ios" ? 16 : 14,
  },
  dayTextToday: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  dayTextSelected: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});

export default HorizontalDateSwitcher; 