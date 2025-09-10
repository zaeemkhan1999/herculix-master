import React from 'react';
import { StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { Text } from 'react-native';

type HorizontalDatePickerProps = {
  selectedDate: Date;
  onDateSelect: (date: Date) => void;
};

const HorizontalDatePicker = ({ selectedDate, onDateSelect }: HorizontalDatePickerProps) => {
  const addDays = (date: Date, days: number) => {
    const result = new Date(date);
    result.setDate(result.getDate() + days);
    return result;
  };

  const isSameDay = (date1: Date, date2: Date) => {
    return date1.toDateString() === date2.toDateString();
  };

  const formatDay = (date: Date) => {
    return date.toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase();
  };

  const formatDate = (date: Date, format: string) => {
    if (format === 'd') return date.getDate().toString();
    if (format === 'MMM') return date.toLocaleDateString('en-US', { month: 'short' });
    return date.toLocaleDateString();
  };

  const dates = Array.from({ length: 15 }, (_, i) => addDays(new Date(), i));

  const getDayText = (date: Date) => {
    if (isSameDay(date, new Date())) return 'TODAY';
    if (isSameDay(date, addDays(new Date(), 1))) return 'TOMORROW';
    return formatDay(date);
  };

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.container}
    >
      {dates.map((date, index) => {
        const isSelected = isSameDay(date, selectedDate);
        const dayText = getDayText(date);
        const dayNumber = formatDate(date, 'd');
        const monthName = formatDate(date, 'MMM');

        return (
          <TouchableOpacity
            key={index}
            style={[styles.dateItem, isSelected && styles.dateItemSelected]}
            onPress={() => onDateSelect(date)}
          >
            <Text style={[styles.dayText, isSelected && styles.textSelected]}>
              {dayText}, {monthName} {dayNumber}
            </Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingVertical: 10,
    paddingLeft: 20,
    paddingRight: 10,
  },
  dateItem: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 25,
    marginHorizontal: 5,
    backgroundColor: '#1C1C1E',
    borderWidth: 1,
    borderColor: '#333',
  },
  dateItemSelected: {
    backgroundColor: '#0EA5E9',
    borderColor: '#0EA5E9',
  },
  dayText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  textSelected: {
    color: '#000',
  },
});

export default HorizontalDatePicker; 