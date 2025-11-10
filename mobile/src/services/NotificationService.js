/**
 * Notification Service - Push notifications and local notifications
 */

import PushNotification from 'react-native-push-notification';
import messaging from '@react-native-firebase/messaging';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {Platform, Alert, Linking} from 'react-native';

const NOTIFICATION_SETTINGS_KEY = 'notificationSettings';

class NotificationServiceClass {
  constructor() {
    this.isInitialized = false;
    this.fcmToken = null;
    this.notificationSettings = {
      enabled: true,
      newMovies: true,
      socialActivity: true,
      recommendations: true,
      subscriptionUpdates: true,
    };
  }

  // Initialize notification service
  async initialize() {
    if (this.isInitialized) return;

    try {
      await this.loadNotificationSettings();
      await this.setupPushNotifications();
      await this.requestPermissions();
      this.isInitialized = true;
    } catch (error) {
      console.error('Error initializing notification service:', error);
    }
  }

  // Setup push notifications
  async setupPushNotifications() {
    // Configure push notification
    PushNotification.configure({
      onRegister: (token) => {
        console.log('Push notification token:', token);
        this.fcmToken = token.token;
      },

      onNotification: (notification) => {
        console.log('Push notification received:', notification);
        this.handleNotification(notification);
      },

      onAction: (notification) => {
        console.log('Notification action:', notification.action);
        this.handleNotificationAction(notification);
      },

      onRegistrationError: (err) => {
        console.error('Push notification registration error:', err);
      },

      permissions: {
        alert: true,
        badge: true,
        sound: true,
      },

      popInitialNotification: true,
      requestPermissions: Platform.OS === 'ios',
    });

    // Create notification channels (Android)
    if (Platform.OS === 'android') {
      this.createNotificationChannels();
    }

    // Setup Firebase messaging
    await this.setupFirebaseMessaging();
  }

  // Create notification channels for Android
  createNotificationChannels() {
    PushNotification.createChannel(
      {
        channelId: 'default',
        channelName: 'Default',
        channelDescription: 'Default notifications',
        playSound: true,
        soundName: 'default',
        importance: 4,
        vibrate: true,
      },
      (created) => console.log(`Default channel created: ${created}`)
    );

    PushNotification.createChannel(
      {
        channelId: 'new-movies',
        channelName: 'New Movies',
        channelDescription: 'Notifications for new movie releases',
        playSound: true,
        soundName: 'default',
        importance: 4,
        vibrate: true,
      },
      (created) => console.log(`New movies channel created: ${created}`)
    );

    PushNotification.createChannel(
      {
        channelId: 'social',
        channelName: 'Social Activity',
        channelDescription: 'Notifications for social interactions',
        playSound: true,
        soundName: 'default',
        importance: 3,
        vibrate: false,
      },
      (created) => console.log(`Social channel created: ${created}`)
    );
  }

  // Setup Firebase messaging
  async setupFirebaseMessaging() {
    try {
      // Get FCM token
      const fcmToken = await messaging().getToken();
      if (fcmToken) {
        this.fcmToken = fcmToken;
        console.log('FCM Token:', fcmToken);
      }

      // Listen for token refresh
      messaging().onTokenRefresh((token) => {
        console.log('FCM Token refreshed:', token);
        this.fcmToken = token;
        // Send updated token to server
        this.sendTokenToServer(token);
      });

      // Handle background messages
      messaging().setBackgroundMessageHandler(async (remoteMessage) => {
        console.log('Background message:', remoteMessage);
        this.handleBackgroundMessage(remoteMessage);
      });

      // Handle foreground messages
      messaging().onMessage(async (remoteMessage) => {
        console.log('Foreground message:', remoteMessage);
        this.handleForegroundMessage(remoteMessage);
      });

    } catch (error) {
      console.error('Firebase messaging setup error:', error);
    }
  }

  // Request notification permissions
  async requestPermissions() {
    try {
      const authStatus = await messaging().requestPermission();
      const enabled =
        authStatus === messaging.AuthorizationStatus.AUTHORIZED ||
        authStatus === messaging.AuthorizationStatus.PROVISIONAL;

      if (enabled) {
        console.log('Notification permissions granted');
        this.notificationSettings.enabled = true;
        await this.saveNotificationSettings();
      } else {
        console.log('Notification permissions denied');
        this.notificationSettings.enabled = false;
        await this.saveNotificationSettings();
      }

      return enabled;
    } catch (error) {
      console.error('Error requesting permissions:', error);
      return false;
    }
  }

  // Handle notification received
  handleNotification(notification) {
    if (!this.notificationSettings.enabled) return;

    const {data, userInteraction} = notification;

    if (userInteraction) {
      // User tapped on notification
      this.handleNotificationTap(data);
    } else {
      // Notification received while app is in foreground
      this.showInAppNotification(notification);
    }
  }

