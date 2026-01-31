import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import expenseMain from '../expenses/expenses-main';

export type MenuStackParamList = {
  'expense-main': undefined;
};

const Stack = createNativeStackNavigator<MenuStackParamList>();

export default function MenuRouting() {
  return (
    <Stack.Navigator 
      screenOptions={{
        headerShown: false
      }}
    >
      <Stack.Screen name="expense-main" component={expenseMain} />
    </Stack.Navigator>
  );
}
