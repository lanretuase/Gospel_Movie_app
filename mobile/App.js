/**
 * Gospel Movies Mobile App
 * Cross-platform streaming app for iOS and Android
 */

import React, {useEffect, useState} from 'react';
import {
  StatusBar,
  StyleSheet,
  View,
  Platform,
  Alert,
  AppState,
} from 'react-native';
import {NavigationContainer} from '@react-navigation/native';
import {createStackNavigator} from '@react-navigation/stack';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import DeviceInfo from 'react-native-device-info';
import PushNotification from 'react-native-push-notification';
import Icon from 'react-native-vector-icons/MaterialIcons';

// Import screens
import SplashScreen from './src/screens/SplashScreen';
import LoginScreen from './src/screens/auth/LoginScreen';
import RegisterScreen from './src/screens/auth/RegisterScreen';
import HomeScreen from './src/screens/main/HomeScreen';
import MoviesScreen from './src/screens/main/MoviesScreen';
import SearchScreen from './src/screens/main/SearchScreen';
import ProfileScreen from './src/screens/main/ProfileScreen';
import SocialScreen from './src/screens/main/SocialScreen';
import MovieDetailScreen from './src/screens/movie/MovieDetailScreen';
import VideoPlayerScreen from './src/screens/movie/VideoPlayerScreen';
import SubscriptionScreen from './src/screens/subscription/SubscriptionScreen';

// Import services
import {AuthService} from './src/services/AuthService';
import {ApiService} from './src/services/ApiService';
import {OfflineService} from './src/services/OfflineService';
import {NotificationService} from './src/services/NotificationService';

// Import context
import {AuthContext} from './src/context/AuthContext';
import {AppContext} from './src/context/AppContext';

// Import theme
import {Colors, Fonts} from './src/theme/Theme';

const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();

// Main Tab Navigator
function MainTabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={({route}) => ({
        tabBarIcon: ({focused, color, size}) => {
          let iconName;
          switch (route.name) {
            case 'Home':
              iconName = 'home';
              break;
            case 'Movies':
              iconName = 'movie';
              break;
            case 'Search':
              iconName = 'search';
              break;
            case 'Social':
              iconName = 'people';
              break;
            case 'Profile':
              iconName = 'person';
              break;
            default:
              iconName = 'home';
          }
          return <Icon name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: Colors.primary,
        tabBarInactiveTintColor: Colors.textSecondary,
        tabBarStyle: {
          backgroundColor: Colors.background,
          borderTopColor: Colors.border,
          height: Platform.OS === 'ios' ? 90 : 70,
          paddingBottom: Platform.OS === 'ios' ? 25 : 10,
          paddingTop: 10,
        },
        tabBarLabelStyle: {
          fontFamily: Fonts.medium,
          fontSize: 12,
        },
        headerShown: false,
      })}>
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Movies" component={MoviesScreen} />
      <Tab.Screen name="Search" component={SearchScreen} />
      <Tab.Screen name="Social" component={SocialScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

// Auth Stack Navigator
function AuthStackNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        cardStyle: {backgroundColor: Colors.background},
      }}>
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="Register" component={RegisterScreen} />
    </Stack.Navigator>
  );
}

