import React from 'react';
import { StyleSheet, Text } from 'react-native';
import type { TextProps } from 'react-native';

export default function ScreenTitle({ style, ...props }: TextProps) {
  return <Text accessibilityRole="header" {...props} style={[styles.title, style]} />;
}

const styles = StyleSheet.create({
  title: { fontSize: 28, fontWeight: '800', color: '#1E1B4B', lineHeight: 34 },
});
