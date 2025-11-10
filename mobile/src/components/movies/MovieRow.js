/**
 * Movie Row Component - Horizontal scrolling list of movies
 */

import React from 'react';
import {View, Text, StyleSheet, ScrollView, TouchableOpacity} from 'react-native';
import MovieCard from './MovieCard';
import {Colors, Fonts, Spacing} from '../../theme/Theme';

const MovieRow = ({
  title,
  movies = [],
  onMoviePress,
  onSeeAllPress,
  showSeeAll = false,
  style,
}) => {
  if (!movies || movies.length === 0) {
    return null;
  }

  return (
    <View style={[styles.container, style]}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>{title}</Text>
        {showSeeAll && onSeeAllPress && (
          <TouchableOpacity onPress={onSeeAllPress}>
            <Text style={styles.seeAllText}>See All</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Movies List */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        decelerationRate="fast">
        {movies.map((movie, index) => (
          <MovieCard
            key={movie.id || index}
            movie={movie}
            onPress={() => onMoviePress(movie)}
            style={index === movies.length - 1 ? styles.lastCard : null}
          />
        ))}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: Spacing.lg,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    marginBottom: Spacing.md,
  },
  title: {
    fontSize: Fonts.lg,
    fontFamily: Fonts.bold,
    color: Colors.textPrimary,
  },
  seeAllText: {
    fontSize: Fonts.sm,
    fontFamily: Fonts.medium,
    color: Colors.primary,
  },
  scrollContent: {
    paddingLeft: Spacing.md,
  },
  lastCard: {
    marginRight: Spacing.md,
  },
});

export default MovieRow;
