import React, { useState, useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { getCurrentUser } from './src/services/ApiService';

import LoginScreen from './src/screens/LoginScreen';
import HomeScreen from './src/screens/HomeScreen';
import IntakeScreen from './src/screens/IntakeScreen';
import PartnerScreen from './src/screens/PartnerScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import DestinationDetailScreen from './src/screens/DestinationDetailScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function MainTabs({ user, onLogout }) {
  return (
    <Tab.Navigator screenOptions={{ headerShown: false, tabBarActiveTintColor: '#0F766E' }}>
      <Tab.Screen name="Beranda">
        {(props) => <HomeScreen {...props} user={user} />}
      </Tab.Screen>
      <Tab.Screen name="Catat">
        {(props) => <IntakeScreen {...props} user={user} />}
      </Tab.Screen>
      <Tab.Screen name="Mitra">
        {(props) => <PartnerScreen {...props} user={user} />}
      </Tab.Screen>
      <Tab.Screen name="Profil">
        {(props) => <ProfileScreen {...props} user={user} onLogout={onLogout} />}
      </Tab.Screen>
    </Tab.Navigator>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    (async () => {
      const saved = await getCurrentUser();
      setUser(saved);
      setReady(true);
    })();
  }, []);

  if (!ready) return null;
  if (!user) return <LoginScreen onLoginSuccess={setUser} />;

  return (
    <NavigationContainer>
      <Stack.Navigator>
        <Stack.Screen name="MainTabs" options={{ headerShown: false }}>
          {() => <MainTabs user={user} onLogout={() => setUser(null)} />}
        </Stack.Screen>
        <Stack.Screen
          name="DestinationDetail"
          component={DestinationDetailScreen}
          options={({ route }) => ({
            title: route.params?.title || 'Detail Destinasi Kuliner',
            headerTintColor: '#0F766E',
          })}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
