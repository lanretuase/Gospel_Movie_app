/**
 * Home Screen - Main landing page for Gospel Movies app
 * Features: Hero section, featured movies, recommendations, categories
 */

import React, {useState, useEffect, useContext, useCallback} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  Dimensions,
  StatusBar,
  Alert,
} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';
import LinearGradient from 'react-native-linear-gradient';

// Components
import HeroSection from '../../components/home/HeroSection';
import MovieRow from '../../components/movies/MovieRow';
import CategoryRow from '../../components/movies/CategoryRow';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorMessage from '../../components/common/ErrorMessage';
import SearchHeader from '../../components/common/SearchHeader';

// Services
import {ApiService} from '../../services/ApiService';
import {OfflineService} from '../../services/OfflineService';

// Context
import {AuthContext} from '../../context/AuthContext';
import {AppContext} from '../../context/AppContext';

// Theme
import {Colors, Fonts, Spacing, Layout} from '../../theme/Theme';

const {width: screenWidth} = Dimensions.get('window');

const HomeScreen = ({navigation}) => {
  const {user} = useContext(AuthContext);
  const {isConnected} = useContext(AppContext);
  
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState(null);
  
  // Data state
  const [featuredMovies, setFeaturedMovies] = useState([]);
  const [recommendedMovies, setRecommendedMovies] = useState([]);
  const [recentlyAdded, setRecentlyAdded] = useState([]);
  const [topRated, setTopRated] = useState([]);
  const [genres, setGenres] = useState([]);
  const [heroMovie, setHeroMovie] = useState(null);

  // Load initial data
  useFocusEffect(
    useCallback(() => {
      loadHomeData();
    }, [])
  );

  const loadHomeData = async () => {
    try {
      setError(null);
      
      // Load data in parallel for better performance
      const [
        featuredResponse,
        recommendedResponse,
        recentResponse,
        topRatedResponse,
        genresResponse,
      ] = await Promise.allSettled([
        ApiService.getFeaturedMovies(),
        ApiService.getRecommendations(),
        ApiService.getMovies(1, 10, {sort: 'newest'}),
        ApiService.getMovies(1, 10, {sort: 'rating'}),
        ApiService.getGenres(),
      ]);

      // Process featured movies
      if (featuredResponse.status === 'fulfilled' && featuredResponse.value.success) {
        const featured = featuredResponse.value.movies;
        setFeaturedMovies(featured);
        
        // Set hero movie (first featured movie)
        if (featured.length > 0) {
          setHeroMovie(featured[0]);
        }
      }

      // Process recommendations
      if (recommendedResponse.status === 'fulfilled' && recommendedResponse.value.success) {
        setRecommendedMovies(recommendedResponse.value.movies);
      }

      // Process recently added
      if (recentResponse.status === 'fulfilled' && recentResponse.value.success) {
        setRecentlyAdded(recentResponse.value.movies);
      }

      // Process top rated
      if (topRatedResponse.status === 'fulfilled' && topRatedResponse.value.success) {
        setTopRated(topRatedResponse.value.movies);
      }

      // Process genres
      if (genresResponse.status === 'fulfilled' && genresResponse.value.success) {
        setGenres(genresResponse.value.genres);
      }

      // Cache data for offline use
      await OfflineService.cacheHomeData({
        featured: featuredMovies,
        recommended: recommendedMovies,
        recent: recentlyAdded,
        topRated: topRated,
        genres: genres,
      });

    } catch (error) {
      console.error('Error loading home data:', error);
      
      // Try to load from offline cache
      const cachedData = await OfflineService.getCachedHomeData();
      if (cachedData) {
        setFeaturedMovies(cachedData.featured || []);
        setRecommendedMovies(cachedData.recommended || []);
        setRecentlyAdded(cachedData.recent || []);
        setTopRated(cachedData.topRated || []);
        setGenres(cachedData.genres || []);
        
        if (cachedData.featured && cachedData.featured.length > 0) {
          setHeroMovie(cachedData.featured[0]);
        }
      } else {
        setError('Failed to load content. Please check your connection and try again.');
      }
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  const handleRefresh = () => {
    setIsRefreshing(true);
    loadHomeData();
  };

  const handleMoviePress = (movie) => {
    navigation.navigate('MovieDetail', {movieId: movie.id, movie});
  };

  const handleGenrePress = (genre) => {
    navigation.navigate('Movies', {genre: genre.name});
  };

  const handleSearchPress = () => {
    navigation.navigate('Search');
  };

  const handleSeeAllPress = (section) => {
    switch (section) {
      case 'featured':
        navigation.navigate('Movies', {featured: true});
        break;
      case 'recommended':
        navigation.navigate('Movies', {recommended: true});
        break;
      case 'recent':
        navigation.navigate('Movies', {sort: 'newest'});
        break;
      case 'topRated':
        navigation.navigate('Movies', {sort: 'rating'});
        break;
      default:
        navigation.navigate('Movies');
    }
  };

  const handlePlayPress = (movie) => {
    // Check subscription access
    if (movie.requiresSubscription && user.subscription_tier === 'free') {
      Alert.alert(
        'Subscription Required',
        'This movie requires a premium subscription to watch.',
        [
          {text: 'Cancel', style: 'cancel'},
          {
            text: 'Subscribe',
            onPress: () => navigation.navigate('Subscription'),
          },
        ]
      );
      return;
    }

    navigation.navigate('VideoPlayer', {movieId: movie.id, movie});
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <LoadingSpinner size="large" />
        <Text style={styles.loadingText}>Loading your movies...</Text>
      </View>
    );
  }

  if (error && !isConnected) {
    return (
      <View style={styles.errorContainer}>
        <ErrorMessage
          message="You're offline. Some content may not be available."
          onRetry={handleRefresh}
          showRetry={false}
        />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={Colors.background} />
      
      {/* Search Header */}
      <SearchHeader
        onSearchPress={handleSearchPress}
        title="Gospel Movies"
        showProfile={true}
        onProfilePress={() => navigation.navigate('Profile')}
      />

      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor={Colors.primary}
            colors={[Colors.primary]}
          />
        }>
        
        {/* Hero Section */}
        {heroMovie && (
          <HeroSection
            movie={heroMovie}
            onPlayPress={() => handlePlayPress(heroMovie)}
            onInfoPress={() => handleMoviePress(heroMovie)}
          />
        )}

        {/* Content Sections */}
        <View style={styles.contentContainer}>
          
          {/* Personalized Recommendations */}
          {recommendedMovies.length > 0 && (
            <MovieRow
              title="Recommended for You"
              movies={recommendedMovies}
              onMoviePress={handleMoviePress}
              onSeeAllPress={() => handleSeeAllPress('recommended')}
              showSeeAll={true}
            />
          )}

          {/* Featured Movies */}
          {featuredMovies.length > 0 && (
            <MovieRow
              title="Featured Movies"
              movies={featuredMovies}
              onMoviePress={handleMoviePress}
              onSeeAllPress={() => handleSeeAllPress('featured')}
              showSeeAll={true}
            />
          )}

          {/* Recently Added */}
          {recentlyAdded.length > 0 && (
            <MovieRow
              title="Recently Added"
              movies={recentlyAdded}
              onMoviePress={handleMoviePress}
              onSeeAllPress={() => handleSeeAllPress('recent')}
              showSeeAll={true}
            />
          )}

          {/* Top Rated */}
          {topRated.length > 0 && (
            <MovieRow
              title="Top Rated"
              movies={topRated}
              onMoviePress={handleMoviePress}
              onSeeAllPress={() => handleSeeAllPress('topRated')}
              showSeeAll={true}
            />
          )}

          {/* Browse by Genre */}
          {genres.length > 0 && (
            <CategoryRow
              title="Browse by Genre"
              categories={genres}
              onCategoryPress={handleGenrePress}
            />
          )}

          {/* Offline Notice */}
          {!isConnected && (
            <View style={styles.offlineNotice}>
              <Text style={styles.offlineText}>
                You're viewing cached content. Connect to internet for latest updates.
              </Text>
            </View>
          )}

        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollView: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.background,
  },
  loadingText: {
    color: Colors.textSecondary,
    fontSize: Fonts.base,
    fontFamily: Fonts.medium,
    marginTop: Spacing.md,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.background,
    padding: Spacing.lg,
  },
  contentContainer: {
    paddingBottom: Spacing.xl,
  },
  offlineNotice: {
    backgroundColor: Colors.warning,
    margin: Spacing.md,
    padding: Spacing.md,
    borderRadius: 8,
    alignItems: 'center',
  },
  offlineText: {
    color: Colors.background,
    fontSize: Fonts.sm,
    fontFamily: Fonts.medium,
    textAlign: 'center',
  },
});

export default HomeScreen;
