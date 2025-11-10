/**
 * Movie Card Component - Individual movie display card
 */

import React from 'react';
import {View, Text, StyleSheet, TouchableOpacity, Image} from 'react-native';
import FastImage from 'react-native-fast-image';
import Icon from 'react-native-vector-icons/MaterialIcons';
import {Colors, Fonts, Spacing, BorderRadius, Layout} from '../../theme/Theme';
import {ApiService} from '../../services/ApiService';

const MovieCard = ({movie, onPress, style, showRating = true, showTitle = true}) => {
  const imageUrl = ApiService.getImageUrl(movie.thumbnail || movie.poster);
  
  const renderRating = () => {
    if (!showRating || !movie.average_rating) return null;
    
    return (
      <View style={styles.ratingContainer}>
        <Icon name="star" size={12} color={Colors.secondary} />
        <Text style={styles.ratingText}>
          {movie.average_rating.toFixed(1)}
        </Text>
      </View>
    );
  };

  return (
    <TouchableOpacity
      style={[styles.container, style]}
      onPress={onPress}
      activeOpacity={0.8}>
      
      {/* Movie Poster */}
      <View style={styles.imageContainer}>
        {imageUrl ? (
          <FastImage
            source={{uri: imageUrl}}
            style={styles.image}
            resizeMode={FastImage.resizeMode.cover}
          />
        ) : (
          <View style={[styles.image, styles.placeholderImage]}>
            <Icon name="movie" size={40} color={Colors.textMuted} />
          </View>
        )}
        
        {/* Premium Badge */}
        {movie.requiresSubscription && (
          <View style={styles.premiumBadge}>
            <Icon name="star" size={12} color={Colors.secondary} />
          </View>
        )}
        
        {/* Rating Overlay */}
        {renderRating()}
      </View>

      {/* Movie Title */}
      {showTitle && (
        <Text style={styles.title} numberOfLines={2}>
          {movie.title}
        </Text>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    width: Layout.movieCardWidth,
    marginRight: Spacing.md,
  },
  imageContainer: {
    position: 'relative',
    borderRadius: BorderRadius.md,
    overflow: 'hidden',
  },
  image: {
    width: Layout.movieCardWidth,
    height: Layout.movieCardHeight,
    backgroundColor: Colors.surface,
  },
  placeholderImage: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  premiumBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: Colors.primary,
    borderRadius: 12,
    width: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  ratingContainer: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  ratingText: {
    color: Colors.white,
    fontSize: 10,
    fontFamily: Fonts.medium,
    marginLeft: 2,
  },
  title: {
    fontSize: Fonts.sm,
    fontFamily: Fonts.medium,
    color: Colors.textPrimary,
    marginTop: Spacing.sm,
    textAlign: 'center',
    lineHeight: 18,
  },
});

export default MovieCard;
