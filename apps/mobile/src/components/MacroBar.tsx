import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

type Props = {
  label: string;
  value: number;
  goal?: number;
  color: string;
  unit?: string;
};

export default function MacroBar({ label, value, goal, color, unit = '' }: Props) {
  const pct = goal ? Math.min(1, value / goal) : 0;
  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.value}>{value}{unit}{goal ? ` / ${goal}${unit}` : ''}</Text>
      </View>
      <View style={styles.barBg}>
        <View style={[styles.barFg, { width: `${pct * 100}%`, backgroundColor: color }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginVertical: 8 },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  label: { fontWeight: '600', fontSize: 16 },
  value: { fontVariant: ['tabular-nums'] },
  barBg: { height: 10, backgroundColor: '#eee', borderRadius: 8, overflow: 'hidden' },
  barFg: { height: 10 }
});

