import React from 'react';
import { View, Text, StyleSheet, Image, FlatList, TextInput, Button, Alert } from 'react-native';
import { saveMeal } from '../lib/api';

export default function ConfirmScreen({ route, navigation }: any) {
  const { photoUrl, suggestion } = route.params as any;
  const [items, setItems] = React.useState<any[]>(suggestion.items || []);

  const totals = React.useMemo(() => {
    return items.reduce((acc, it) => {
      const f = it.grams / 100;
      acc.kcal += Math.round(it.per100g.kcal * f);
      acc.protein += it.per100g.protein * f;
      acc.carbs += it.per100g.carbs * f;
      acc.fat += it.per100g.fat * f;
      return acc;
    }, { kcal: 0, protein: 0, carbs: 0, fat: 0 });
  }, [items]);

  const updateGrams = (index: number, grams: number) => {
    const next = [...items];
    next[index] = { ...next[index], grams };
    setItems(next);
  };

  const onSave = async () => {
    try {
      await saveMeal({ takenAt: new Date().toISOString(), photoUrl, items, confidence: suggestion.confidence || 0.7 });
      Alert.alert('Saved', 'Meal saved');
      navigation.popToTop();
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Failed to save meal');
    }
  };

  return (
    <View style={styles.container}>
      {photoUrl ? (
        <Image source={{ uri: `${photoUrl.startsWith('http') ? photoUrl : 'http://localhost:4000' + photoUrl}` }} style={styles.img} />
      ) : null}
      <FlatList
        data={items}
        keyExtractor={(_, i) => String(i)}
        renderItem={({ item, index }) => (
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{item.name}</Text>
              <Text style={styles.meta}>per 100g: {item.per100g.kcal} kcal, P {item.per100g.protein}g C {item.per100g.carbs}g F {item.per100g.fat}g</Text>
            </View>
            <View style={{ width: 90 }}>
              <TextInput
                keyboardType="numeric"
                value={String(item.grams)}
                onChangeText={(t) => updateGrams(index, Math.max(0, parseInt(t || '0', 10)))}
                style={styles.input}
              />
              <Text style={styles.meta}>grams</Text>
            </View>
          </View>
        )}
      />
      <View style={styles.summary}>
        <Text style={styles.sumText}>Total: {Math.round(totals.kcal)} kcal — P {Math.round(totals.protein)}g C {Math.round(totals.carbs)}g F {Math.round(totals.fat)}g</Text>
        <Button title="Save Meal" onPress={onSave} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  img: { width: '100%', height: 220 },
  row: { flexDirection: 'row', alignItems: 'center', padding: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: '#ddd' },
  name: { fontWeight: '600', fontSize: 16 },
  meta: { color: '#666', fontSize: 12 },
  input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 6, padding: 6, textAlign: 'right' },
  summary: { padding: 12, borderTopWidth: StyleSheet.hairlineWidth, borderColor: '#ddd' },
  sumText: { marginBottom: 8, fontWeight: '600' }
});
