import React from 'react';
import { View, StyleSheet, ViewStyle, StyleProp } from 'react-native';
import { colors, radii } from '../../theme/colors';

interface CardProps {
  children: React.ReactNode;
  variant?: 'default' | 'softGreen' | 'outline' | 'glass';
  style?: StyleProp<ViewStyle>;
}

export const Card: React.FC<CardProps> = ({
  children,
  variant = 'default',
  style,
}) => {
  const getVariantStyle = (): ViewStyle => {
    switch (variant) {
      case 'softGreen':
        return {
          backgroundColor: colors.surfaceAlt,
          borderColor: 'rgba(22, 163, 74, 0.2)',
        };
      case 'outline':
        return {
          backgroundColor: 'transparent',
          borderColor: colors.border,
        };
      case 'glass':
        return {
          backgroundColor: 'rgba(255, 255, 255, 0.85)',
          borderColor: 'rgba(226, 232, 240, 0.8)',
        };
      case 'default':
      default:
        return {
          backgroundColor: '#FFFFFF',
          borderColor: colors.border,
        };
    }
  };

  return <View style={[styles.card, getVariantStyle(), style]}>{children}</View>;
};

const styles = StyleSheet.create({
  card: {
    borderRadius: radii.lg,
    borderWidth: 1,
    padding: 16,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
});
