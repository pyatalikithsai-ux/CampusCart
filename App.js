// App.js
import React, { useState, useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Text, View, ActivityIndicator, StyleSheet } from 'react-native';
import { HomeIcon, OrdersIcon, ProfileIcon } from './src/components/Icons';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from './src/firebase/config';
import { listenToUserProfile } from './src/firebase/db';

// Screens
import AuthScreen from './src/screens/AuthScreen';
import HomeScreen from './src/screens/HomeScreen';
import OrdersScreen from './src/screens/OrdersScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import PlaceOrderScreen from './src/screens/PlaceOrderScreen';
import TrackOrderScreen from './src/screens/TrackOrderScreen';
import ChatScreen from './src/screens/ChatScreen';
import LiveMapScreen from './src/screens/LiveMapScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const C = {
  bg: '#F5F4F0',
  tabBg: '#FFFFFF',
  tabBorder: '#ECECE5',
  orderer: '#FF5200',
  green: '#4ade80',
  inactive: '#B0B0B0',
};

function TabIcon({ Icon, focused }) {
  return (
    <View style={{ alignItems: 'center' }}>
      <Icon size={20} color={focused ? '#FF5200' : '#B0B0B0'} />
      {focused && (
        <View style={{
          width: 4, height: 4, borderRadius: 2,
          backgroundColor: '#FF5200',
          marginTop: 4,
        }} />
      )}
    </View>
  );
}

function MainTabs({ user }) {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: C.orderer,
        tabBarInactiveTintColor: C.inactive,
        tabBarStyle: {
          backgroundColor: C.tabBg,
          borderTopColor: C.tabBorder,
          borderTopWidth: 0.5,
          paddingBottom: 6,
          paddingTop: 8,
          height: 62,
        },
        tabBarLabelStyle: { fontSize: 9, fontWeight: '700', marginTop: 2 },
        tabBarShowLabel: true,
      }}
    >
      <Tab.Screen
        name="Home"
        options={{
          tabBarLabel: 'Home',
          tabBarIcon: ({ focused }) => <TabIcon Icon={HomeIcon} focused={focused} />,
        }}
      >
        {(props) => <HomeScreen {...props} route={{ ...props.route, params: { user } }} />}
      </Tab.Screen>

      <Tab.Screen
        name="Orders"
        options={{
          tabBarLabel: 'Orders',
          tabBarIcon: ({ focused }) => <TabIcon Icon={OrdersIcon} focused={focused} />,
        }}
      >
        {() => <OrdersScreen user={user} />}
      </Tab.Screen>

      <Tab.Screen
        name="Profile"
        options={{
          tabBarLabel: 'Profile',
          tabBarIcon: ({ focused }) => <TabIcon Icon={ProfileIcon} focused={focused} />,
        }}
      >
        {() => <ProfileScreen user={user} />}
      </Tab.Screen>
    </Tab.Navigator>
  );
}

function AppStack({ user }) {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Main">
        {() => <MainTabs user={user} />}
      </Stack.Screen>
      <Stack.Screen name="PlaceOrder" component={PlaceOrderScreen} />
      <Stack.Screen name="TrackOrder" component={TrackOrderScreen} />
      <Stack.Screen name="Chat" component={ChatScreen} />
      <Stack.Screen name="LiveMap" component={LiveMapScreen} />
    </Stack.Navigator>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let unsubProfile = null;

    const unsubAuth = onAuthStateChanged(auth, (firebaseUser) => {
      // Stop listening to the previous user's profile (logout / account switch)
      if (unsubProfile) { unsubProfile(); unsubProfile = null; }

      if (!firebaseUser) {
        setUser(null);
        setProfile(null);
        setLoading(false);
        return;
      }

      setUser(firebaseUser);

      // Live listener instead of a one-time read. Two reasons:
      //  1. On signup, Firebase signs the user in BEFORE the profile document
      //     is written — a one-time read can come back empty and leave the
      //     person stuck on the login screen. The listener picks the profile
      //     up the moment it exists.
      //  2. Stats (rating, trips, earnings) now refresh automatically.
      unsubProfile = listenToUserProfile(
        firebaseUser.uid,
        (p) => {
          setProfile(p);
          setLoading(false);
        },
        (err) => {
          // Network hiccup / Firestore rules issue — don't hang on the splash.
          console.log('Profile listener error:', err);
          setProfile(null);
          setLoading(false);
        }
      );
    });

    return () => {
      unsubAuth();
      if (unsubProfile) unsubProfile();
    };
  }, []);

  if (loading) {
    return (
      <View style={styles.splash}>
        <View style={styles.splashLogo}>
          <Text style={{ fontSize: 36 }}>🛒</Text>
        </View>
        <Text style={styles.splashTitle}>CampusCart</Text>
        <Text style={styles.splashSub}>Campus delivery network</Text>
        <ActivityIndicator color="#FF4D2E" style={{ marginTop: 32 }} />
      </View>
    );
  }

  return (
    <NavigationContainer>
      {user && profile
        ? <AppStack user={{ ...profile, uid: user.uid }} />
        : (
          <Stack.Navigator screenOptions={{ headerShown: false }}>
            <Stack.Screen name="Auth" component={AuthScreen} />
          </Stack.Navigator>
        )
      }
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  splash: {
    flex: 1,
    backgroundColor: '#F5F4F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  splashLogo: {
    width: 80, height: 80, borderRadius: 24,
    backgroundColor: 'rgba(255,77,46,0.12)',
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 0.5, borderColor: 'rgba(255,77,46,0.3)',
    marginBottom: 16,
    shadowColor: '#FF4D2E',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
  },
  splashTitle: { fontSize: 28, fontWeight: '900', color: '#1C1C1E', letterSpacing: -0.5 },
  splashSub: { fontSize: 12, color: '#7A7A7A', marginTop: 4, fontWeight: '500' },
});