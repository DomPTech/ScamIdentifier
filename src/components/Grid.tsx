import React, { useState } from 'react';
import { StyleSheet, View, ViewProps } from 'react-native';

type GridItemInfo<T> = {
  item: T;
  index: number;
}

// If you're confused on how to use the first few props, check FlatList docs
export interface GridProps<T> extends ViewProps {
  data: readonly T[] | null | undefined;
  renderItem: (info: GridItemInfo<T>) => React.ReactNode;
  keyExtractor?: (item: T, index: number) => string;
  itemWidth: number;
  gap?: number;
}

export default function Grid<T>({
  data,
  renderItem,
  keyExtractor = defaultKeyExtractor,
  itemWidth,
  gap = 10,
  style,
}: GridProps<T>) {
  const [width, setWidth] = useState(0);
  const columns = Math.max(1, Math.floor((width + gap) / (itemWidth + gap)));
  const rowWidth = columns * (itemWidth + gap) - gap;

  return (
    <View style={[styles.stretch, style]}>
      {/* measures the whole inner space accounting for padding */}
      <View style={styles.stretch} onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
        {width > 0 && (
          <View style={[styles.grid, { gap, width: rowWidth }]}>
            {/* render each item */}
            {data?.map((item, index) => (
              <View key={keyExtractor(item, index)} style={[styles.cell, { width: itemWidth }]}>
                {renderItem({ item, index })}
              </View>
            ))}
          </View>
        )}
      </View>
    </View>
  );
}

// default key extractor that checks for key, id, then index
function defaultKeyExtractor(item: unknown, index: number): string {
  // Treat object like it has a key or id
  const { key, id } = (item ?? {}) as { key?: React.Key; id?: React.Key };
  return String(key ?? id ?? index);
}

const styles = StyleSheet.create({
  stretch: {
    alignSelf: 'stretch',
    minWidth: 0,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignSelf: 'center',
    maxWidth: '100%',
  },
  cell: {
    flexShrink: 1,
    minWidth: 0,
  },
});