import React from 'react';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import LoginScreen from '../screens/LoginScreen';
import SignupScreen from '../screens/SignupScreen';
import {colors} from '../theme/colors';

const Stack = createNativeStackNavigator();

const AuthStack = () => {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: {backgroundColor: colors.card2},
        headerTintColor: colors.text,
        contentStyle: {backgroundColor: colors.background},
      }}>
      <Stack.Screen name="Login" component={LoginScreen} options={{title: 'Connexion'}} />
      <Stack.Screen name="Signup" component={SignupScreen} options={{title: 'Inscription'}} />
    </Stack.Navigator>
  );
};

export default AuthStack;
