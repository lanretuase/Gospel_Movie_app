/**
 * Offline Service for Gospel Movies Mobile App
 * Handles video downloads, caching, and offline functionality
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import RNFS from 'react-native-fs';
import SQLite from 'react-native-sqlite-storage';
import NetInfo from '@react-native-community/netinfo';
import {ApiService} from './ApiService';

// Storage keys
const OFFLINE_MOVIES_KEY = 'offlineMovies';
const CACHED_DATA_KEY = 'cachedData';
const DOWNLOAD_QUEUE_KEY = 'downloadQueue';

// Database configuration
const DB_NAME = 'GospelMoviesOffline.db';
const DB_VERSION = '1.0';
const DB_DISPLAY_NAME = 'Gospel Movies Offline Database';
const DB_SIZE = 200000;

class OfflineServiceClass {
  constructor() {
    this.db = null;
    this.downloadQueue = [];
    this.activeDownloads = new Map();
    this.maxConcurrentDownloads = 2;
    this.maxStorageSize = 5 * 1024 * 1024 * 1024; // 5GB
  }

  // Initialize offline service
  async initialize() {
    try {
      await this.initializeDatabase();
      await this.loadDownloadQueue();
      await this.cleanupExpiredCache();
      await this.resumePendingDownloads();
    } catch (error) {
      console.error('Error initializing offline service:', error);
    }
  }

  // Database initialization
  async initializeDatabase() {
    return new Promise((resolve, reject) => {
      this.db = SQLite.openDatabase(
        {
          name: DB_NAME,
          version: DB_VERSION,
          displayName: DB_DISPLAY_NAME,
          size: DB_SIZE,
        },
        () => {
          console.log('Offline database opened successfully');
          this.createTables().then(resolve).catch(reject);
        },
        (error) => {
          console.error('Error opening offline database:', error);
          reject(error);
        }
      );
    });
  }

  // Create database tables
  async createTables() {
    const queries = [
      `CREATE TABLE IF NOT EXISTS offline_movies (
        id INTEGER PRIMARY KEY,
        movie_id INTEGER UNIQUE,
        title TEXT,
        description TEXT,
        thumbnail_path TEXT,
        video_path TEXT,
        quality TEXT,
        file_size INTEGER,
        download_date INTEGER,
        last_accessed INTEGER,
        metadata TEXT
      )`,
      `CREATE TABLE IF NOT EXISTS cached_responses (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        url TEXT UNIQUE,
        response_data TEXT,
        cached_at INTEGER,
        expires_at INTEGER
      )`,
      `CREATE TABLE IF NOT EXISTS download_progress (
        movie_id INTEGER PRIMARY KEY,
        progress REAL,
        total_size INTEGER,
        downloaded_size INTEGER,
        status TEXT,
        error_message TEXT,
        created_at INTEGER,
        updated_at INTEGER
      )`
    ];

    for (const query of queries) {
      await this.executeQuery(query);
    }
  }

  // Execute database query
  executeQuery(query, params = []) {
    return new Promise((resolve, reject) => {
      this.db.transaction((tx) => {
        tx.executeSql(
          query,
          params,
          (tx, results) => resolve(results),
          (tx, error) => reject(error)
        );
      });
    });
  }

  // Download video for offline viewing
  async downloadVideo(movieId, movieData, quality = '720p') {
    try {
      // Check if already downloaded
      const existingVideo = await this.getOfflineVideo(movieId);
      if (existingVideo) {
        return {success: false, error: 'Video already downloaded'};
      }

      // Check storage space
      const hasSpace = await this.checkStorageSpace(movieData.file_size);
      if (!hasSpace) {
        return {success: false, error: 'Insufficient storage space'};
      }

      // Add to download queue
      const downloadItem = {
        movieId,
        movieData,
        quality,
        status: 'queued',
        progress: 0,
        createdAt: Date.now(),
      };

      this.downloadQueue.push(downloadItem);
      await this.saveDownloadQueue();

      // Start download if not at max concurrent downloads
      if (this.activeDownloads.size < this.maxConcurrentDownloads) {
        this.processDownloadQueue();
      }

      return {success: true, message: 'Download started'};
    } catch (error) {
      console.error('Error starting download:', error);
      return {success: false, error: error.message};
    }
  }

  // Process download queue
  async processDownloadQueue() {
    while (
      this.downloadQueue.length > 0 &&
      this.activeDownloads.size < this.maxConcurrentDownloads
    ) {
      const downloadItem = this.downloadQueue.shift();
      if (downloadItem.status === 'queued') {
        this.startDownload(downloadItem);
      }
    }
  }

  // Start individual download
  async startDownload(downloadItem) {
    const {movieId, movieData, quality} = downloadItem;
    
    try {
      // Mark as active
      this.activeDownloads.set(movieId, downloadItem);
      downloadItem.status = 'downloading';

      // Create download directory
      const downloadDir = `${RNFS.DocumentDirectoryPath}/downloads`;
      await RNFS.mkdir(downloadDir);

      // Download video file
      const videoUrl = ApiService.getVideoStreamUrl(movieId, quality);
      const videoPath = `${downloadDir}/movie_${movieId}_${quality}.mp4`;
      
      const downloadResult = await RNFS.downloadFile({
        fromUrl: videoUrl,
        toFile: videoPath,
        headers: {
          Authorization: `Bearer ${ApiService.getAuthToken()}`,
        },
        progressDivider: 10,
        progress: (res) => {
          const progress = (res.bytesWritten / res.contentLength) * 100;
          this.updateDownloadProgress(movieId, progress, res.contentLength, res.bytesWritten);
        },
      }).promise;

      if (downloadResult.statusCode === 200) {
        // Download thumbnail
        const thumbnailPath = await this.downloadThumbnail(movieId, movieData.thumbnail);

        // Save to database
        await this.saveOfflineMovie({
          movieId,
          title: movieData.title,
          description: movieData.description,
          thumbnailPath,
          videoPath,
          quality,
          fileSize: downloadResult.bytesWritten,
          downloadDate: Date.now(),
          lastAccessed: Date.now(),
          metadata: JSON.stringify(movieData),
        });

        // Clean up
        this.activeDownloads.delete(movieId);
        await this.removeDownloadProgress(movieId);

        console.log(`Download completed for movie ${movieId}`);
      } else {
        throw new Error(`Download failed with status ${downloadResult.statusCode}`);
      }
    } catch (error) {
      console.error(`Download failed for movie ${movieId}:`, error);
      
      // Update download status
      downloadItem.status = 'failed';
      downloadItem.error = error.message;
      
      this.activeDownloads.delete(movieId);
      await this.updateDownloadProgress(movieId, 0, 0, 0, 'failed', error.message);
    }

    // Process next item in queue
    this.processDownloadQueue();
  }

  // Download thumbnail
  async downloadThumbnail(movieId, thumbnailUrl) {
    try {
      if (!thumbnailUrl) return null;

      const thumbnailDir = `${RNFS.DocumentDirectoryPath}/thumbnails`;
      await RNFS.mkdir(thumbnailDir);

      const thumbnailPath = `${thumbnailDir}/movie_${movieId}_thumb.jpg`;
      const fullThumbnailUrl = ApiService.getImageUrl(thumbnailUrl);

      await RNFS.downloadFile({
        fromUrl: fullThumbnailUrl,
        toFile: thumbnailPath,
      }).promise;

      return thumbnailPath;
    } catch (error) {
      console.error('Error downloading thumbnail:', error);
      return null;
    }
  }

  // Save offline movie to database
  async saveOfflineMovie(movieData) {
    const query = `
      INSERT OR REPLACE INTO offline_movies 
      (movie_id, title, description, thumbnail_path, video_path, quality, file_size, download_date, last_accessed, metadata)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;
    
    const params = [
      movieData.movieId,
      movieData.title,
      movieData.description,
      movieData.thumbnailPath,
      movieData.videoPath,
      movieData.quality,
      movieData.fileSize,
      movieData.downloadDate,
      movieData.lastAccessed,
      movieData.metadata,
    ];

    await this.executeQuery(query, params);
  }

  // Get offline video
  async getOfflineVideo(movieId) {
    try {
      const query = 'SELECT * FROM offline_movies WHERE movie_id = ?';
      const results = await this.executeQuery(query, [movieId]);
      
      if (results.rows.length > 0) {
        const movie = results.rows.item(0);
        
        // Check if file still exists
        const fileExists = await RNFS.exists(movie.video_path);
        if (!fileExists) {
          // Remove from database if file doesn't exist
          await this.removeOfflineMovie(movieId);
          return null;
        }

        // Update last accessed time
        await this.updateLastAccessed(movieId);
        
        return {
          movieId: movie.movie_id,
          title: movie.title,
          description: movie.description,
          thumbnailPath: movie.thumbnail_path,
          localPath: movie.video_path,
          quality: movie.quality,
          fileSize: movie.file_size,
          downloadDate: movie.download_date,
          metadata: JSON.parse(movie.metadata || '{}'),
        };
      }
      
      return null;
    } catch (error) {
      console.error('Error getting offline video:', error);
      return null;
    }
  }

  // Get all offline movies
  async getOfflineMovies() {
    try {
      const query = 'SELECT * FROM offline_movies ORDER BY last_accessed DESC';
      const results = await this.executeQuery(query);
      
      const movies = [];
      for (let i = 0; i < results.rows.length; i++) {
        const movie = results.rows.item(i);
        
        // Check if file still exists
        const fileExists = await RNFS.exists(movie.video_path);
        if (fileExists) {
          movies.push({
            movieId: movie.movie_id,
            title: movie.title,
            description: movie.description,
            thumbnailPath: movie.thumbnail_path,
            localPath: movie.video_path,
            quality: movie.quality,
            fileSize: movie.file_size,
            downloadDate: movie.download_date,
            metadata: JSON.parse(movie.metadata || '{}'),
          });
        } else {
          // Remove from database if file doesn't exist
          await this.removeOfflineMovie(movie.movie_id);
        }
      }
      
      return movies;
    } catch (error) {
      console.error('Error getting offline movies:', error);
      return [];
    }
  }

  // Remove offline movie
  async removeOfflineMovie(movieId) {
    try {
      // Get movie data first
      const movie = await this.getOfflineVideo(movieId);
      
      if (movie) {
        // Delete files
        if (await RNFS.exists(movie.localPath)) {
          await RNFS.unlink(movie.localPath);
        }
        
        if (movie.thumbnailPath && await RNFS.exists(movie.thumbnailPath)) {
          await RNFS.unlink(movie.thumbnailPath);
        }
      }
      
      // Remove from database
      const query = 'DELETE FROM offline_movies WHERE movie_id = ?';
      await this.executeQuery(query, [movieId]);
      
      return {success: true};
    } catch (error) {
      console.error('Error removing offline movie:', error);
      return {success: false, error: error.message};
    }
  }

  // Update last accessed time
  async updateLastAccessed(movieId) {
    const query = 'UPDATE offline_movies SET last_accessed = ? WHERE movie_id = ?';
    await this.executeQuery(query, [Date.now(), movieId]);
  }

  // Check storage space
  async checkStorageSpace(requiredSize) {
    try {
      const freeSpace = await RNFS.getFSInfo();
      const currentUsage = await this.getCurrentStorageUsage();
      
      return (currentUsage + requiredSize) <= this.maxStorageSize &&
             requiredSize <= freeSpace.freeSpace;
    } catch (error) {
      console.error('Error checking storage space:', error);
      return false;
    }
  }

  // Get current storage usage
  async getCurrentStorageUsage() {
    try {
      const query = 'SELECT SUM(file_size) as total_size FROM offline_movies';
      const results = await this.executeQuery(query);
      
      if (results.rows.length > 0) {
        return results.rows.item(0).total_size || 0;
      }
      
      return 0;
    } catch (error) {
      console.error('Error getting storage usage:', error);
      return 0;
    }
  }

  // Cache API responses
  async cacheResponse(config, responseData) {
    try {
      const url = config.url;
      const cacheKey = this.generateCacheKey(url, config.params);
      const expiresAt = Date.now() + (24 * 60 * 60 * 1000); // 24 hours
      
      const query = `
        INSERT OR REPLACE INTO cached_responses 
        (url, response_data, cached_at, expires_at)
        VALUES (?, ?, ?, ?)
      `;
      
      await this.executeQuery(query, [
        cacheKey,
        JSON.stringify(responseData),
        Date.now(),
        expiresAt,
      ]);
    } catch (error) {
      console.error('Error caching response:', error);
    }
  }

  // Get cached response
  async getCachedResponse(config) {
    try {
      const url = config.url;
      const cacheKey = this.generateCacheKey(url, config.params);
      
      const query = 'SELECT * FROM cached_responses WHERE url = ? AND expires_at > ?';
      const results = await this.executeQuery(query, [cacheKey, Date.now()]);
      
      if (results.rows.length > 0) {
        const cached = results.rows.item(0);
        return JSON.parse(cached.response_data);
      }
      
      return null;
    } catch (error) {
      console.error('Error getting cached response:', error);
      return null;
    }
  }

  // Generate cache key
  generateCacheKey(url, params) {
    const paramString = params ? JSON.stringify(params) : '';
    return `${url}${paramString}`;
  }

  // Clean up expired cache
  async cleanupExpiredCache() {
    try {
      const query = 'DELETE FROM cached_responses WHERE expires_at < ?';
      await this.executeQuery(query, [Date.now()]);
    } catch (error) {
      console.error('Error cleaning up cache:', error);
    }
  }

  // Download progress management
  async updateDownloadProgress(movieId, progress, totalSize, downloadedSize, status = 'downloading', errorMessage = null) {
    const query = `
      INSERT OR REPLACE INTO download_progress 
      (movie_id, progress, total_size, downloaded_size, status, error_message, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, COALESCE((SELECT created_at FROM download_progress WHERE movie_id = ?), ?), ?)
    `;
    
    const now = Date.now();
    await this.executeQuery(query, [
      movieId, progress, totalSize, downloadedSize, status, errorMessage, movieId, now, now
    ]);
  }

  async getDownloadProgress(movieId) {
    try {
      const query = 'SELECT * FROM download_progress WHERE movie_id = ?';
      const results = await this.executeQuery(query, [movieId]);
      
      if (results.rows.length > 0) {
        return results.rows.item(0);
      }
      
      return null;
    } catch (error) {
      console.error('Error getting download progress:', error);
      return null;
    }
  }

  async removeDownloadProgress(movieId) {
    const query = 'DELETE FROM download_progress WHERE movie_id = ?';
    await this.executeQuery(query, [movieId]);
  }

  // Download queue management
  async saveDownloadQueue() {
    try {
      await AsyncStorage.setItem(DOWNLOAD_QUEUE_KEY, JSON.stringify(this.downloadQueue));
    } catch (error) {
      console.error('Error saving download queue:', error);
    }
  }

  async loadDownloadQueue() {
    try {
      const queueData = await AsyncStorage.getItem(DOWNLOAD_QUEUE_KEY);
      if (queueData) {
        this.downloadQueue = JSON.parse(queueData);
      }
    } catch (error) {
      console.error('Error loading download queue:', error);
    }
  }

  async resumePendingDownloads() {
    try {
      // Check for downloads that were interrupted
      const query = 'SELECT * FROM download_progress WHERE status = ?';
      const results = await this.executeQuery(query, ['downloading']);
      
      for (let i = 0; i < results.rows.length; i++) {
        const download = results.rows.item(i);
        // Add back to queue for retry
        this.downloadQueue.push({
          movieId: download.movie_id,
          status: 'queued',
          progress: 0,
          createdAt: download.created_at,
        });
      }
      
      await this.saveDownloadQueue();
      this.processDownloadQueue();
    } catch (error) {
      console.error('Error resuming downloads:', error);
    }
  }

  // Cache home data
  async cacheHomeData(data) {
    try {
      await AsyncStorage.setItem(CACHED_DATA_KEY, JSON.stringify({
        ...data,
        cachedAt: Date.now(),
      }));
    } catch (error) {
      console.error('Error caching home data:', error);
    }
  }

  async getCachedHomeData() {
    try {
      const cachedData = await AsyncStorage.getItem(CACHED_DATA_KEY);
      if (cachedData) {
        const data = JSON.parse(cachedData);
        // Check if cache is still valid (24 hours)
        if (Date.now() - data.cachedAt < 24 * 60 * 60 * 1000) {
          return data;
        }
      }
      return null;
    } catch (error) {
      console.error('Error getting cached home data:', error);
      return null;
    }
  }

  // Clear user data
  async clearUserData() {
    try {
      await AsyncStorage.multiRemove([CACHED_DATA_KEY, DOWNLOAD_QUEUE_KEY]);
      
      // Clear database
      await this.executeQuery('DELETE FROM cached_responses');
      await this.executeQuery('DELETE FROM download_progress');
      
      this.downloadQueue = [];
      this.activeDownloads.clear();
    } catch (error) {
      console.error('Error clearing user data:', error);
    }
  }

  // Sync offline data when connection is restored
  async syncOfflineData() {
    try {
      const netInfo = await NetInfo.fetch();
      if (!netInfo.isConnected) return;

      // Sync viewing progress for offline videos
      const offlineMovies = await this.getOfflineMovies();
      for (const movie of offlineMovies) {
        // This would sync any viewing progress or other data
        // Implementation depends on your sync requirements
      }
    } catch (error) {
      console.error('Error syncing offline data:', error);
    }
  }
}

export const OfflineService = new OfflineServiceClass();
export default OfflineService;
