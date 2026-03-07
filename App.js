import React from 'react';
import {NavigationContainer, DarkTheme} from '@react-navigation/native';
import {ActivityIndicator, StatusBar, View} from 'react-native';
import {GestureHandlerRootView} from 'react-native-gesture-handler';
import MainTabs from './src/navigation/MainTabs';
import {LampProvider} from './src/context/LampContext';
import {AuthProvider, useAuth} from './src/context/AuthContext';
import AuthStack from './src/navigation/AuthStack';
import {colors} from './src/theme/colors';

const appTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    primary: colors.primary,
    background: colors.background,
    card: colors.card2,
    text: colors.text,
    border: colors.border,
  },
};

const RootNavigator = () => {
  const {isAuthenticated, isAuthReady} = useAuth();
  if (!isAuthReady) {
    return (
      <View style={{flex: 1, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center'}}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }
  return isAuthenticated ? <MainTabs /> : <AuthStack />;
};

const App = () => {
  return (
    <GestureHandlerRootView style={{flex: 1}}>
      <AuthProvider>
        <LampProvider>
          <NavigationContainer theme={appTheme}>
            <StatusBar barStyle="light-content" backgroundColor={colors.background} />
            <RootNavigator />
          </NavigationContainer>
        </LampProvider>
      </AuthProvider>
    </GestureHandlerRootView>
  );
};

export default App;
