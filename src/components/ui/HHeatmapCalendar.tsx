import React, { useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { Theme } from '../../theme';

interface HeatmapData {
  [date: string]: {
    value: number; // 0-100 intensity
    data?: any; // Additional data
  };
}

interface HHeatmapCalendarProps {
  data: HeatmapData;
  startDate?: Date;
  endDate?: Date;
  onDayPress?: (date: string, data: any) => void;
  colorScale?: string[];
  showMonthLabels?: boolean;
  showDayLabels?: boolean;
}

const DEFAULT_COLOR_SCALE = [
  Theme.colors.neutral[100], // 0% - No activity
  '#D1FAE5', // 1-25% - Light green
  '#6EE7B7', // 26-50% - Medium green
  '#10B981', // 51-75% - Green
  '#059669', // 76-100% - Dark green
];

const DAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const HHeatmapCalendar: React.FC<HHeatmapCalendarProps> = ({
  data,
  startDate = new Date(new Date().setFullYear(new Date().getFullYear() - 1)),
  endDate = new Date(),
  onDayPress,
  colorScale = DEFAULT_COLOR_SCALE,
  showMonthLabels = true,
  showDayLabels = true,
}) => {
  const weeks = useMemo(() => {
    const result: Array<Array<{ date: string; value: number; data?: any }>> = [];
    const currentDate = new Date(startDate);
    currentDate.setDate(currentDate.getDate() - currentDate.getDay()); // Start from Sunday

    let currentWeek: Array<{ date: string; value: number; data?: any }> = [];

    while (currentDate <= endDate) {
      const dateStr = currentDate.toISOString().split('T')[0];
      const dayData = data[dateStr];
      
      currentWeek.push({
        date: dateStr,
        value: dayData?.value || 0,
        data: dayData?.data,
      });

      if (currentWeek.length === 7) {
        result.push(currentWeek);
        currentWeek = [];
      }

      currentDate.setDate(currentDate.getDate() + 1);
    }

    if (currentWeek.length > 0) {
      result.push(currentWeek);
    }

    return result;
  }, [data, startDate, endDate]);

  const monthPositions = useMemo(() => {
    const positions: Array<{ month: string; position: number }> = [];
    let lastMonth = -1;

    weeks.forEach((week, weekIndex) => {
      week.forEach((day) => {
        const date = new Date(day.date);
        const month = date.getMonth();
        
        if (month !== lastMonth) {
          positions.push({
            month: MONTHS[month],
            position: weekIndex,
          });
          lastMonth = month;
        }
      });
    });

    return positions;
  }, [weeks]);

  const getColor = (value: number) => {
    if (value === 0) return colorScale[0];
    if (value <= 25) return colorScale[1];
    if (value <= 50) return colorScale[2];
    if (value <= 75) return colorScale[3];
    return colorScale[4];
  };

  return (
    <View style={styles.container}>
      {showDayLabels && (
        <View style={styles.dayLabels}>
          {DAYS.map((day, index) => (
            <Text key={index} style={styles.dayLabel}>
              {day}
            </Text>
          ))}
        </View>
      )}

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.scrollView}
      >
        <View>
          {showMonthLabels && (
            <View style={styles.monthLabels}>
              {monthPositions.map((pos, index) => (
                <Text
                  key={index}
                  style={[
                    styles.monthLabel,
                    { left: pos.position * 15 + (pos.position > 0 ? 5 : 0) },
                  ]}
                >
                  {pos.month}
                </Text>
              ))}
            </View>
          )}

          <View style={styles.weeksContainer}>
            {weeks.map((week, weekIndex) => (
              <View key={weekIndex} style={styles.week}>
                {week.map((day, dayIndex) => {
                  const isToday = day.date === new Date().toISOString().split('T')[0];
                  
                  return (
                    <TouchableOpacity
                      key={dayIndex}
                      style={[
                        styles.day,
                        isToday && styles.todayBorder,
                        { backgroundColor: getColor(day.value) },
                      ]}
                      onPress={() => onDayPress?.(day.date, day.data)}
                      activeOpacity={0.7}
                    />
                  );
                })}
              </View>
            ))}
          </View>
        </View>
      </ScrollView>

      {/* Legend */}
      <View style={styles.legend}>
        <Text style={styles.legendLabel}>Less</Text>
        {colorScale.map((color, index) => (
          <View
            key={index}
            style={[styles.legendItem, { backgroundColor: color }]}
          />
        ))}
        <Text style={styles.legendLabel}>More</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingVertical: Theme.spacing.md,
  },
  dayLabels: {
    flexDirection: 'column',
    position: 'absolute',
    left: 0,
    top: Theme.spacing.md + 20,
    zIndex: 1,
  },
  dayLabel: {
    ...Theme.typography.caption.small,
    color: Theme.colors.text.tertiary,
    width: 12,
    height: 12,
    marginBottom: 3,
    textAlign: 'center',
  },
  scrollView: {
    marginLeft: 20,
  },
  monthLabels: {
    height: 20,
    position: 'relative',
  },
  monthLabel: {
    ...Theme.typography.caption.small,
    color: Theme.colors.text.secondary,
    position: 'absolute',
    top: 0,
  },
  weeksContainer: {
    flexDirection: 'row',
  },
  week: {
    flexDirection: 'column',
    marginRight: 3,
  },
  day: {
    width: 12,
    height: 12,
    marginBottom: 3,
    borderRadius: 2,
  },
  todayBorder: {
    borderWidth: 1,
    borderColor: Theme.colors.text.primary,
  },
  legend: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginTop: Theme.spacing.md,
    gap: Theme.spacing.xxs,
  },
  legendLabel: {
    ...Theme.typography.caption.small,
    color: Theme.colors.text.tertiary,
    marginHorizontal: Theme.spacing.xs,
  },
  legendItem: {
    width: 12,
    height: 12,
    borderRadius: 2,
  },
});

export default HHeatmapCalendar;