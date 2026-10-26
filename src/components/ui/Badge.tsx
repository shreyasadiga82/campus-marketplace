import React from 'react';
import { View, Text, StyleSheet, ViewStyle, TextStyle } from 'react-native';

interface BadgeProps {
  label: string;
  variant?: 'primary' | 'success' | 'warning' | 'danger' | 'neutral' | 'ai';
  size?: 'sm' | 'md';
  style?: ViewStyle;
  textStyle?: TextStyle;
  icon?: React.ReactNode;
}

export const Badge: React.FC<BadgeProps> = ({
  label,
  variant = 'neutral',
  size = 'sm',
  style,
  textStyle,
  icon,
}) => {
  const getContainerColor = () => {
    switch (variant) {
      case 'primary':
        return { backgroundColor: '#EFF6FF', borderColor: '#BFDBFE' };
      case 'success':
        return { backgroundColor: '#ECFDF5', borderColor: '#A7F3D0' };
      case 'warning':
        return { backgroundColor: '#FFFBEB', borderColor: '#FDE68A' };
      case 'danger':
        return { backgroundColor: '#FEF2F2', borderColor: '#FECACA' };
      case 'ai':
        return { backgroundColor: '#FAF5FF', borderColor: '#E9D5FF' };
      default:
        return { backgroundColor: '#F3F4F6', borderColor: '#E5E7EB' };
    }
  };

  const getTextColor = () => {
    switch (variant) {
      case 'primary':
        return { color: '#1D4ED8' };
      case 'success':
        return { color: '#047857' };
      case 'warning':
        return { color: '#B45309' };
      case 'danger':
        return { color: '#B91C1C' };
      case 'ai':
        return { color: '#7E22CE' };
      default:
        return { color: '#4B5563' };
    }
  };

  return (
    <View
      style={[
        styles.badge,
        getContainerColor(),
        size === 'sm' ? styles.smBadge : styles.mdBadge,
        style,
      ]}>
      {icon && <View style={styles.icon}>{icon}</View>}
      <Text style={[styles.text, getTextColor(), size === 'sm' ? styles.smText : styles.mdText, textStyle]}>
        {label}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 6,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  smBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2.5,
  },
  mdBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  icon: {
    marginRight: 4,
  },
  text: {
    fontWeight: '600',
  },
  smText: {
    fontSize: 11,
  },
  mdText: {
    fontSize: 13,
  },
});
