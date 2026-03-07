import React from 'react';
import {Ionicons} from '@expo/vector-icons';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import HomeScreen from '../screens/HomeScreen';
import FloorPlanScreen from '../screens/FloorPlanScreen';
import LampsScreen from '../screens/LampsScreen';
import EnergyScreen from '../screens/EnergyScreen';
import SettingsScreen from '../screens/SettingsScreen';
import {colors} from '../theme/colors';

const Tab = createBottomTabNavigator();

const MainTabs = () => {
  return (
    <Tab.Navigator
      screenOptions={{
        headerStyle: {backgroundColor: colors.card2},
        headerTintColor: colors.text,
        headerTitleStyle: {fontWeight: '700'},
        tabBarStyle: {
          backgroundColor: '#0E1627',
          borderTopColor: colors.border,
          height: 66,
          paddingBottom: 8,
          paddingTop: 8,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
        },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: '#C5CBD4',
        sceneStyle: {backgroundColor: colors.background},
      }}>
      <Tab.Screen
        name="Accueil"
        component={HomeScreen}
        options={{
          tabBarIcon: ({color, size}) => (
            <Ionicons name="home" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Plan"
        component={FloorPlanScreen}
        options={{
          tabBarIcon: ({color, size}) => (
            <Ionicons name="map" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Lampes"
        component={LampsScreen}
        options={{
          tabBarIcon: ({color, size}) => (
            <Ionicons name="bulb" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Conso"
        component={EnergyScreen}
        options={{
          title: 'Consommation',
          tabBarIcon: ({color, size}) => (
            <Ionicons name="pie-chart" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Param"
        component={SettingsScreen}
        options={{
          title: 'Parametres',
          tabBarIcon: ({color, size}) => (
            <Ionicons name="settings" size={size} color={color} />
          ),
        }}
      />
    </Tab.Navigator>
  );
};

export default MainTabs;
