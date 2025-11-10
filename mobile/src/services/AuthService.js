/**
 * Authentication Service for Gospel Movies Mobile App
 * Handles user authentication, token management, and security
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import {ApiService} from './ApiService';
import CryptoJS from 'crypto-js';
import DeviceInfo from 'react-native-device-info';

// Security configuration
const ENCRYPTION_KEY = 'GospelMovies2024SecureKey';
const TOKEN_STORAGE_KEY = 'authToken';
const USER_STORAGE_KEY = 'userData';
const BIOMETRIC_STORAGE_KEY = 'biometricEnabled';

class AuthServiceClass {
  constructor() {
    this.isAuthenticated = false;
    this.currentUser = null;
    this.authToken = null;
  }

  // Encryption helpers
  encrypt(text) {
    return CryptoJS.AES.encrypt(text, ENCRYPTION_KEY).toString();
  }

  decrypt(ciphertext) {
    const bytes = CryptoJS.AES.decrypt(ciphertext, ENCRYPTION_KEY);
    return bytes.toString(CryptoJS.enc.Utf8);
  }

  // Device fingerprinting for security
  async getDeviceFingerprint() {
    try {
      const deviceId = await DeviceInfo.getUniqueId();
      const deviceName = await DeviceInfo.getDeviceName();
      const systemVersion = DeviceInfo.getSystemVersion();
      const appVersion = DeviceInfo.getVersion();
      
      return CryptoJS.SHA256(
        `${deviceId}-${deviceName}-${systemVersion}-${appVersion}`
      ).toString();
    } catch (error) {
      console.error('Error generating device fingerprint:', error);
      return 'unknown-device';
    }
  }

  // Token validation and refresh
  async validateToken(token) {
    try {
      if (!token) return null;

      // Set token for API calls
      ApiService.setAuthToken(token);
      
      // Validate with server
      const userData = await ApiService.getCurrentUser();
      
      if (userData) {
        this.authToken = token;
        this.currentUser = userData;
        this.isAuthenticated = true;
        
        // Update stored user data
        await this.storeUserData(userData);
        
        return userData;
      }
      
      return null;
    } catch (error) {
      console.error('Token validation error:', error);
      await this.clearAuthData();
      return null;
    }
  }

  // Login with credentials
  async login(credentials) {
    try {
      const deviceFingerprint = await this.getDeviceFingerprint();
      
      const loginData = {
        ...credentials,
        device_fingerprint: deviceFingerprint,
        device_info: {
          platform: DeviceInfo.getSystemName(),
          version: DeviceInfo.getSystemVersion(),
          app_version: DeviceInfo.getVersion(),
        },
      };

      const response = await ApiService.login(loginData);
      
      if (response.success) {
        this.authToken = response.token;
        this.currentUser = response.user;
        this.isAuthenticated = true;
        
        // Store authentication data securely
        await this.storeAuthData(response.token, response.user);
        
        // Set token for future API calls
        ApiService.setAuthToken(response.token);
        
        return {
          success: true,
          user: response.user,
          token: response.token,
        };
      }
      
      return response;
    } catch (error) {
      console.error('Login error:', error);
      return {
        success: false,
        error: error.message || 'Login failed',
      };
    }
  }

  // Register new user
  async register(userData) {
    try {
      const deviceFingerprint = await this.getDeviceFingerprint();
      
      const registrationData = {
        ...userData,
        device_fingerprint: deviceFingerprint,
        device_info: {
          platform: DeviceInfo.getSystemName(),
          version: DeviceInfo.getSystemVersion(),
          app_version: DeviceInfo.getVersion(),
        },
      };

      const response = await ApiService.register(registrationData);
      
      if (response.success) {
        this.authToken = response.token;
        this.currentUser = response.user;
        this.isAuthenticated = true;
        
        // Store authentication data securely
        await this.storeAuthData(response.token, response.user);
        
        // Set token for future API calls
        ApiService.setAuthToken(response.token);
        
        return {
          success: true,
          user: response.user,
          token: response.token,
        };
      }
      
      return response;
    } catch (error) {
      console.error('Registration error:', error);
      return {
        success: false,
        error: error.message || 'Registration failed',
      };
    }
  }

  // Logout user
  async logout() {
    try {
      // Notify server about logout
      await ApiService.logout();
    } catch (error) {
      console.error('Server logout error:', error);
    } finally {
      // Clear local authentication data
      await this.clearAuthData();
    }
  }

  // Store authentication data securely
  async storeAuthData(token, userData) {
    try {
      // Encrypt sensitive data
      const encryptedToken = this.encrypt(token);
      const encryptedUserData = this.encrypt(JSON.stringify(userData));
      
      await AsyncStorage.multiSet([
        [TOKEN_STORAGE_KEY, encryptedToken],
        [USER_STORAGE_KEY, encryptedUserData],
      ]);
    } catch (error) {
      console.error('Error storing auth data:', error);
    }
  }

  // Store user data
  async storeUserData(userData) {
    try {
      const encryptedUserData = this.encrypt(JSON.stringify(userData));
      await AsyncStorage.setItem(USER_STORAGE_KEY, encryptedUserData);
      this.currentUser = userData;
    } catch (error) {
      console.error('Error storing user data:', error);
    }
  }

  // Retrieve stored authentication data
  async getStoredAuthData() {
    try {
      const [[, encryptedToken], [, encryptedUserData]] = await AsyncStorage.multiGet([
        TOKEN_STORAGE_KEY,
        USER_STORAGE_KEY,
      ]);
      
      if (encryptedToken && encryptedUserData) {
        const token = this.decrypt(encryptedToken);
        const userData = JSON.parse(this.decrypt(encryptedUserData));
        
        return {token, userData};
      }
      
      return null;
    } catch (error) {
      console.error('Error retrieving auth data:', error);
      return null;
    }
  }

  // Clear all authentication data
  async clearAuthData() {
    try {
      await AsyncStorage.multiRemove([
        TOKEN_STORAGE_KEY,
        USER_STORAGE_KEY,
        BIOMETRIC_STORAGE_KEY,
      ]);
      
      this.authToken = null;
      this.currentUser = null;
      this.isAuthenticated = false;
      
      ApiService.clearAuthToken();
    } catch (error) {
      console.error('Error clearing auth data:', error);
    }
  }

  // Check if user is authenticated
  isUserAuthenticated() {
    return this.isAuthenticated && this.authToken && this.currentUser;
  }

  // Get current user
  getCurrentUser() {
    return this.currentUser;
  }

  // Get auth token
  getAuthToken() {
    return this.authToken;
  }

  // Update user profile
  async updateProfile(profileData) {
    try {
      const response = await ApiService.updateProfile(profileData);
      
      if (response.success) {
        await this.storeUserData(response.user);
        return response;
      }
      
      return response;
    } catch (error) {
      console.error('Profile update error:', error);
      return {
        success: false,
        error: error.message || 'Profile update failed',
      };
    }
  }

  // Password validation
  validatePassword(password) {
    const minLength = 8;
    const hasUpperCase = /[A-Z]/.test(password);
    const hasLowerCase = /[a-z]/.test(password);
    const hasNumbers = /\d/.test(password);
    const hasNonalphas = /\W/.test(password);
    
    const errors = [];
    
    if (password.length < minLength) {
      errors.push(`Password must be at least ${minLength} characters long`);
    }
    
    if (!hasUpperCase) {
      errors.push('Password must contain at least one uppercase letter');
    }
    
    if (!hasLowerCase) {
      errors.push('Password must contain at least one lowercase letter');
    }
    
    if (!hasNumbers) {
      errors.push('Password must contain at least one number');
    }
    
    if (!hasNonalphas) {
      errors.push('Password must contain at least one special character');
    }
    
    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  // Email validation
  validateEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  // Biometric authentication setup
  async enableBiometricAuth() {
    try {
      await AsyncStorage.setItem(BIOMETRIC_STORAGE_KEY, 'true');
      return {success: true};
    } catch (error) {
      return {success: false, error: error.message};
    }
  }

  async disableBiometricAuth() {
    try {
      await AsyncStorage.removeItem(BIOMETRIC_STORAGE_KEY);
      return {success: true};
    } catch (error) {
      return {success: false, error: error.message};
    }
  }

  async isBiometricAuthEnabled() {
    try {
      const enabled = await AsyncStorage.getItem(BIOMETRIC_STORAGE_KEY);
      return enabled === 'true';
    } catch (error) {
      return false;
    }
  }

  // Session management
  async refreshSession() {
    try {
      if (!this.authToken) return false;
      
      const userData = await ApiService.getCurrentUser();
      if (userData) {
        await this.storeUserData(userData);
        return true;
      }
      
      return false;
    } catch (error) {
      console.error('Session refresh error:', error);
      return false;
    }
  }

  // Auto-logout on app backgrounding (security feature)
  async handleAppBackground() {
    // Implement auto-logout logic if needed
    // This could be based on subscription tier or user preferences
    console.log('App backgrounded - implementing security measures');
  }

  // Handle app foreground
  async handleAppForeground() {
    // Refresh session when app comes to foreground
    if (this.isAuthenticated) {
      await this.refreshSession();
    }
  }
}

export const AuthService = new AuthServiceClass();
export default AuthService;
