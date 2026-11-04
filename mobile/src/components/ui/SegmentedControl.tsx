import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ViewStyle } from 'react-native';
import { colors, radii } from '../../theme/colors';

export interface SegmentOption<T extends string = string> {
  key: T;
  label: string;
  count?: number;
  badgeTone?: 'default' | 'primary' | 'destructive';
}

interface SegmentedControlProps<T extends string = string> {
  options: SegmentOption<T>[];
  selectedKey: T;
  onChange: (key: T) => void;
  style?: ViewStyle;
}

export function SegmentedControl<T extends string = string>({
  options,
  selectedKey,
  onChange,
  style,
}: SegmentedControlProps<T>) {
  return (
    <View style={[styles.container, style]}>
      {options.map((opt) => {
        const isSelected = opt.key === selectedKey;
        return (
          <TouchableOpacity
            key={opt.key}
            activeOpacity={0.8}
            onPress={() => onChange(opt.key)}
            style={[styles.segment, isSelected && styles.selectedSegment]}
          >
            <Text style={[styles.label, isSelected && styles.selectedLabel]}>
              {opt.label}
            </Text>
            {opt.count !== undefined && (
              <View
                style={[
                  styles.countBadge,
                  isSelected ? styles.selectedCountBadge : styles.unselectedCountBadge,
                ]}
              >
                <Text
                  style={[
                    styles.countText,
                    isSelected ? styles.selectedCountText : styles.unselectedCountText,
                  ]}
                >
                  {opt.count}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9', // slate-100
    borderRadius: radii.md,
    padding: 3,
  },
  segment: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderRadius: radii.sm + 2,
    gap: 6,
  },
  selectedSegment: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
    elevation: 2,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.mutedForeground,
  },
  selectedLabel: {
    color: colors.foreground,
    fontWeight: '700',
  },
  countBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: radii.full,
    minWidth: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedCountBadge: {
    backgroundColor: colors.primaryLight,
  },
  unselectedCountBadge: {
    backgroundColor: '#E2E8F0',
  },
  countText: {
    fontSize: 11,
    fontWeight: '700',
  },
  selectedCountText: {
    color: colors.primary,
  },
  unselectedCountText: {
    color: colors.mutedForeground,
  },
});
