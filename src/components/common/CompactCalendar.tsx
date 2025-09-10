import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Theme } from '../../theme';

interface CompactCalendarProps {
  selectedDate: string;
  onDateSelect: (date: string) => void;
}

export default function CompactCalendar({ selectedDate, onDateSelect }: CompactCalendarProps) {
  const [showMonthView, setShowMonthView] = useState(false);
  const [currentMonth, setCurrentMonth] = useState(new Date());

  const today = new Date();
  const selected = new Date(selectedDate);

  // Get quick access dates (today + next 6 days)
  const getQuickDates = () => {
    const dates = [];
    for (let i = 0; i < 7; i++) {
      const date = new Date();
      date.setDate(today.getDate() + i);
      dates.push(date);
    }
    return dates;
  };

  const formatQuickDate = (date: Date) => {
    const day = date.getDate();
    const isToday = date.toDateString() === today.toDateString();
    const isTomorrow = date.getDate() === today.getDate() + 1 && 
                      date.getMonth() === today.getMonth();
    
    if (isToday) return { label: 'Today', day };
    if (isTomorrow) return { label: 'Tomorrow', day };
    
    const weekday = date.toLocaleDateString('en-US', { weekday: 'short' });
    return { label: weekday, day };
  };

  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const startDate = new Date(firstDay);
    
    // Start from Sunday of the week containing the first day
    startDate.setDate(firstDay.getDate() - firstDay.getDay());
    
    const days = [];
    const currentDate = new Date(startDate);
    
    // Generate 6 weeks worth of days
    for (let week = 0; week < 6; week++) {
      for (let day = 0; day < 7; day++) {
        days.push(new Date(currentDate));
        currentDate.setDate(currentDate.getDate() + 1);
      }
    }
    
    return days;
  };

  const isSelectedDate = (date: Date) => {
    return date.toISOString().split('T')[0] === selectedDate;
  };

  const isToday = (date: Date) => {
    return date.toDateString() === today.toDateString();
  };

  const isCurrentMonth = (date: Date) => {
    return date.getMonth() === currentMonth.getMonth() && 
           date.getFullYear() === currentMonth.getFullYear();
  };

  const navigateMonth = (direction: 'prev' | 'next') => {
    const newMonth = new Date(currentMonth);
    newMonth.setMonth(currentMonth.getMonth() + (direction === 'next' ? 1 : -1));
    setCurrentMonth(newMonth);
  };

  const selectDate = (date: Date) => {
    onDateSelect(date.toISOString().split('T')[0]);
    setShowMonthView(false);
  };

  const quickDates = getQuickDates();

  return (
    <View style={styles.container}>
      {/* Current Date Display with Calendar Icon */}
      <TouchableOpacity 
        style={styles.currentDateContainer}
        onPress={() => setShowMonthView(true)}
      >
        <View style={styles.currentDateLeft}>
          <Ionicons name="calendar" size={20} color={Theme.colors.primary[500]} />
          <Text style={styles.currentDateText}>
            {selected.toLocaleDateString('en-US', { 
              weekday: 'short',
              month: 'short', 
              day: 'numeric'
            })}
          </Text>
        </View>
        <Ionicons name="chevron-down" size={16} color={Theme.colors.text.secondary} />
      </TouchableOpacity>

      {/* Quick Date Selection */}
      <View style={styles.quickDatesContainer}>
        {quickDates.map((date, index) => {
          const { label, day } = formatQuickDate(date);
          const isSelected = isSelectedDate(date);
          const dateString = date.toISOString().split('T')[0];
          
          return (
            <TouchableOpacity
              key={index}
              style={[styles.quickDate, isSelected && styles.selectedQuickDate]}
              onPress={() => onDateSelect(dateString)}
            >
              <Text style={[styles.quickDateLabel, isSelected && styles.selectedText]}>
                {label}
              </Text>
              <Text style={[styles.quickDateDay, isSelected && styles.selectedText]}>
                {day}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Full Calendar Modal */}
      <Modal
        visible={showMonthView}
        transparent
        animationType="fade"
        onRequestClose={() => setShowMonthView(false)}
      >
        <TouchableOpacity 
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowMonthView(false)}
        >
          <View style={styles.calendarModal}>
            {/* Month Header */}
            <View style={styles.monthHeader}>
              <TouchableOpacity onPress={() => navigateMonth('prev')}>
                <Ionicons name="chevron-back" size={24} color={Theme.colors.text.primary} />
              </TouchableOpacity>
              
              <Text style={styles.monthTitle}>
                {currentMonth.toLocaleDateString('en-US', { 
                  month: 'long', 
                  year: 'numeric' 
                })}
              </Text>
              
              <TouchableOpacity onPress={() => navigateMonth('next')}>
                <Ionicons name="chevron-forward" size={24} color={Theme.colors.text.primary} />
              </TouchableOpacity>
            </View>

            {/* Weekday Headers */}
            <View style={styles.weekdayHeader}>
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                <Text key={day} style={styles.weekdayText}>{day}</Text>
              ))}
            </View>

            {/* Calendar Grid */}
            <View style={styles.calendarGrid}>
              {getDaysInMonth(currentMonth).map((date, index) => {
                const isCurrentMonthDay = isCurrentMonth(date);
                const isTodayDate = isToday(date);
                const isSelected = isSelectedDate(date);
                
                return (
                  <TouchableOpacity
                    key={index}
                    style={[
                      styles.calendarDay,
                      isSelected && styles.selectedDay,
                      isTodayDate && !isSelected && styles.todayDay
                    ]}
                    onPress={() => selectDate(date)}
                    disabled={!isCurrentMonthDay}
                  >
                    <Text style={[
                      styles.calendarDayText,
                      !isCurrentMonthDay && styles.otherMonthText,
                      isSelected && styles.selectedDayText,
                      isTodayDate && !isSelected && styles.todayText
                    ]}>
                      {date.getDate()}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: Theme.colors.background.primary,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    marginHorizontal: 16,
    marginVertical: 8,
  },
  currentDateContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  currentDateLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  currentDateText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: Theme.colors.text.primary,
    marginLeft: 8,
  },
  quickDatesContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  quickDate: {
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 4,
    borderRadius: 8,
    minWidth: 42,
  },
  selectedQuickDate: {
    backgroundColor: Theme.colors.primary[500],
  },
  quickDateLabel: {
    fontSize: 10,
    color: Theme.colors.text.secondary,
    fontWeight: '500',
    marginBottom: 2,
  },
  quickDateDay: {
    fontSize: 16,
    color: Theme.colors.text.primary,
    fontWeight: 'bold',
  },
  selectedText: {
    color: Theme.colors.text.primary,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  calendarModal: {
    backgroundColor: Theme.colors.background.primary,
    borderRadius: 16,
    padding: 20,
    margin: 20,
    width: '90%',
    maxWidth: 350,
  },
  monthHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  monthTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Theme.colors.text.primary,
  },
  weekdayHeader: {
    flexDirection: 'row',
    marginBottom: 10,
  },
  weekdayText: {
    flex: 1,
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '600',
    color: Theme.colors.text.secondary,
    paddingVertical: 8,
  },
  calendarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  calendarDay: {
    width: '14.28%',
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
  },
  selectedDay: {
    backgroundColor: Theme.colors.primary[500],
  },
  todayDay: {
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
  },
  calendarDayText: {
    fontSize: 16,
    color: Theme.colors.text.primary,
    fontWeight: '500',
  },
  selectedDayText: {
    color: Theme.colors.text.primary,
    fontWeight: 'bold',
  },
  todayText: {
    color: Theme.colors.primary[500],
    fontWeight: 'bold',
  },
  otherMonthText: {
    color: 'rgba(0, 0, 0, 0.3)',
  },
}); 