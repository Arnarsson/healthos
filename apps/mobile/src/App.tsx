import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import HomeScreen from './screens/HomeScreen';
import AddMealScreen from './screens/AddMealScreen';
import ConfirmScreen from './screens/ConfirmScreen';

const Stack = createNativeStackNavigator();

export default function App() {
  return (
    <NavigationContainer>
      <Stack.Navigator>
        <Stack.Screen name="Aegis" component={HomeScreen} />
        <Stack.Screen name="AddMeal" component={AddMealScreen} options={{ title: 'Add Meal' }} />
        <Stack.Screen name="Confirm" component={ConfirmScreen} options={{ title: 'Confirm Meal' }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

