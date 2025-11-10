/**
 * API Service for Gospel Movies Mobile App
 * Handles all communication with the Flask backend
 */

import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import {OfflineService} from './OfflineService';

// API Configuration
const API_BASE_URL = __DEV__ 
  ? 'http://10.0.2.2:5000'  // Android emulator
  : 'https://api.gospelmovies.com';

const API_TIMEOUT = 30000; // 30 seconds

class ApiServiceClass {
  constructor() {
    this.client = axios.create({
      baseURL: API_BASE_URL,
      timeout: API_TIMEOUT,
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
    });

    this.authToken = null;
    this.setupInterceptors();
  }

  setupInterceptors() {
    // Request interceptor
    this.client.interceptors.request.use(
      async (config) => {
        // Add auth token if available
        if (this.authToken) {
          config.headers.Authorization = `Bearer ${this.authToken}`;
        }

        // Check network connectivity
        const netInfo = await NetInfo.fetch();
        if (!netInfo.isConnected) {
          // Try to serve from offline cache
          const cachedResponse = await OfflineService.getCachedResponse(config);
          if (cachedResponse) {
            return Promise.reject({
              isOffline: true,
              cachedResponse,
            });
          }
          return Promise.reject({
            isOffline: true,
            message: 'No internet connection',
          });
        }

        return config;
      },
      (error) => {
        return Promise.reject(error);
      }
    );

    // Response interceptor
    this.client.interceptors.response.use(
      async (response) => {
        // Cache successful responses for offline use
        await OfflineService.cacheResponse(response.config, response.data);
        return response;
      },
      async (error) => {
        if (error.isOffline && error.cachedResponse) {
          // Return cached response for offline requests
          return {
            data: error.cachedResponse,
            status: 200,
            statusText: 'OK (Cached)',
            headers: {},
            config: error.config,
          };
        }

        // Handle authentication errors
        if (error.response?.status === 401) {
          await this.handleAuthError();
        }

        // Handle network errors
        if (!error.response) {
          error.message = 'Network error. Please check your connection.';
        }

        return Promise.reject(error);
      }
    );
  }

  async handleAuthError() {
    // Clear stored auth token
    await AsyncStorage.removeItem('authToken');
    this.authToken = null;
    
    // Redirect to login (this would be handled by the app's navigation)
    // For now, we'll just log the error
    console.log('Authentication error - user needs to login again');
  }

  setAuthToken(token) {
    this.authToken = token;
  }

  clearAuthToken() {
    this.authToken = null;
  }

