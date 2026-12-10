import React, { useState, useEffect } from 'react';
import { Alert, View, Appearance, StyleSheet } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import {
  SafeAreaProvider,
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { getCurrentUser, setUnauthorizedHandler } from './src/services/ApiService';

import LoginScreen from './src/screens/LoginScreen';
import HomeScreen from './src/screens/HomeScreen';
import IntakeScreen from './src/screens/IntakeScreen';
import PartnerScreen from './src/screens/PartnerScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import DestinationDetailScreen from './src/screens/DestinationDetailScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function TabVectorIcon({ name, focused }) {
  const color = focused ? '#0F766E' : '#64748B';

  return (
    <View style={[styles.iconPill, focused && styles.iconPillActive]}>
      {name === 'Beranda' && (
        <View style={styles.barsRow}>
          <View style={[styles.bar, { height: 7, backgroundColor: color, opacity: focused ? 0.65 : 0.75 }]} />
          <View style={[styles.bar, { height: 12, backgroundColor: color, opacity: focused ? 0.85 : 0.85 }]} />
          <View style={[styles.bar, { height: 17, backgroundColor: color }]} />
        </View>
      )}

      {name === 'Catat' && (
        <View
          style={[
            styles.plusCircle,
            focused
              ? { backgroundColor: '#0F766E', borderColor: '#0F766E' }
              : { backgroundColor: 'transparent', borderColor: color },
          ]}
        >
          <View
            style={[
              styles.plusH,
              { backgroundColor: focused ? '#FFFFFF' : color },
            ]}
          />
          <View
            style={[
              styles.plusV,
              { backgroundColor: focused ? '#FFFFFF' : color },
            ]}
          />
        </View>
      )}

      {name === 'Mitra' && (
        <View style={styles.gridWrap}>
          <View style={styles.gridRow}>
            <View
              style={[
                styles.gridTile,
                focused ? { backgroundColor: color } : { borderWidth: 1.6, borderColor: color },
              ]}
            />
            <View
              style={[
                styles.gridTile,
                styles.gridDiamond,
                { backgroundColor: focused ? '#0D9488' : 'transparent', borderWidth: focused ? 0 : 1.6, borderColor: color },
              ]}
            />
          </View>
          <View style={styles.gridRow}>
            <View
              style={[
                styles.gridTile,
                focused ? { backgroundColor: color, opacity: 0.75 } : { borderWidth: 1.6, borderColor: color },
              ]}
            />
            <View
              style={[
                styles.gridTile,
                focused ? { backgroundColor: color } : { borderWidth: 1.6, borderColor: color },
              ]}
            />
          </View>
        </View>
      )}

      {name === 'Profil' && (
        <View style={styles.personWrap}>
          <View
            style={[
              styles.personHead,
              focused
                ? { backgroundColor: color }
                : { borderWidth: 1.7, borderColor: color },
            ]}
          />
          <View
            style={[
              styles.personBody,
              focused
                ? { backgroundColor: color }
                : { borderWidth: 1.7, borderColor: color },
            ]}
          />
        </View>
      )}
    </View>
  );
}

function SafeTabWrapper({ children }) {
  return (
    <SafeAreaView style={styles.safeScreen} edges={['top']}>
      {children}
    </SafeAreaView>
  );
}

function MainTabs({ user, onLogout }) {
  const insets = useSafeAreaInsets();
  const bottomPad = Math.max(insets.bottom, 10);

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: '#0F766E',
        tabBarInactiveTintColor: '#64748B',
        tabBarIcon: ({ focused }) => (
          <TabVectorIcon name={route.name} focused={focused} />
        ),
        tabBarLabelStyle: styles.tabLabel,
        tabBarItemStyle: styles.tabItem,
        tabBarStyle: [
          styles.tabBar,
          {
            height: 62 + bottomPad,
            paddingBottom: bottomPad,
          },
        ],
      })}
    >
      <Tab.Screen name="Beranda">
        {(props) => (
          <SafeTabWrapper>
            <HomeScreen {...props} user={user} />
          </SafeTabWrapper>
        )}
      </Tab.Screen>
      <Tab.Screen name="Catat">
        {(props) => (
          <SafeTabWrapper>
            <IntakeScreen {...props} user={user} />
          </SafeTabWrapper>
        )}
      </Tab.Screen>
      <Tab.Screen name="Mitra">
        {(props) => (
          <SafeTabWrapper>
            <PartnerScreen {...props} user={user} />
          </SafeTabWrapper>
        )}
      </Tab.Screen>
      <Tab.Screen name="Profil">
        {(props) => (
          <SafeTabWrapper>
            <ProfileScreen {...props} user={user} onLogout={onLogout} />
          </SafeTabWrapper>
        )}
      </Tab.Screen>
    </Tab.Navigator>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      if (Appearance?.setColorScheme) {
        Appearance.setColorScheme('light');
      }
    } catch (_) {
      // Abaikan pada perangkat lama yang tidak mendukung kunci tema
    }
    setUnauthorizedHandler(() => {
      setUser(null);
      Alert.alert(
        'Sesi Berakhir',
        'Token login sudah tidak berlaku (HTTP 401). Silakan masuk kembali.'
      );
    });
    (async () => {
      const saved = await getCurrentUser();
      setUser(saved);
      setReady(true);
    })();
    return () => setUnauthorizedHandler(null);
  }, []);

  if (!ready) return null;

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" backgroundColor="#F8FAFC" />
      {!user ? (
        <SafeAreaView style={styles.safeScreen} edges={['top', 'bottom']}>
          <LoginScreen onLoginSuccess={setUser} />
        </SafeAreaView>
      ) : (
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
      )}
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safeScreen: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  tabBar: {
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 6,
    elevation: 14,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
  },
  tabItem: {
    paddingVertical: 2,
  },
  tabLabel: {
    fontSize: 11.5,
    fontWeight: '700',
    marginTop: 2,
  },
  iconPill: {
    width: 48,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconPillActive: {
    backgroundColor: '#CCFBF1',
  },
  // 1. Beranda: analytics bar chart
  barsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 3,
    height: 18,
  },
  bar: {
    width: 4,
    borderRadius: 2,
  },
  // 2. Catat: rounded plus badge
  plusCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  plusH: {
    position: 'absolute',
    width: 9,
    height: 2,
    borderRadius: 1,
  },
  plusV: {
    position: 'absolute',
    width: 2,
    height: 9,
    borderRadius: 1,
  },
  // 3. Mitra: bento ecosystem grid with accent diamond
  gridWrap: {
    gap: 3,
  },
  gridRow: {
    flexDirection: 'row',
    gap: 3,
  },
  gridTile: {
    width: 7.5,
    height: 7.5,
    borderRadius: 2.2,
  },
  gridDiamond: {
    transform: [{ rotate: '45deg' }, { scale: 0.88 }],
  },
  // 4. Profil: clean avatar silhouette
  personWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  personHead: {
    width: 7.5,
    height: 7.5,
    borderRadius: 4,
  },
  personBody: {
    width: 15,
    height: 7,
    borderTopLeftRadius: 7.5,
    borderTopRightRadius: 7.5,
    borderBottomLeftRadius: 2.5,
    borderBottomRightRadius: 2.5,
  },
});
