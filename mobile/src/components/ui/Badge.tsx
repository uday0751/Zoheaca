import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { colors, radii } from '../../theme/colors';

type BadgeVariant =
  | 'primary'
  | 'success'
  | 'warning'
  | 'destructive'
  | 'info'
  | 'neutral';

interface BadgeProps {
  label: string;
  variant?: BadgeVariant;
  style?: ViewStyle;
}

export const Badge: React.FC<BadgeProps> = ({
  label,
  variant = 'primary',
  style,
}) => {
  const getBadgeStyle = () => {
    switch (variant) {
      case 'success':
        return { bg: colors.successLight, text: colors.success, border: 'rgba(22, 163, 74, 0.3)' };
      case 'warning':
        return { bg: colors.warningLight, text: '#D97706', border: 'rgba(245, 158, 11, 0.3)' };
      case 'destructive':
        return { bg: colors.destructiveLight, text: colors.destructive, border: 'rgba(239, 68, 68, 0.3)' };
      case 'info':
        return { bg: colors.infoLight, text: colors.info, border: 'rgba(14, 165, 233, 0.3)' };
      case 'neutral':
        return { bg: colors.surface, text: colors.mutedForeground, border: colors.border };
      case 'primary':
      default:
        return { bg: colors.primaryLight, text: colors.primary, border: 'rgba(22, 163, 74, 0.2)' };
    }
  };

  const current = getBadgeStyle();

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: current.bg,
          borderColor: current.border,
        },
        style,
      ]}
    >
      <Text style={[styles.text, { color: current.text }]}>{label}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.full,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  text: {
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
});