  // Handle notification tap
  handleNotificationTap(data) {
    try {
      const {type, movieId, userId, activityId} = data;

      switch (type) {
        case 'new_movie':
          // Navigate to movie detail
          this.navigateToMovie(movieId);
          break;
        case 'social_activity':
          // Navigate to social feed or user profile
          this.navigateToSocial(userId, activityId);
          break;
        case 'recommendation':
          // Navigate to recommended movie
          this.navigateToMovie(movieId);
          break;
        case 'subscription':
          // Navigate to subscription page
          this.navigateToSubscription();
          break;
        default:
          // Navigate to home
          this.navigateToHome();
      }
    } catch (error) {
      console.error('Error handling notification tap:', error);
    }
  }

  // Handle notification actions
  handleNotificationAction(notification) {
    const {action, data} = notification;

    switch (action) {
      case 'watch_now':
        this.navigateToMovie(data.movieId, true); // Auto-play
        break;
      case 'view_profile':
        this.navigateToProfile(data.userId);
        break;
      case 'like_activity':
        this.likeActivity(data.activityId);
        break;
      default:
        this.handleNotificationTap(data);
    }
  }

  // Handle background messages
  handleBackgroundMessage(remoteMessage) {
    console.log('Background message handled:', remoteMessage);
    // Process background message if needed
  }

  // Handle foreground messages
  handleForegroundMessage(remoteMessage) {
    const {notification, data} = remoteMessage;

    // Show local notification for foreground messages
    this.showLocalNotification({
      title: notification.title,
      message: notification.body,
      data: data,
      channelId: this.getChannelId(data.type),
    });
  }

  // Show local notification
  showLocalNotification({title, message, data, channelId = 'default', actions = []}) {
    PushNotification.localNotification({
      title,
      message,
      channelId,
      userInfo: data,
      actions: actions,
      playSound: this.notificationSettings.enabled,
      vibrate: this.notificationSettings.enabled,
    });
  }

  // Show in-app notification
  showInAppNotification(notification) {
    // This would show a custom in-app notification banner
    // Implementation depends on your UI library
    Alert.alert(
      notification.title || 'Gospel Movies',
      notification.message || notification.body,
      [
        {text: 'Dismiss', style: 'cancel'},
        {text: 'View', onPress: () => this.handleNotificationTap(notification.data)},
      ]
    );
  }

  // Get channel ID based on notification type
  getChannelId(type) {
    switch (type) {
      case 'new_movie':
        return 'new-movies';
      case 'social_activity':
        return 'social';
      default:
        return 'default';
    }
  }

  // Navigation helpers (these would integrate with your navigation system)
  navigateToMovie(movieId, autoPlay = false) {
    // Implementation depends on your navigation setup
    console.log(`Navigate to movie ${movieId}, autoPlay: ${autoPlay}`);
  }

  navigateToSocial(userId, activityId) {
    console.log(`Navigate to social, user: ${userId}, activity: ${activityId}`);
  }

  navigateToSubscription() {
    console.log('Navigate to subscription');
  }

  navigateToHome() {
    console.log('Navigate to home');
  }

  navigateToProfile(userId) {
    console.log(`Navigate to profile ${userId}`);
  }

  // Social actions
  async likeActivity(activityId) {
    try {
      // Call API to like activity
      console.log(`Like activity ${activityId}`);
    } catch (error) {
      console.error('Error liking activity:', error);
    }
  }

  // Send token to server
  async sendTokenToServer(token) {
    try {
      // This would send the token to your Flask backend
      console.log('Sending token to server:', token);
    } catch (error) {
      console.error('Error sending token to server:', error);
    }
  }

  // Get push token
  async getPushToken() {
    return this.fcmToken;
  }

  // Notification settings management
  async loadNotificationSettings() {
    try {
      const settings = await AsyncStorage.getItem(NOTIFICATION_SETTINGS_KEY);
      if (settings) {
        this.notificationSettings = {...this.notificationSettings, ...JSON.parse(settings)};
      }
    } catch (error) {
      console.error('Error loading notification settings:', error);
    }
  }

  async saveNotificationSettings() {
    try {
      await AsyncStorage.setItem(
        NOTIFICATION_SETTINGS_KEY,
        JSON.stringify(this.notificationSettings)
      );
    } catch (error) {
      console.error('Error saving notification settings:', error);
    }
  }

  async updateNotificationSettings(settings) {
    this.notificationSettings = {...this.notificationSettings, ...settings};
    await this.saveNotificationSettings();
  }

  getNotificationSettings() {
    return this.notificationSettings;
  }

  // Schedule local notifications
  scheduleLocalNotification({title, message, date, data = {}, repeatType}) {
    PushNotification.localNotificationSchedule({
      title,
      message,
      date,
      userInfo: data,
      repeatType: repeatType || 'time',
      channelId: 'default',
    });
  }

  // Cancel notifications
  cancelAllNotifications() {
    PushNotification.cancelAllLocalNotifications();
  }

  cancelNotification(id) {
    PushNotification.cancelLocalNotifications({id});
  }

  // Badge management
  setBadgeCount(count) {
    PushNotification.setApplicationIconBadgeNumber(count);
  }

  clearBadge() {
    PushNotification.setApplicationIconBadgeNumber(0);
  }

  // Open app settings
  openSettings() {
    Linking.openSettings();
  }
}

export const NotificationService = new NotificationServiceClass();
export default NotificationService;