  // Authentication endpoints
  async login(credentials) {
    try {
      const response = await this.client.post('/api/login', credentials);
      return {
        success: true,
        token: response.data.token,
        user: response.data.user,
      };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || error.message,
      };
    }
  }

  async register(userData) {
    try {
      const response = await this.client.post('/api/register', userData);
      return {
        success: true,
        token: response.data.token,
        user: response.data.user,
      };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || error.message,
      };
    }
  }

  async logout() {
    try {
      await this.client.post('/api/logout');
      return {success: true};
    } catch (error) {
      return {success: false, error: error.message};
    }
  }

  async validateToken(token) {
    try {
      this.setAuthToken(token);
      const response = await this.client.get('/api/user/profile');
      return response.data.user;
    } catch (error) {
      this.clearAuthToken();
      return null;
    }
  }

  // User endpoints
  async getCurrentUser() {
    try {
      const response = await this.client.get('/api/user/profile');
      return response.data.user;
    } catch (error) {
      throw new Error(error.response?.data?.message || error.message);
    }
  }

  async updateProfile(userData) {
    try {
      const response = await this.client.put('/api/user/profile', userData);
      return {success: true, user: response.data.user};
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || error.message,
      };
    }
  }

  async updatePushToken(pushToken) {
    try {
      await this.client.post('/api/user/push-token', {token: pushToken});
      return {success: true};
    } catch (error) {
      return {success: false, error: error.message};
    }
  }

  // Movie endpoints
  async getMovies(page = 1, limit = 20, filters = {}) {
    try {
      const params = {page, limit, ...filters};
      const response = await this.client.get('/api/movies', {params});
      return {
        success: true,
        movies: response.data.movies,
        pagination: response.data.pagination,
      };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || error.message,
      };
    }
  }

  async getMovie(movieId) {
    try {
      const response = await this.client.get(`/api/movies/${movieId}`);
      return {success: true, movie: response.data.movie};
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || error.message,
      };
    }
  }

  async getFeaturedMovies() {
    try {
      const response = await this.client.get('/api/movies/featured');
      return {success: true, movies: response.data.movies};
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || error.message,
      };
    }
  }

  async getRecommendations() {
    try {
      const response = await this.client.get('/api/recommendations');
      return {success: true, movies: response.data.movies};
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || error.message,
      };
    }
  }

  async searchMovies(query, filters = {}) {
    try {
      const params = {q: query, ...filters};
      const response = await this.client.get('/api/search', {params});
      return {success: true, movies: response.data.movies};
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || error.message,
      };
    }
  }

  // Rating and review endpoints
  async rateMovie(movieId, rating) {
    try {
      const response = await this.client.post('/api/rate_movie', {
        movie_id: movieId,
        rating,
      });
      return {success: true, message: response.data.message};
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || error.message,
      };
    }
  }

  async submitReview(movieId, reviewData) {
    try {
      const response = await this.client.post('/api/submit_review', {
        movie_id: movieId,
        ...reviewData,
      });
      return {success: true, review: response.data.review};
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || error.message,
      };
    }
  }

  async getMovieReviews(movieId, page = 1, sort = 'newest') {
    try {
      const params = {page, sort};
      const response = await this.client.get(`/api/movie_reviews/${movieId}`, {
        params,
      });
      return {
        success: true,
        reviews: response.data.reviews,
        pagination: response.data.pagination,
      };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || error.message,
      };
    }
  }

  // Watchlist endpoints
  async getWatchlist() {
    try {
      const response = await this.client.get('/api/watchlist');
      return {success: true, movies: response.data.movies};
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || error.message,
      };
    }
  }

  async addToWatchlist(movieId) {
    try {
      const response = await this.client.post('/api/add_to_watchlist', {
        movie_id: movieId,
      });
      return {success: true, message: response.data.message};
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || error.message,
      };
    }
  }

  async removeFromWatchlist(movieId) {
    try {
      const response = await this.client.delete(`/api/watchlist/${movieId}`);
      return {success: true, message: response.data.message};
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || error.message,
      };
    }
  }

  // Social endpoints
  async getActivityFeed(page = 1, filter = 'all') {
    try {
      const params = {page, filter};
      const response = await this.client.get('/api/activity_feed', {params});
      return {
        success: true,
        activities: response.data.activities,
        pagination: response.data.pagination,
      };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || error.message,
      };
    }
  }

  async followUser(userId) {
    try {
      const response = await this.client.post('/api/follow_user', {
        user_id: userId,
      });
      return {success: true, status: response.data.status};
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || error.message,
      };
    }
  }

  async getUserProfile(userId) {
    try {
      const response = await this.client.get(`/api/user_profile/${userId}`);
      return {success: true, profile: response.data};
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || error.message,
      };
    }
  }

  async discoverUsers() {
    try {
      const response = await this.client.get('/api/discover_users');
      return {success: true, users: response.data.users};
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || error.message,
      };
    }
  }

  // Subscription endpoints
  async createCheckoutSession(planId) {
    try {
      const response = await this.client.post('/api/create_checkout_session', {
        plan_id: planId,
      });
      return {success: true, checkoutUrl: response.data.checkout_url};
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || error.message,
      };
    }
  }

  async cancelSubscription() {
    try {
      const response = await this.client.post('/api/cancel_subscription');
      return {success: true, message: response.data.message};
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || error.message,
      };
    }
  }

  // Utility endpoints
  async getLatestAppVersion() {
    try {
      const response = await this.client.get('/api/app/version');
      return response.data.version;
    } catch (error) {
      return null;
    }
  }

  async reportError(errorData) {
    try {
      await this.client.post('/api/error/report', errorData);
      return {success: true};
    } catch (error) {
      return {success: false};
    }
  }

  // Video streaming
  getVideoStreamUrl(movieId, quality = 'auto') {
    return `${API_BASE_URL}/stream/${movieId}?quality=${quality}&token=${this.authToken}`;
  }

  getImageUrl(imagePath) {
    if (!imagePath) return null;
    if (imagePath.startsWith('http')) return imagePath;
    return `${API_BASE_URL}/static/${imagePath}`;
  }
}

export const ApiService = new ApiServiceClass();
export default ApiService;
