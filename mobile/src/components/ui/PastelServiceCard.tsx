import React, { useRef } from 'react';
import { View, Text, StyleSheet, Pressable, Animated } from 'react-native';
import { ArrowRight } from 'lucide-react-native';

export interface PastelServiceCardProps {
  id: string;
  tag: string;
  title: string;
  prompt: string;
  meta: string;
  btnText: string;
  bg: string;
  icon?: React.ReactNode;
  onPress: () => void;
}

export function PastelServiceCard({
  tag,
  title,
  prompt,
  meta,
  btnText,
  bg,
  icon,
  onPress,
}: PastelServiceCardProps) {
  const scale = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.spring(scale, {
      toValue: 0.965,
      friction: 8,
      tension: 100,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scale, {
      toValue: 1,
      friction: 6,
      tension: 60,
      useNativeDriver: true,
    }).start();
  };

  return (
    <Animated.View style={[{ transform: [{ scale }] }, styles.container]}>
      <Pressable
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        style={[styles.card, { backgroundColor: bg }]}
      >
        <View style={styles.topRow}>
          <View style={styles.tagBadge}>
            <Text style={styles.tagText}>{tag.toUpperCase()}</Text>
          </View>
          {icon && <View style={styles.iconWrap}>{icon}</View>}
        </View>

        <Text style={styles.cardTitle}>{title}</Text>
        <Text style={styles.cardPrompt} numberOfLines={2}>
          {prompt}
        </Text>

        <View style={styles.bottomRow}>
          <Text style={styles.metaText} numberOfLines={1}>
            {meta}
          </Text>
          <View style={styles.actionBtn}>
            <Text style={styles.actionBtnText}>{btnText}</Text>
            <ArrowRight size={12} color="#FFFFFF" strokeWidth={2.5} />
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '48%',
    marginBottom: 12,
  },
  card: {
    borderRadius: 22,
    padding: 14,
    minHeight: 180,
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  tagBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.75)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  tagText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#1F2937',
    letterSpacing: 0.5,
  },
  iconWrap: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.65)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#111827',
    marginBottom: 4,
    letterSpacing: -0.2,
  },
  cardPrompt: {
    fontSize: 12,
    color: '#374151',
    lineHeight: 16,
    flex: 1,
    marginBottom: 10,
    fontWeight: '500',
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 'auto',
    gap: 6,
  },
  metaText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#374151',
    flex: 1,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#111827',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
  },
  actionBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
