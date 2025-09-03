import React from 'react';
import { View, Text, StyleSheet, Button, RefreshControl, ScrollView } from 'react-native';
import MacroBar from '../components/MacroBar';
import { getDailyTotals } from '../lib/api';

export default function HomeScreen({ navigation }: any) {
  const [loading, setLoading] = React.useState(false);
  const [data, setData] = React.useState<any>();

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await getDailyTotals();
      setData(res);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    load();
  }, [load]);

  return (
    <ScrollView contentContainerStyle={styles.container}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />}>
      <Text style={styles.title}>Today</Text>
      <MacroBar label="Calories" value={Math.round(data?.totals?.kcal || 0)} goal={data?.goals?.kcal} color="#FF8C00" unit=" kcal" />
      <MacroBar label="Protein" value={Math.round(data?.totals?.protein || 0)} goal={data?.goals?.protein} color="#4CAF50" unit=" g" />
      <MacroBar label="Carbs" value={Math.round(data?.totals?.carbs || 0)} goal={data?.goals?.carbs} color="#2196F3" unit=" g" />
      <MacroBar label="Fat" value={Math.round(data?.totals?.fat || 0)} goal={data?.goals?.fat} color="#9C27B0" unit=" g" />
      <View style={{ height: 24 }} />
      <Button title="Add Meal" onPress={() => navigation.navigate('AddMeal')} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16 },
  title: { fontSize: 24, fontWeight: '700', marginBottom: 12 }
});

