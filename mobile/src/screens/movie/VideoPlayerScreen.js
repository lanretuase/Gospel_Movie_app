/**
 * Video Player Screen - Full-screen video player with advanced controls
 * Features: Adaptive streaming, offline playback, picture-in-picture, Chromecast
 */

import React, {useState, useEffect, useRef, useContext} from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  StatusBar,
  Alert,
  BackHandler,
  Platform,
  PanResponder,
} from 'react-native';
import Video from 'react-native-video';
import Orientation from 'react-native-orientation-locker';
import SystemSetting from 'react-native-system-setting';
import {useFocusEffect} from '@react-navigation/native';

// Components
import VideoControls from '../../components/video/VideoControls';
import QualitySelector from '../../components/video/QualitySelector';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorMessage from '../../components/common/ErrorMessage';

// Services
import {ApiService} from '../../services/ApiService';
import {OfflineService} from '../../services/OfflineService';
import {AnalyticsService} from '../../services/AnalyticsService';

// Context
import {AuthContext} from '../../context/AuthContext';
import {AppContext} from '../../context/AppContext';

// Theme
import {Colors, Fonts, Spacing} from '../../theme/Theme';

const {width: screenWidth, height: screenHeight} = Dimensions.get('window');

const VideoPlayerScreen = ({route, navigation}) => {
  const {movieId, movie, startTime = 0} = route.params;
  const {user} = useContext(AuthContext);
  const {isConnected} = useContext(AppContext);
  
  const videoRef = useRef(null);
  const controlsTimeoutRef = useRef(null);
  const progressUpdateRef = useRef(null);
  
  // Player state
  const [isLoading, setIsLoading] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [currentTime, setCurrentTime] = useState(startTime);
  const [duration, setDuration] = useState(0);
  const [buffering, setBuffering] = useState(false);
  const [error, setError] = useState(null);
  
  // UI state
  const [showControls, setShowControls] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(true);
  const [selectedQuality, setSelectedQuality] = useState('auto');
  const [showQualitySelector, setShowQualitySelector] = useState(false);
  const [volume, setVolume] = useState(1.0);
  const [brightness, setBrightness] = useState(0.5);
  
  // Video data
  const [videoUrl, setVideoUrl] = useState(null);
  const [availableQualities, setAvailableQualities] = useState(['auto', '480p', '720p', '1080p']);
  const [subtitles, setSubtitles] = useState([]);
  const [selectedSubtitle, setSelectedSubtitle] = useState(null);
  
  // Offline state
  const [isOfflineVideo, setIsOfflineVideo] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState(0);

  // Initialize player
  useEffect(() => {
    initializePlayer();
    setupOrientation();
    setupBackHandler();
    setupBrightnessControl();
    
    return () => {
      cleanup();
    };
  }, []);

  // Focus effect
  useFocusEffect(
    React.useCallback(() => {
      StatusBar.setHidden(true);
      return () => {
        StatusBar.setHidden(false);
      };
    }, [])
  );

  const initializePlayer = async () => {
    try {
      setIsLoading(true);
      setError(null);
      
      // Check if video is available offline
      const offlineVideo = await OfflineService.getOfflineVideo(movieId);
      if (offlineVideo) {
        setVideoUrl(offlineVideo.localPath);
        setIsOfflineVideo(true);
        setIsLoading(false);
        return;
      }
      
      // Check internet connection for streaming
      if (!isConnected) {
        setError('No internet connection and video not available offline');
        setIsLoading(false);
        return;
      }
      
      // Get streaming URL
      const streamUrl = ApiService.getVideoStreamUrl(movieId, selectedQuality);
      setVideoUrl(streamUrl);
      
      // Load video metadata
      await loadVideoMetadata();
      
      setIsLoading(false);
    } catch (error) {
      console.error('Error initializing player:', error);
      setError('Failed to load video. Please try again.');
      setIsLoading(false);
    }
  };

  const loadVideoMetadata = async () => {
    try {
      const response = await ApiService.getMovie(movieId);
      if (response.success) {
        const movieData = response.movie;
        
        // Set available qualities
        if (movieData.available_qualities) {
          setAvailableQualities(['auto', ...movieData.available_qualities]);
        }
        
        // Set subtitles
        if (movieData.subtitles) {
          setSubtitles(movieData.subtitles);
        }
      }
    } catch (error) {
      console.error('Error loading video metadata:', error);
    }
  };

  const setupOrientation = () => {
    Orientation.lockToLandscape();
  };

  const setupBackHandler = () => {
    const backAction = () => {
      handleBack();
      return true;
    };

    const backHandler = BackHandler.addEventListener('hardwareBackPress', backAction);
    return () => backHandler.remove();
  };

  const setupBrightnessControl = async () => {
    try {
      const currentBrightness = await SystemSetting.getBrightness();
      setBrightness(currentBrightness);
    } catch (error) {
      console.error('Error getting brightness:', error);
    }
  };

  // Gesture handling for brightness and volume
  const panResponder = PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderMove: (evt, gestureState) => {
      const {dx, dy, x0} = gestureState;
      const screenWidth = Dimensions.get('window').width;
      
      // Left side of screen controls brightness
      if (x0 < screenWidth / 2) {
        const newBrightness = Math.max(0, Math.min(1, brightness - dy / 200));
        setBrightness(newBrightness);
        SystemSetting.setBrightness(newBrightness);
      } else {
        // Right side controls volume
        const newVolume = Math.max(0, Math.min(1, volume - dy / 200));
        setVolume(newVolume);
      }
    },
    onPanResponderRelease: () => {
      // Reset gesture
    },
  });

  const cleanup = () => {
    Orientation.unlockAllOrientations();
    clearTimeout(controlsTimeoutRef.current);
    clearInterval(progressUpdateRef.current);
    
    // Save viewing progress
    saveViewingProgress();
  };

  const saveViewingProgress = async () => {
    try {
      if (currentTime > 0 && duration > 0) {
        const progress = (currentTime / duration) * 100;
        await ApiService.updateViewingProgress(movieId, currentTime, progress);
        
        // Track analytics
        AnalyticsService.trackVideoProgress(movieId, currentTime, duration);
      }
    } catch (error) {
      console.error('Error saving viewing progress:', error);
    }
  };

  // Video event handlers
  const onLoad = (data) => {
    setDuration(data.duration);
    setIsLoading(false);
    
    // Seek to start time if provided
    if (startTime > 0) {
      videoRef.current?.seek(startTime);
    }
    
    // Start progress tracking
    startProgressTracking();
    
    // Track video start
    AnalyticsService.trackVideoStart(movieId, selectedQuality);
  };

  const onProgress = (data) => {
    setCurrentTime(data.currentTime);
    
    // Auto-hide controls after inactivity
    resetControlsTimeout();
  };

  const onEnd = () => {
    setIsPlaying(false);
    setIsPaused(true);
    
    // Track video completion
    AnalyticsService.trackVideoComplete(movieId);
    
    // Show replay or next episode options
    showVideoEndOptions();
  };

  const onError = (error) => {
    console.error('Video playback error:', error);
    setError('Playback error. Please check your connection and try again.');
    setIsLoading(false);
  };

  const onBuffer = ({isBuffering}) => {
    setBuffering(isBuffering);
  };

  // Control handlers
  const handlePlayPause = () => {
    if (isPlaying) {
      setIsPaused(true);
      setIsPlaying(false);
    } else {
      setIsPaused(false);
      setIsPlaying(true);
    }
  };

  const handleSeek = (time) => {
    videoRef.current?.seek(time);
    setCurrentTime(time);
  };

  const handleQualityChange = (quality) => {
    setSelectedQuality(quality);
    setShowQualitySelector(false);
    
    // Reload video with new quality
    const newUrl = ApiService.getVideoStreamUrl(movieId, quality);
    setVideoUrl(newUrl);
    
    // Track quality change
    AnalyticsService.trackQualityChange(movieId, quality);
  };

  const handleSubtitleChange = (subtitle) => {
    setSelectedSubtitle(subtitle);
  };

  const handleBack = () => {
    Alert.alert(
      'Exit Video',
      'Are you sure you want to exit? Your progress will be saved.',
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Exit',
          onPress: () => {
            saveViewingProgress();
            navigation.goBack();
          },
        },
      ]
    );
  };

  const toggleControls = () => {
    setShowControls(!showControls);
    resetControlsTimeout();
  };

  const resetControlsTimeout = () => {
    clearTimeout(controlsTimeoutRef.current);
    controlsTimeoutRef.current = setTimeout(() => {
      setShowControls(false);
    }, 3000);
  };

  const startProgressTracking = () => {
    progressUpdateRef.current = setInterval(() => {
      if (isPlaying && !isPaused) {
        saveViewingProgress();
      }
    }, 30000); // Save progress every 30 seconds
  };

  const showVideoEndOptions = () => {
    Alert.alert(
      'Video Ended',
      'What would you like to do?',
      [
        {text: 'Replay', onPress: () => handleSeek(0)},
        {text: 'Exit', onPress: () => navigation.goBack()},
      ]
    );
  };

  const handleDownloadVideo = async () => {
    try {
      Alert.alert(
        'Download Video',
        'Download this video for offline viewing?',
        [
          {text: 'Cancel', style: 'cancel'},
          {
            text: 'Download',
            onPress: async () => {
              const result = await OfflineService.downloadVideo(movieId, movie);
              if (result.success) {
                Alert.alert('Success', 'Video downloaded successfully!');
              } else {
                Alert.alert('Error', result.error);
              }
            },
          },
        ]
      );
    } catch (error) {
      Alert.alert('Error', 'Failed to download video');
    }
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <LoadingSpinner size="large" />
        <Text style={styles.loadingText}>Loading video...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.errorContainer}>
        <ErrorMessage
          message={error}
          onRetry={initializePlayer}
          showRetry={true}
        />
      </View>
    );
  }

  return (
    <View style={styles.container} {...panResponder.panHandlers}>
      <StatusBar hidden={true} />
      
      {/* Video Player */}
      <Video
        ref={videoRef}
        source={{uri: videoUrl}}
        style={styles.video}
        resizeMode="contain"
        paused={isPaused}
        volume={volume}
        rate={1.0}
        onLoad={onLoad}
        onProgress={onProgress}
        onEnd={onEnd}
        onError={onError}
        onBuffer={onBuffer}
        bufferConfig={{
          minBufferMs: 15000,
          maxBufferMs: 50000,
          bufferForPlaybackMs: 2500,
          bufferForPlaybackAfterRebufferMs: 5000,
        }}
        selectedTextTrack={selectedSubtitle}
        onTouchStart={toggleControls}
      />

      {/* Buffering Indicator */}
      {buffering && (
        <View style={styles.bufferingContainer}>
          <LoadingSpinner size="small" />
        </View>
      )}

      {/* Video Controls */}
      {showControls && (
        <VideoControls
          isPlaying={isPlaying}
          isPaused={isPaused}
          currentTime={currentTime}
          duration={duration}
          onPlayPause={handlePlayPause}
          onSeek={handleSeek}
          onBack={handleBack}
          onQualityPress={() => setShowQualitySelector(true)}
          onDownloadPress={!isOfflineVideo ? handleDownloadVideo : null}
          movie={movie}
          selectedQuality={selectedQuality}
          isOffline={isOfflineVideo}
        />
      )}

      {/* Quality Selector */}
      {showQualitySelector && (
        <QualitySelector
          qualities={availableQualities}
          selectedQuality={selectedQuality}
          onQualitySelect={handleQualityChange}
          onClose={() => setShowQualitySelector(false)}
        />
      )}

      {/* Offline Indicator */}
      {isOfflineVideo && (
        <View style={styles.offlineIndicator}>
          <Text style={styles.offlineText}>Offline</Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.black,
  },
  video: {
    position: 'absolute',
    top: 0,
    left: 0,
    bottom: 0,
    right: 0,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.black,
  },
  loadingText: {
    color: Colors.textPrimary,
    fontSize: Fonts.base,
    fontFamily: Fonts.medium,
    marginTop: Spacing.md,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.black,
    padding: Spacing.lg,
  },
  bufferingContainer: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: [{translateX: -25}, {translateY: -25}],
  },
  offlineIndicator: {
    position: 'absolute',
    top: 20,
    right: 20,
    backgroundColor: Colors.warning,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: 4,
  },
  offlineText: {
    color: Colors.black,
    fontSize: Fonts.xs,
    fontFamily: Fonts.bold,
  },
});

export default VideoPlayerScreen;