// Main App Component
export default function App() {
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState(null);
  const [isConnected, setIsConnected] = useState(true);
  const [appState, setAppState] = useState(AppState.currentState);

  // Initialize app
  useEffect(() => {
    initializeApp();
    setupNetworkListener();
    setupAppStateListener();
    setupPushNotifications();
  }, []);

  const initializeApp = async () => {
    try {
      // Check authentication status
      const token = await AsyncStorage.getItem('authToken');
      if (token) {
        // Validate token with server
        const userData = await AuthService.validateToken(token);
        if (userData) {
          setUser(userData);
          setIsAuthenticated(true);
          ApiService.setAuthToken(token);
        } else {
          await AsyncStorage.removeItem('authToken');
        }
      }

      // Initialize offline service
      await OfflineService.initialize();

      // Check for app updates
      await checkForUpdates();

      setIsLoading(false);
    } catch (error) {
      console.error('App initialization error:', error);
      setIsLoading(false);
    }
  };

  const setupNetworkListener = () => {
    const unsubscribe = NetInfo.addEventListener(state => {
      setIsConnected(state.isConnected);
      if (state.isConnected) {
        // Sync offline data when connection is restored
        OfflineService.syncOfflineData();
      }
    });
    return unsubscribe;
  };

  const setupAppStateListener = () => {
    const handleAppStateChange = nextAppState => {
      if (appState.match(/inactive|background/) && nextAppState === 'active') {
        // App has come to the foreground
        if (isAuthenticated) {
          // Refresh user data and sync
          refreshUserData();
        }
      }
      setAppState(nextAppState);
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);
    return () => subscription?.remove();
  };

  const setupPushNotifications = () => {
    NotificationService.initialize();
    
    // Configure push notifications
    PushNotification.configure({
      onRegister: function (token) {
        console.log('Push notification token:', token);
        // Send token to server
        if (isAuthenticated) {
          ApiService.updatePushToken(token.token);
        }
      },
      onNotification: function (notification) {
        console.log('Push notification received:', notification);
        NotificationService.handleNotification(notification);
      },
      permissions: {
        alert: true,
        badge: true,
        sound: true,
      },
      popInitialNotification: true,
      requestPermissions: Platform.OS === 'ios',
    });
  };

  const checkForUpdates = async () => {
    try {
      const currentVersion = DeviceInfo.getVersion();
      const latestVersion = await ApiService.getLatestAppVersion();
      
      if (latestVersion && currentVersion !== latestVersion) {
        Alert.alert(
          'Update Available',
          'A new version of Gospel Movies is available. Would you like to update?',
          [
            {text: 'Later', style: 'cancel'},
            {text: 'Update', onPress: () => DeviceInfo.openAppStore()},
          ]
        );
      }
    } catch (error) {
      console.error('Update check error:', error);
    }
  };

  const refreshUserData = async () => {
    try {
      const userData = await ApiService.getCurrentUser();
      setUser(userData);
    } catch (error) {
      console.error('Failed to refresh user data:', error);
    }
  };

  const login = async (credentials) => {
    try {
      const response = await AuthService.login(credentials);
      if (response.success) {
        await AsyncStorage.setItem('authToken', response.token);
        setUser(response.user);
        setIsAuthenticated(true);
        ApiService.setAuthToken(response.token);
        
        // Register for push notifications
        const pushToken = await NotificationService.getPushToken();
        if (pushToken) {
          await ApiService.updatePushToken(pushToken);
        }
        
        return {success: true};
      }
      return {success: false, error: response.error};
    } catch (error) {
      return {success: false, error: error.message};
    }
  };

  const logout = async () => {
    try {
      await AuthService.logout();
      await AsyncStorage.removeItem('authToken');
      setUser(null);
      setIsAuthenticated(false);
      ApiService.clearAuthToken();
      
      // Clear offline data
      await OfflineService.clearUserData();
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const register = async (userData) => {
    try {
      const response = await AuthService.register(userData);
      if (response.success) {
        await AsyncStorage.setItem('authToken', response.token);
        setUser(response.user);
        setIsAuthenticated(true);
        ApiService.setAuthToken(response.token);
        return {success: true};
      }
      return {success: false, error: response.error};
    } catch (error) {
      return {success: false, error: error.message};
    }
  };

  // Context values
  const authContextValue = {
    isAuthenticated,
    user,
    login,
    logout,
    register,
    refreshUserData,
  };

  const appContextValue = {
    isConnected,
    isLoading,
    appState,
  };

  if (isLoading) {
    return <SplashScreen />;
  }

  return (
    <SafeAreaProvider>
      <AuthContext.Provider value={authContextValue}>
        <AppContext.Provider value={appContextValue}>
          <StatusBar
            barStyle="light-content"
            backgroundColor={Colors.background}
            translucent={false}
          />
          <NavigationContainer theme={{
            dark: true,
            colors: {
              primary: Colors.primary,
              background: Colors.background,
              card: Colors.surface,
              text: Colors.textPrimary,
              border: Colors.border,
              notification: Colors.accent,
            },
          }}>
            <Stack.Navigator
              screenOptions={{
                headerShown: false,
                cardStyle: {backgroundColor: Colors.background},
                animationEnabled: true,
                gestureEnabled: true,
              }}>
              {isAuthenticated ? (
                <>
                  <Stack.Screen name="Main" component={MainTabNavigator} />
                  <Stack.Screen 
                    name="MovieDetail" 
                    component={MovieDetailScreen}
                    options={{
                      presentation: 'modal',
                      animationTypeForReplace: 'push',
                    }}
                  />
                  <Stack.Screen 
                    name="VideoPlayer" 
                    component={VideoPlayerScreen}
                    options={{
                      presentation: 'fullScreenModal',
                      orientation: 'landscape',
                    }}
                  />
                  <Stack.Screen 
                    name="Subscription" 
                    component={SubscriptionScreen}
                    options={{
                      presentation: 'modal',
                    }}
                  />
                </>
              ) : (
                <Stack.Screen name="Auth" component={AuthStackNavigator} />
              )}
            </Stack.Navigator>
          </NavigationContainer>
        </AppContext.Provider>
      </AuthContext.Provider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
});
