import React, { useState } from 'react';
import { View, Text, Image, StyleSheet, ViewStyle, TextStyle } from 'react-native';
import { colors, radii } from '../../theme/colors';

interface AvatarProps {
  name?: string;
  source?: { uri: string } | null;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  style?: ViewStyle;
}

const BG_COLORS = [
  '#059669', // Emerald
  '#0284C7', // Sky
  '#7C3AED', // Violet
  '#D97706', // Amber
  '#DC2626', // Red
  '#2563EB', // Blue
  '#0D9488', // Teal
  '#DB2777', // Pink
];

function getBgColor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % BG_COLORS.length;
  return BG_COLORS[index];
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export const Avatar: React.FC<AvatarProps> = ({
  name = 'User',
  source,
  size = 'md',
  style,
}) => {
  const [imageError, setImageError] = useState(false);

  const dim = size === 'sm' ? 32 : size === 'lg' ? 52 : size === 'xl' ? 68 : 42;
  const fontSize = size === 'sm' ? 12 : size === 'lg' ? 18 : size === 'xl' ? 24 : 15;

  const initials = getInitials(name);
  const bgColor = getBgColor(name);

  if (source?.uri && !imageError) {
    return (
      <Image
        source={source}
        onError={() => setImageError(true)}
        style={[
          styles.image,
          { width: dim, height: dim, borderRadius: dim / 2 },
          style as any,
        ]}
      />
    );
  }

  return (
    <View
      style={[
        styles.container,
        {
          width: dim,
          height: dim,
          borderRadius: dim / 2,
          backgroundColor: bgColor,
        },
        style,
      ]}
    >
      <Text style={[styles.initials, { fontSize }]}>{initials}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
    elevation: 1,
  },
  image: {
    backgroundColor: colors.surface,
  },
  initials: {
    color: '#FFFFFF',
    fontWeight: '700',
    letterSpacing: 0.5,
  },
});
