import React from 'react';
import { View, Text, StyleSheet, Animated, FlatList, NativeScrollEvent, NativeSyntheticEvent } from 'react-native';

interface VerticalPickerProps {
  values: string[];
  index: number;
  onChange: (i: number) => void;
}

export const VerticalPicker: React.FC<VerticalPickerProps> = ({ values, index, onChange }) => {
  const ITEM_HEIGHT = 44;
  const VISIBLE_COUNT = 3;
  const CONTAINER_HEIGHT = ITEM_HEIGHT * VISIBLE_COUNT;
  const [currentIndex, setCurrentIndex] = React.useState(index);
  const listRef = React.useRef<FlatList<string>>(null);

  React.useEffect(() => {
    setCurrentIndex(index);
    requestAnimationFrame(() => {
      listRef.current?.scrollToOffset({ offset: index * ITEM_HEIGHT, animated: true });
    });
  }, [index]);

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const offset = e.nativeEvent.contentOffset.y;
    const i = Math.round(offset / ITEM_HEIGHT);
    if (i !== currentIndex) setCurrentIndex(i);
  };

  const onMomentumEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const offset = e.nativeEvent.contentOffset.y;
    const i = Math.round(offset / ITEM_HEIGHT);
    const clamped = Math.max(0, Math.min(values.length - 1, i));
    if (clamped !== currentIndex) setCurrentIndex(clamped);
    onChange(clamped);
  };

  const getStyle = (i: number) => {
    const isSelected = i === currentIndex;
    return {
      fontSize: isSelected ? 34 : 26,
      fontWeight: isSelected ? '900' as const : '700' as const,
      color: isSelected ? '#000000' : '#CBD5E1',
      opacity: isSelected ? 1 : 0.6,
    };
  };

  return (
    <View style={[styles.container, { height: CONTAINER_HEIGHT }] }>
      <FlatList
        ref={listRef}
        data={values}
        keyExtractor={(item, i) => `${item}-${i}`}
        renderItem={({ item, index: i }) => (
          <View style={styles.row}>
            <Text style={[styles.value, getStyle(i)]}>{item}</Text>
          </View>
        )}
        showsVerticalScrollIndicator={false}
        snapToInterval={ITEM_HEIGHT}
        decelerationRate="fast"
        onScroll={onScroll}
        onMomentumScrollEnd={onMomentumEnd}
        scrollEventThrottle={16}
        contentContainerStyle={{
          paddingTop: CONTAINER_HEIGHT / 2 - ITEM_HEIGHT / 2,
          paddingBottom: CONTAINER_HEIGHT / 2 - ITEM_HEIGHT / 2,
        }}
        getItemLayout={(_, i) => ({ length: ITEM_HEIGHT, offset: ITEM_HEIGHT * i, index: i })}
      />
      <View pointerEvents="none" style={styles.centerMask} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    height: 44 * 3,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: {
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  value: {
    fontSize: 26,
    color: '#CBD5E1',
    fontWeight: '700',
  },
  centerMask: {
    position: 'absolute',
    top: '50%',
    marginTop: -22,
    height: 44,
    left: 0,
    right: 0,
    borderTopWidth: 0,
    borderBottomWidth: 0,
  },
});

export default VerticalPicker;


