#!/usr/bin/env python3
"""
GOSPEL MOVIE STREAMING APP - World-Class Platform
================================================
A Netflix-style gospel movie streaming platform with superior features.
Built for global dominance with professional architecture.
"""

from flask import Flask, render_template, request, redirect, url_for, flash, jsonify, send_file, Response
from flask_sqlalchemy import SQLAlchemy
from flask_login import LoginManager, UserMixin, login_user, logout_user, login_required, current_user
from flask_wtf.csrf import CSRFProtect
from flask_talisman import Talisman
from werkzeug.security import generate_password_hash, check_password_hash
from werkzeug.utils import secure_filename
from datetime import datetime, timedelta
from sqlalchemy import func, or_, and_
import os
import json
import secrets
import stripe
import json
import mimetypes
import re

# Initialize Flask app
app = Flask(__name__)
app.config['SECRET_KEY'] = secrets.token_hex(32)
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///gospel_movies.db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
app.config['UPLOAD_FOLDER'] = 'static/uploads'
app.config['MAX_CONTENT_LENGTH'] = 500 * 1024 * 1024  # 500MB max file size
app.config['ALLOWED_VIDEO_EXTENSIONS'] = {'mp4', 'avi', 'mov', 'mkv', 'webm'}
app.config['ALLOWED_IMAGE_EXTENSIONS'] = {'png', 'jpg', 'jpeg', 'gif', 'webp'}

# Security Configuration
app.config['WTF_CSRF_TIME_LIMIT'] = 3600  # 1 hour CSRF token validity
app.config['STRIPE_PUBLISHABLE_KEY'] = os.environ.get('STRIPE_PUBLISHABLE_KEY', 'pk_test_...')
app.config['STRIPE_SECRET_KEY'] = os.environ.get('STRIPE_SECRET_KEY', 'sk_test_...')

# Initialize extensions
db = SQLAlchemy(app)
login_manager = LoginManager()
login_manager.init_app(app)
login_manager.login_view = 'login'

# Initialize security extensions
csrf = CSRFProtect(app)

# Security headers with Talisman
csp = {
    'default-src': "'self'",
    'script-src': [
        "'self'",
        "'unsafe-inline'",
        "'unsafe-eval'",
        'https://cdn.jsdelivr.net',
        'https://cdnjs.cloudflare.com',
        'https://js.stripe.com'
    ],
    'style-src': [
        "'self'",
        "'unsafe-inline'",
        'https://cdn.jsdelivr.net',
        'https://cdnjs.cloudflare.com',
        'https://fonts.googleapis.com'
    ],
    'font-src': [
        "'self'",
        'https://fonts.gstatic.com',
        'https://cdnjs.cloudflare.com'
    ],
    'img-src': [
        "'self'",
        'data:',
        'https:'
    ],
    'connect-src': [
        "'self'",
        'https://api.stripe.com'
    ],
    'frame-src': [
        'https://js.stripe.com',
        'https://hooks.stripe.com'
    ]
}

talisman = Talisman(
    app,
    force_https=False,  # Set to True in production
    strict_transport_security=True,
    content_security_policy=csp,
    referrer_policy='strict-origin-when-cross-origin',
    feature_policy={
        'geolocation': "'none'",
        'camera': "'none'",
        'microphone': "'none'"
    }
)

# Initialize Stripe
stripe.api_key = app.config['STRIPE_SECRET_KEY']

# Create directories
os.makedirs('static/uploads/movies', exist_ok=True)
os.makedirs('static/uploads/thumbnails', exist_ok=True)
os.makedirs('templates', exist_ok=True)

# =============================================================================
# DATABASE MODELS
# =============================================================================

class User(UserMixin, db.Model):
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    password_hash = db.Column(db.String(255), nullable=False)
    first_name = db.Column(db.String(50), nullable=False)
    last_name = db.Column(db.String(50), nullable=False)
    subscription_tier = db.Column(db.String(20), default='free')  # free, basic, premium, family
    subscription_status = db.Column(db.String(20), default='active')  # active, cancelled, past_due
    stripe_customer_id = db.Column(db.String(100), unique=True)
    preferred_quality = db.Column(db.String(10), default='auto')
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    def set_password(self, password):
        self.password_hash = generate_password_hash(password)
    
    def check_password(self, password):
        return check_password_hash(self.password_hash, password)

class Movie(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(200), nullable=False)
    description = db.Column(db.Text)
    release_year = db.Column(db.Integer)
    duration = db.Column(db.Integer)  # minutes
    video_file = db.Column(db.String(255))
    thumbnail = db.Column(db.String(255))
    genre = db.Column(db.String(100))
    director = db.Column(db.String(100))
    cast = db.Column(db.Text)  # JSON string
    available_qualities = db.Column(db.Text)  # JSON: ['480p', '720p', '1080p', '4k']
    app_rating = db.Column(db.Float, default=0.0)
    view_count = db.Column(db.Integer, default=0)
    is_featured = db.Column(db.Boolean, default=False)
    is_trending = db.Column(db.Boolean, default=False)
    subscription_required = db.Column(db.String(20), default='free')
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    def get_available_qualities(self):
        """Get list of available video qualities"""
        try:
            return json.loads(self.available_qualities) if self.available_qualities else ['480p']
        except:
            return ['480p']
    
    def get_cast_list(self):
        """Get list of cast members"""
        try:
            return json.loads(self.cast) if self.cast else []
        except:
            return []

class Watchlist(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    movie_id = db.Column(db.Integer, db.ForeignKey('movie.id'), nullable=False)
    added_at = db.Column(db.DateTime, default=datetime.utcnow)

class ViewingHistory(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    movie_id = db.Column(db.Integer, db.ForeignKey('movie.id'), nullable=False)
    progress = db.Column(db.Float, default=0.0)  # Percentage watched
    completed = db.Column(db.Boolean, default=False)
    watched_at = db.Column(db.DateTime, default=datetime.utcnow)

class Rating(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    movie_id = db.Column(db.Integer, db.ForeignKey('movie.id'), nullable=False)
    rating = db.Column(db.Integer, nullable=False)  # 1-5 stars
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

class Review(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    movie_id = db.Column(db.Integer, db.ForeignKey('movie.id'), nullable=False)
    title = db.Column(db.String(200), nullable=False)
    content = db.Column(db.Text, nullable=False)
    rating = db.Column(db.Integer, nullable=False)  # 1-5 stars
    is_spoiler = db.Column(db.Boolean, default=False)
    helpful_count = db.Column(db.Integer, default=0)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    user = db.relationship('User', backref='reviews')
    movie = db.relationship('Movie', backref='reviews')

class ReviewHelpful(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    review_id = db.Column(db.Integer, db.ForeignKey('review.id'), nullable=False)
    is_helpful = db.Column(db.Boolean, nullable=False)  # True for helpful, False for not helpful
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

class UserActivity(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    activity_type = db.Column(db.String(50), nullable=False)  # watched, rated, reviewed, added_to_watchlist, shared
    movie_id = db.Column(db.Integer, db.ForeignKey('movie.id'), nullable=True)
    review_id = db.Column(db.Integer, db.ForeignKey('review.id'), nullable=True)
    rating_value = db.Column(db.Integer, nullable=True)  # For rating activities
    is_public = db.Column(db.Boolean, default=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    # Relationships
    user = db.relationship('User', backref='activities')
    movie = db.relationship('Movie', backref='activities')
    review = db.relationship('Review', backref='activities')

class UserFollow(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    follower_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    following_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    # Relationships
    follower = db.relationship('User', foreign_keys=[follower_id], backref='following')
    following = db.relationship('User', foreign_keys=[following_id], backref='followers')

class SocialWatchlist(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    name = db.Column(db.String(200), nullable=False)
    description = db.Column(db.Text)
    is_public = db.Column(db.Boolean, default=True)
    is_collaborative = db.Column(db.Boolean, default=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    # Relationships
    user = db.relationship('User', backref='social_watchlists')

class SocialWatchlistMovie(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    watchlist_id = db.Column(db.Integer, db.ForeignKey('social_watchlist.id'), nullable=False)
    movie_id = db.Column(db.Integer, db.ForeignKey('movie.id'), nullable=False)
    added_by_user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    added_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    # Relationships
    watchlist = db.relationship('SocialWatchlist', backref='movies')
    movie = db.relationship('Movie')
    added_by = db.relationship('User')

class UserLike(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    activity_id = db.Column(db.Integer, db.ForeignKey('user_activity.id'), nullable=True)
    review_id = db.Column(db.Integer, db.ForeignKey('review.id'), nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    # Relationships
    user = db.relationship('User', backref='likes')
    activity = db.relationship('UserActivity', backref='likes')
    review = db.relationship('Review', backref='likes')

class SubscriptionPlan(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(50), nullable=False)
    price = db.Column(db.Float, nullable=False)
    features = db.Column(db.Text)  # JSON string
    max_devices = db.Column(db.Integer, default=1)
    max_quality = db.Column(db.String(10), default='480p')
    offline_downloads = db.Column(db.Boolean, default=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

@login_manager.user_loader
def load_user(user_id):
    return User.query.get(int(user_id))

# =============================================================================
# HELPER FUNCTIONS
# =============================================================================

def log_user_activity(user_id, activity_type, movie_id=None, review_id=None, rating_value=None, is_public=True):
    """Log user activity for social feed"""
    try:
        activity = UserActivity(
            user_id=user_id,
            activity_type=activity_type,
            movie_id=movie_id,
            review_id=review_id,
            rating_value=rating_value,
            is_public=is_public
        )
        db.session.add(activity)
        db.session.commit()
    except Exception as e:
        print(f"Error logging activity: {e}")
        db.session.rollback()

def get_user_followers_count(user_id):
    """Get count of user's followers"""
    return UserFollow.query.filter_by(following_id=user_id).count()

def get_user_following_count(user_id):
    """Get count of users this user is following"""
    return UserFollow.query.filter_by(follower_id=user_id).count()

def is_following(follower_id, following_id):
    """Check if user is following another user"""
    return UserFollow.query.filter_by(
        follower_id=follower_id, 
        following_id=following_id
    ).first() is not None

# =============================================================================
# ROUTES
# =============================================================================

@app.route('/')
def index():
    featured_movies = Movie.query.filter_by(is_featured=True).limit(5).all()
    trending_movies = Movie.query.filter_by(is_trending=True).limit(10).all()
    
    # Get movies by genre
    genres = ['Drama', 'Documentary', 'Family', 'Music', 'Biography']
    movies_by_genre = {}
    for genre in genres:
        movies_by_genre[genre] = Movie.query.filter_by(genre=genre).limit(8).all()
    
    return render_template('index.html',
                         featured_movies=featured_movies,
                         trending_movies=trending_movies,
                         movies_by_genre=movies_by_genre)

@app.route('/register', methods=['GET', 'POST'])
def register():
    if request.method == 'POST':
        data = request.form
        
        if User.query.filter_by(username=data['username']).first():
            flash('Username already exists', 'error')
            return render_template('auth/register.html')
        
        if User.query.filter_by(email=data['email']).first():
            flash('Email already registered', 'error')
            return render_template('auth/register.html')
        
        user = User(
            username=data['username'],
            email=data['email'],
            first_name=data['first_name'],
            last_name=data['last_name']
        )
        user.set_password(data['password'])
        
        db.session.add(user)
        db.session.commit()
        login_user(user)
        
        flash('Welcome to Gospel Movies!', 'success')
        return redirect(url_for('index'))
    
    return render_template('auth/register.html')

@app.route('/login', methods=['GET', 'POST'])
def login():
    if request.method == 'POST':
        username = request.form['username']
        password = request.form['password']
        
        user = User.query.filter(
            (User.username == username) | (User.email == username)
        ).first()
        
        if user and user.check_password(password):
            login_user(user)
            return redirect(url_for('index'))
        else:
            flash('Invalid credentials', 'error')
    
    return render_template('auth/login.html')

@app.route('/logout')
@login_required
def logout():
    logout_user()
    return redirect(url_for('index'))

@app.route('/movies')
def movies():
    page = request.args.get('page', 1, type=int)
    search = request.args.get('search', '')
    genre = request.args.get('genre')
    
    query = Movie.query
    if search:
        query = query.filter(Movie.title.contains(search))
    if genre:
        query = query.filter_by(genre=genre)
    
    movies = query.paginate(page=page, per_page=24, error_out=False)
    genres = db.session.query(Movie.genre).distinct().all()
    
    return render_template('movies.html', movies=movies, genres=genres)

@app.route('/movie/<int:movie_id>')
def movie_detail(movie_id):
    """Movie detail page with reviews and ratings"""
    movie = Movie.query.get_or_404(movie_id)
    
    # Get movie statistics
    total_ratings = Rating.query.filter_by(movie_id=movie_id).count()
    total_reviews = Review.query.filter_by(movie_id=movie_id).count()
    
    # Get rating distribution
    rating_distribution = {}
    for i in range(1, 6):
        count = Rating.query.filter_by(movie_id=movie_id, rating=i).count()
        rating_distribution[i] = count
    
    # Get user's rating and review if logged in
    user_rating = None
    user_review = None
    if current_user.is_authenticated:
        user_rating = Rating.query.filter_by(
            user_id=current_user.id, movie_id=movie_id
        ).first()
        user_review = Review.query.filter_by(
            user_id=current_user.id, movie_id=movie_id
        ).first()
    
    # Check if movie is in user's watchlist
    in_watchlist = False
    if current_user.is_authenticated:
        in_watchlist = Watchlist.query.filter_by(
            user_id=current_user.id, movie_id=movie_id
        ).first() is not None
    
    return render_template('movie_detail.html', 
                         movie=movie,
                         total_ratings=total_ratings,
                         total_reviews=total_reviews,
                         rating_distribution=rating_distribution,
                         user_rating=user_rating,
                         user_review=user_review,
                         in_watchlist=in_watchlist)

@app.route('/watch/<int:movie_id>')
@login_required
def watch_movie(movie_id):
    movie = Movie.query.get_or_404(movie_id)
    movie.view_count += 1
    db.session.commit()
    
    # Log user activity
    log_user_activity(current_user.id, 'watched', movie_id=movie_id)
    
    return render_template('watch.html', movie=movie)

@app.route('/profile')
@login_required
def profile():
    """User profile page"""
    user_stats = {
        'movies_watched': db.session.query(ViewingHistory).filter_by(
            user_id=current_user.id, completed=True
        ).count(),
        'watchlist_count': Watchlist.query.filter_by(user_id=current_user.id).count(),
        'total_watch_time': 0  # Calculate from viewing history
    }
    
    recent_activity = db.session.query(ViewingHistory, Movie).join(Movie).filter(
        ViewingHistory.user_id == current_user.id
    ).order_by(ViewingHistory.watched_at.desc()).limit(10).all()
    
    return render_template('profile.html', user_stats=user_stats, recent_activity=recent_activity)

@app.route('/subscription')
@login_required
def subscription_plans():
    """Subscription plans page"""
    plans = [
        {
            'name': 'Free',
            'price': 0,
            'features': ['480p Quality', '1 Device', 'Limited Content'],
            'current': current_user.subscription_tier == 'free'
        },
        {
            'name': 'Basic',
            'price': 9.99,
            'features': ['720p Quality', '2 Devices', 'Full Library', 'Offline Downloads'],
            'current': current_user.subscription_tier == 'basic'
        },
        {
            'name': 'Premium',
            'price': 14.99,
            'features': ['1080p Quality', '3 Devices', 'Full Library', 'Offline Downloads', 'Early Access'],
            'current': current_user.subscription_tier == 'premium'
        },
        {
            'name': 'Family',
            'price': 19.99,
            'features': ['4K Quality', '5 Devices', 'Full Library', 'Offline Downloads', 'Family Profiles'],
            'current': current_user.subscription_tier == 'family'
        }
    ]
    return render_template('subscription.html', plans=plans)

@app.route('/watchlist')
@login_required
def watchlist():
    """User's watchlist page"""
    page = request.args.get('page', 1, type=int)
    watchlist_items = db.session.query(Watchlist, Movie).join(Movie).filter(
        Watchlist.user_id == current_user.id
    ).order_by(Watchlist.added_at.desc()).paginate(
        page=page, per_page=24, error_out=False
    )
    
    return render_template('watchlist.html', watchlist=watchlist_items)

@app.route('/api/add_to_watchlist', methods=['POST'])
@login_required
def add_to_watchlist():
    movie_id = request.json.get('movie_id')
    
    existing = Watchlist.query.filter_by(
        user_id=current_user.id, movie_id=movie_id
    ).first()
    
    if existing:
        return jsonify({'status': 'already_added'})
    
    watchlist_item = Watchlist(user_id=current_user.id, movie_id=movie_id)
    db.session.add(watchlist_item)
    db.session.commit()
    
    # Log user activity
    log_user_activity(current_user.id, 'added_to_watchlist', movie_id=movie_id)
    
    return jsonify({'status': 'added'})

@app.route('/api/remove_from_watchlist', methods=['POST'])
@login_required
def remove_from_watchlist():
    movie_id = request.json.get('movie_id')
    
    watchlist_item = Watchlist.query.filter_by(
        user_id=current_user.id, movie_id=movie_id
    ).first()
    
    if watchlist_item:
        db.session.delete(watchlist_item)
        db.session.commit()
        return jsonify({'status': 'removed'})
    
    return jsonify({'status': 'not_found'})

@app.route('/api/save_progress', methods=['POST'])
@login_required
def save_progress():
    """Save viewing progress"""
    data = request.json
    movie_id = data.get('movie_id')
    progress = data.get('progress', 0)
    
    # Find or create viewing history entry
    history = ViewingHistory.query.filter_by(
        user_id=current_user.id, movie_id=movie_id
    ).first()
    
    if not history:
        history = ViewingHistory(
            user_id=current_user.id,
            movie_id=movie_id,
            progress=progress
        )
        db.session.add(history)
    else:
        history.progress = progress
        history.watched_at = datetime.utcnow()
    
    # Mark as completed if progress > 90%
    if progress > 90:
        history.completed = True
    
    db.session.commit()
    return jsonify({'status': 'success'})

@app.route('/api/rate_movie', methods=['POST'])
@login_required
def rate_movie():
    """Rate a movie"""
    data = request.json
    movie_id = data.get('movie_id')
    rating = data.get('rating')
    
    if not rating or rating < 1 or rating > 5:
        return jsonify({'error': 'Invalid rating'}), 400
    
    # Find or create rating
    existing_rating = Rating.query.filter_by(
        user_id=current_user.id, movie_id=movie_id
    ).first()
    
    if existing_rating:
        existing_rating.rating = rating
    else:
        new_rating = Rating(
            user_id=current_user.id,
            movie_id=movie_id,
            rating=rating
        )
        db.session.add(new_rating)
    
    db.session.commit()
    
    # Update movie's average rating
    avg_rating = db.session.query(func.avg(Rating.rating)).filter_by(movie_id=movie_id).scalar()
    movie = Movie.query.get(movie_id)
    if movie:
        movie.app_rating = round(avg_rating, 1) if avg_rating else 0
        db.session.commit()
    
    # Log user activity
    log_user_activity(current_user.id, 'rated', movie_id=movie_id, rating_value=rating)
    
    return jsonify({'status': 'success'})

@app.route('/api/submit_review', methods=['POST'])
@login_required
def submit_review():
    """Submit a movie review"""
    data = request.json
    movie_id = data.get('movie_id')
    title = data.get('title', '').strip()
    content = data.get('content', '').strip()
    rating = data.get('rating')
    is_spoiler = data.get('is_spoiler', False)
    
    # Validation
    if not title or len(title) < 5:
        return jsonify({'error': 'Review title must be at least 5 characters'}), 400
    
    if not content or len(content) < 20:
        return jsonify({'error': 'Review content must be at least 20 characters'}), 400
    
    if not rating or rating < 1 or rating > 5:
        return jsonify({'error': 'Rating must be between 1 and 5 stars'}), 400
    
    # Check if user already reviewed this movie
    existing_review = Review.query.filter_by(
        user_id=current_user.id, movie_id=movie_id
    ).first()
    
    if existing_review:
        return jsonify({'error': 'You have already reviewed this movie'}), 400
    
    # Create new review
    review = Review(
        user_id=current_user.id,
        movie_id=movie_id,
        title=title,
        content=content,
        rating=rating,
        is_spoiler=is_spoiler
    )
    db.session.add(review)
    
    # Also update or create rating
    existing_rating = Rating.query.filter_by(
        user_id=current_user.id, movie_id=movie_id
    ).first()
    
    if existing_rating:
        existing_rating.rating = rating
    else:
        new_rating = Rating(
            user_id=current_user.id,
            movie_id=movie_id,
            rating=rating
        )
        db.session.add(new_rating)
    
    db.session.commit()
    
    # Update movie's average rating
    avg_rating = db.session.query(func.avg(Rating.rating)).filter_by(movie_id=movie_id).scalar()
    movie = Movie.query.get(movie_id)
    if movie:
        movie.app_rating = round(avg_rating, 1) if avg_rating else 0
        db.session.commit()
    
    # Log user activity
    log_user_activity(current_user.id, 'reviewed', movie_id=movie_id, review_id=review.id)
    
    return jsonify({'status': 'success', 'message': 'Review submitted successfully!'})

@app.route('/api/movie_reviews/<int:movie_id>')
def get_movie_reviews(movie_id):
    """Get all reviews for a movie"""
    page = request.args.get('page', 1, type=int)
    sort_by = request.args.get('sort', 'newest')  # newest, oldest, helpful
    
    query = db.session.query(Review, User).join(User).filter(Review.movie_id == movie_id)
    
    # Apply sorting
    if sort_by == 'oldest':
        query = query.order_by(Review.created_at.asc())
    elif sort_by == 'helpful':
        query = query.order_by(Review.helpful_count.desc(), Review.created_at.desc())
    else:  # newest
        query = query.order_by(Review.created_at.desc())
    
    reviews = query.paginate(page=page, per_page=10, error_out=False)
    
    reviews_data = []
    for review, user in reviews.items:
        reviews_data.append({
            'id': review.id,
            'title': review.title,
            'content': review.content,
            'rating': review.rating,
            'is_spoiler': review.is_spoiler,
            'helpful_count': review.helpful_count,
            'created_at': review.created_at.strftime('%B %d, %Y'),
            'user': {
                'username': user.username,
                'first_name': user.first_name,
                'last_name': user.last_name
            }
        })
    
    return jsonify({
        'reviews': reviews_data,
        'has_next': reviews.has_next,
        'has_prev': reviews.has_prev,
        'page': reviews.page,
        'pages': reviews.pages,
        'total': reviews.total
    })

@app.route('/api/review_helpful', methods=['POST'])
@login_required
def mark_review_helpful():
    """Mark a review as helpful or not helpful"""
    data = request.json
    review_id = data.get('review_id')
    is_helpful = data.get('is_helpful', True)
    
    # Check if user already marked this review
    existing = ReviewHelpful.query.filter_by(
        user_id=current_user.id, review_id=review_id
    ).first()
    
    if existing:
        # Update existing vote
        if existing.is_helpful != is_helpful:
            existing.is_helpful = is_helpful
            # Update helpful count
            review = Review.query.get(review_id)
            if review:
                if is_helpful:
                    review.helpful_count += 1
                else:
                    review.helpful_count = max(0, review.helpful_count - 1)
    else:
        # Create new vote
        vote = ReviewHelpful(
            user_id=current_user.id,
            review_id=review_id,
            is_helpful=is_helpful
        )
        db.session.add(vote)
        
        # Update helpful count
        if is_helpful:
            review = Review.query.get(review_id)
            if review:
                review.helpful_count += 1
    
    db.session.commit()
    return jsonify({'status': 'success'})

@app.route('/api/user_review/<int:movie_id>')
@login_required
def get_user_review(movie_id):
    """Get current user's review for a movie"""
    review = Review.query.filter_by(
        user_id=current_user.id, movie_id=movie_id
    ).first()
    
    if review:
        return jsonify({
            'has_review': True,
            'review': {
                'id': review.id,
                'title': review.title,
                'content': review.content,
                'rating': review.rating,
                'is_spoiler': review.is_spoiler,
                'created_at': review.created_at.strftime('%B %d, %Y')
            }
        })
    
    return jsonify({'has_review': False})

# =============================================================================
# SOCIAL FEATURES API ENDPOINTS
# =============================================================================

@app.route('/api/follow_user', methods=['POST'])
@login_required
def follow_user():
    """Follow or unfollow a user"""
    data = request.json
    user_id = data.get('user_id')
    
    if user_id == current_user.id:
        return jsonify({'error': 'Cannot follow yourself'}), 400
    
    # Check if already following
    existing_follow = UserFollow.query.filter_by(
        follower_id=current_user.id, following_id=user_id
    ).first()
    
    if existing_follow:
        # Unfollow
        db.session.delete(existing_follow)
        db.session.commit()
        return jsonify({'status': 'unfollowed'})
    else:
        # Follow
        follow = UserFollow(follower_id=current_user.id, following_id=user_id)
        db.session.add(follow)
        db.session.commit()
        return jsonify({'status': 'followed'})

@app.route('/api/activity_feed')
@login_required
def get_activity_feed():
    """Get activity feed for current user"""
    page = request.args.get('page', 1, type=int)
    
    # Get activities from users the current user follows + their own activities
    following_ids = [f.following_id for f in UserFollow.query.filter_by(follower_id=current_user.id).all()]
    following_ids.append(current_user.id)  # Include own activities
    
    activities = db.session.query(UserActivity, User, Movie).join(
        User, UserActivity.user_id == User.id
    ).outerjoin(
        Movie, UserActivity.movie_id == Movie.id
    ).filter(
        UserActivity.user_id.in_(following_ids),
        UserActivity.is_public == True
    ).order_by(UserActivity.created_at.desc()).paginate(
        page=page, per_page=20, error_out=False
    )
    
    activities_data = []
    for activity, user, movie in activities.items:
        activity_data = {
            'id': activity.id,
            'type': activity.activity_type,
            'created_at': activity.created_at.strftime('%B %d, %Y at %I:%M %p'),
            'user': {
                'id': user.id,
                'username': user.username,
                'first_name': user.first_name,
                'last_name': user.last_name
            },
            'movie': {
                'id': movie.id,
                'title': movie.title,
                'thumbnail': movie.thumbnail
            } if movie else None,
            'rating_value': activity.rating_value,
            'likes_count': len(activity.likes)
        }
        
        # Add review data if it's a review activity
        if activity.review_id:
            review = Review.query.get(activity.review_id)
            if review:
                activity_data['review'] = {
                    'id': review.id,
                    'title': review.title,
                    'content': review.content[:200] + '...' if len(review.content) > 200 else review.content
                }
        
        activities_data.append(activity_data)
    
    return jsonify({
        'activities': activities_data,
        'has_next': activities.has_next,
        'has_prev': activities.has_prev,
        'page': activities.page,
        'pages': activities.pages
    })

@app.route('/api/like_activity', methods=['POST'])
@login_required
def like_activity():
    """Like or unlike an activity"""
    data = request.json
    activity_id = data.get('activity_id')
    
    existing_like = UserLike.query.filter_by(
        user_id=current_user.id, activity_id=activity_id
    ).first()
    
    if existing_like:
        # Unlike
        db.session.delete(existing_like)
        db.session.commit()
        return jsonify({'status': 'unliked'})
    else:
        # Like
        like = UserLike(user_id=current_user.id, activity_id=activity_id)
        db.session.add(like)
        db.session.commit()
        return jsonify({'status': 'liked'})

@app.route('/api/user_profile/<int:user_id>')
def get_user_profile(user_id):
    """Get user profile information"""
    user = User.query.get_or_404(user_id)
    
    # Get user stats
    movies_watched = ViewingHistory.query.filter_by(user_id=user_id, completed=True).count()
    reviews_count = Review.query.filter_by(user_id=user_id).count()
    followers_count = get_user_followers_count(user_id)
    following_count = get_user_following_count(user_id)
    
    # Check if current user is following this user
    is_following_user = False
    if current_user.is_authenticated:
        is_following_user = is_following(current_user.id, user_id)
    
    # Get recent activities
    recent_activities = UserActivity.query.filter_by(
        user_id=user_id, is_public=True
    ).order_by(UserActivity.created_at.desc()).limit(10).all()
    
    return jsonify({
        'user': {
            'id': user.id,
            'username': user.username,
            'first_name': user.first_name,
            'last_name': user.last_name,
            'subscription_tier': user.subscription_tier,
            'created_at': user.created_at.strftime('%B %Y')
        },
        'stats': {
            'movies_watched': movies_watched,
            'reviews_count': reviews_count,
            'followers_count': followers_count,
            'following_count': following_count
        },
        'is_following': is_following_user,
        'recent_activities': len(recent_activities)
    })

@app.route('/api/discover_users')
@login_required
def discover_users():
    """Discover users to follow based on similar interests"""
    # Get users with similar movie preferences
    user_genres = db.session.query(Movie.genre).join(ViewingHistory).filter(
        ViewingHistory.user_id == current_user.id
    ).distinct().all()
    
    if user_genres:
        genres = [g[0] for g in user_genres]
        
        # Find users who watched movies in similar genres
        similar_users = db.session.query(User, func.count(ViewingHistory.id).label('common_movies')).join(
            ViewingHistory, User.id == ViewingHistory.user_id
        ).join(Movie, ViewingHistory.movie_id == Movie.id).filter(
            Movie.genre.in_(genres),
            User.id != current_user.id
        ).group_by(User.id).order_by(
            func.count(ViewingHistory.id).desc()
        ).limit(10).all()
        
        users_data = []
        for user, common_count in similar_users:
            # Check if already following
            already_following = is_following(current_user.id, user.id)
            if not already_following:
                users_data.append({
                    'id': user.id,
                    'username': user.username,
                    'first_name': user.first_name,
                    'last_name': user.last_name,
                    'common_movies': common_count,
                    'followers_count': get_user_followers_count(user.id)
                })
        
        return jsonify({'users': users_data[:5]})  # Return top 5
    
    return jsonify({'users': []})

@app.route('/social')
@login_required
def social_page():
    """Social features page"""
    return render_template('social.html')

# =============================================================================
# ANALYTICS API ENDPOINTS
# =============================================================================

@app.route('/analytics')
@login_required
def analytics_dashboard():
    """Analytics dashboard page"""
    # Check if user is admin (for now, we'll allow all authenticated users)
    return render_template('analytics.html')

@app.route('/api/analytics/overview')
@login_required
def get_analytics_overview():
    """Get platform overview analytics"""
    from datetime import datetime, timedelta
    
    # Calculate date ranges
    today = datetime.utcnow().date()
    week_ago = today - timedelta(days=7)
    month_ago = today - timedelta(days=30)
    
    # Total counts
    total_users = User.query.count()
    total_movies = Movie.query.count()
    total_views = ViewingHistory.query.count()
    total_reviews = Review.query.count()
    
    # Recent activity (last 7 days)
    recent_users = User.query.filter(User.created_at >= week_ago).count()
    recent_views = ViewingHistory.query.filter(ViewingHistory.created_at >= week_ago).count()
    recent_reviews = Review.query.filter(Review.created_at >= week_ago).count()
    
    # Monthly growth
    monthly_users = User.query.filter(User.created_at >= month_ago).count()
    monthly_views = ViewingHistory.query.filter(ViewingHistory.created_at >= month_ago).count()
    
    # Average ratings
    avg_rating = db.session.query(func.avg(Rating.rating)).scalar() or 0
    
    # Most active users
    active_users = db.session.query(
        User, func.count(ViewingHistory.id).label('view_count')
    ).join(ViewingHistory).group_by(User.id).order_by(
        func.count(ViewingHistory.id).desc()
    ).limit(5).all()
    
    return jsonify({
        'totals': {
            'users': total_users,
            'movies': total_movies,
            'views': total_views,
            'reviews': total_reviews,
            'avg_rating': round(avg_rating, 2)
        },
        'recent': {
            'new_users': recent_users,
            'views': recent_views,
            'reviews': recent_reviews
        },
        'monthly': {
            'new_users': monthly_users,
            'views': monthly_views
        },
        'active_users': [{
            'id': user.id,
            'name': f"{user.first_name} {user.last_name}",
            'username': user.username,
            'view_count': count
        } for user, count in active_users]
    })

@app.route('/api/analytics/content')
@login_required
def get_content_analytics():
    """Get content performance analytics"""
    
    # Top movies by views
    top_movies = db.session.query(
        Movie, func.count(ViewingHistory.id).label('view_count')
    ).outerjoin(ViewingHistory).group_by(Movie.id).order_by(
        func.count(ViewingHistory.id).desc()
    ).limit(10).all()
    
    # Movies by genre performance
    genre_stats = db.session.query(
        Movie.genre,
        func.count(Movie.id).label('movie_count'),
        func.sum(Movie.view_count).label('total_views'),
        func.avg(Movie.app_rating).label('avg_rating')
    ).group_by(Movie.genre).order_by(
        func.sum(Movie.view_count).desc()
    ).all()
    
    # Recent uploads performance
    recent_movies = Movie.query.filter(
        Movie.created_at >= datetime.utcnow() - timedelta(days=30)
    ).order_by(Movie.view_count.desc()).limit(5).all()
    
    # Rating distribution
    rating_distribution = db.session.query(
        Rating.rating,
        func.count(Rating.id).label('count')
    ).group_by(Rating.rating).order_by(Rating.rating).all()
    
    return jsonify({
        'top_movies': [{
            'id': movie.id,
            'title': movie.title,
            'genre': movie.genre,
            'view_count': count,
            'rating': movie.app_rating,
            'thumbnail': movie.thumbnail
        } for movie, count in top_movies],
        'genre_stats': [{
            'genre': genre,
            'movie_count': movie_count,
            'total_views': total_views or 0,
            'avg_rating': round(avg_rating or 0, 2)
        } for genre, movie_count, total_views, avg_rating in genre_stats],
        'recent_movies': [{
            'id': movie.id,
            'title': movie.title,
            'view_count': movie.view_count,
            'rating': movie.app_rating,
            'created_at': movie.created_at.strftime('%Y-%m-%d')
        } for movie in recent_movies],
        'rating_distribution': [{
            'rating': rating,
            'count': count
        } for rating, count in rating_distribution]
    })

@app.route('/api/analytics/users')
@login_required
def get_user_analytics():
    """Get user behavior analytics"""
    from datetime import datetime, timedelta
    
    # User registration over time (last 30 days)
    thirty_days_ago = datetime.utcnow() - timedelta(days=30)
    daily_registrations = db.session.query(
        func.date(User.created_at).label('date'),
        func.count(User.id).label('count')
    ).filter(User.created_at >= thirty_days_ago).group_by(
        func.date(User.created_at)
    ).order_by(func.date(User.created_at)).all()
    
    # Subscription tier distribution
    subscription_stats = db.session.query(
        User.subscription_tier,
        func.count(User.id).label('count')
    ).group_by(User.subscription_tier).all()
    
    # User engagement levels
    engagement_stats = db.session.query(
        func.count(ViewingHistory.id).label('view_count'),
        func.count(func.distinct(ViewingHistory.user_id)).label('user_count')
    ).group_by(ViewingHistory.user_id).subquery()
    
    # Average session duration (simplified)
    avg_session_duration = db.session.query(
        func.avg(ViewingHistory.progress).label('avg_progress')
    ).scalar() or 0
    
    # Most active times (hour of day)
    hourly_activity = db.session.query(
        func.extract('hour', ViewingHistory.created_at).label('hour'),
        func.count(ViewingHistory.id).label('count')
    ).group_by(func.extract('hour', ViewingHistory.created_at)).order_by(
        func.extract('hour', ViewingHistory.created_at)
    ).all()
    
    return jsonify({
        'daily_registrations': [{
            'date': str(date),
            'count': count
        } for date, count in daily_registrations],
        'subscription_stats': [{
            'tier': tier,
            'count': count
        } for tier, count in subscription_stats],
        'avg_session_duration': round(avg_session_duration, 2),
        'hourly_activity': [{
            'hour': int(hour),
            'count': count
        } for hour, count in hourly_activity]
    })

@app.route('/api/analytics/engagement')
@login_required
def get_engagement_analytics():
    """Get user engagement analytics"""
    from datetime import datetime, timedelta
    
    # Social engagement
    total_follows = UserFollow.query.count()
    total_likes = UserLike.query.count()
    total_activities = UserActivity.query.filter_by(is_public=True).count()
    
    # Review engagement
    reviews_with_ratings = Review.query.filter(Review.rating > 0).count()
    avg_review_length = db.session.query(
        func.avg(func.length(Review.content))
    ).scalar() or 0
    
    # Most reviewed movies
    most_reviewed = db.session.query(
        Movie, func.count(Review.id).label('review_count')
    ).join(Review).group_by(Movie.id).order_by(
        func.count(Review.id).desc()
    ).limit(5).all()
    
    # Activity types distribution
    activity_types = db.session.query(
        UserActivity.activity_type,
        func.count(UserActivity.id).label('count')
    ).group_by(UserActivity.activity_type).all()
    
    # Engagement trends (last 7 days)
    week_ago = datetime.utcnow() - timedelta(days=7)
    daily_engagement = db.session.query(
        func.date(UserActivity.created_at).label('date'),
        func.count(UserActivity.id).label('count')
    ).filter(UserActivity.created_at >= week_ago).group_by(
        func.date(UserActivity.created_at)
    ).order_by(func.date(UserActivity.created_at)).all()
    
    return jsonify({
        'social_stats': {
            'total_follows': total_follows,
            'total_likes': total_likes,
            'total_activities': total_activities
        },
        'review_stats': {
            'reviews_with_ratings': reviews_with_ratings,
            'avg_review_length': round(avg_review_length, 0)
        },
        'most_reviewed': [{
            'id': movie.id,
            'title': movie.title,
            'review_count': count,
            'rating': movie.app_rating
        } for movie, count in most_reviewed],
        'activity_types': [{
            'type': activity_type,
            'count': count
        } for activity_type, count in activity_types],
        'daily_engagement': [{
            'date': str(date),
            'count': count
        } for date, count in daily_engagement]
    })

@app.route('/api/analytics/revenue')
@login_required
def get_revenue_analytics():
    """Get revenue and subscription analytics"""
    
    # Subscription tier pricing (mock data for now)
    tier_pricing = {
        'free': 0,
        'basic': 9.99,
        'premium': 19.99,
        'family': 29.99
    }
    
    # Revenue by subscription tier
    subscription_revenue = []
    for tier, price in tier_pricing.items():
        user_count = User.query.filter_by(subscription_tier=tier).count()
        revenue = user_count * price
        subscription_revenue.append({
            'tier': tier,
            'users': user_count,
            'price': price,
            'revenue': revenue
        })
    
    # Total revenue
    total_revenue = sum(item['revenue'] for item in subscription_revenue)
    
    # Growth metrics (mock data - would be calculated from actual subscription history)
    monthly_growth = 15.5  # 15.5% growth
    churn_rate = 3.2  # 3.2% monthly churn
    
    return jsonify({
        'subscription_revenue': subscription_revenue,
        'total_revenue': total_revenue,
        'monthly_growth': monthly_growth,
        'churn_rate': churn_rate,
        'metrics': {
            'arpu': total_revenue / max(User.query.count(), 1),  # Average Revenue Per User
            'total_subscribers': User.query.filter(User.subscription_tier != 'free').count(),
            'free_users': User.query.filter_by(subscription_tier='free').count()
        }
    })

# =============================================================================
# PAYMENT PROCESSING ENDPOINTS
# =============================================================================

@app.route('/subscription')
@login_required
def subscription_page():
    """Subscription management page"""
    return render_template('subscription.html', 
                         stripe_publishable_key=app.config['STRIPE_PUBLISHABLE_KEY'])

@app.route('/api/create_checkout_session', methods=['POST'])
@login_required
def create_checkout_session():
    """Create Stripe checkout session for subscription"""
    try:
        data = request.json
        plan_id = data.get('plan_id')
        
        # Define subscription plans
        plans = {
            'basic': {
                'price_id': 'price_basic_monthly',  # Replace with actual Stripe price ID
                'name': 'Basic Plan',
                'amount': 999  # $9.99 in cents
            },
            'premium': {
                'price_id': 'price_premium_monthly',  # Replace with actual Stripe price ID
                'name': 'Premium Plan',
                'amount': 1999  # $19.99 in cents
            },
            'family': {
                'price_id': 'price_family_monthly',  # Replace with actual Stripe price ID
                'name': 'Family Plan',
                'amount': 2999  # $29.99 in cents
            }
        }
        
        if plan_id not in plans:
            return jsonify({'error': 'Invalid plan'}), 400
        
        plan = plans[plan_id]
        
        # Create checkout session
        checkout_session = stripe.checkout.Session.create(
            payment_method_types=['card'],
            line_items=[{
                'price_data': {
                    'currency': 'usd',
                    'product_data': {
                        'name': plan['name'],
                        'description': f'Gospel Movies {plan["name"]} - Monthly Subscription'
                    },
                    'unit_amount': plan['amount'],
                    'recurring': {
                        'interval': 'month'
                    }
                },
                'quantity': 1,
            }],
            mode='subscription',
            success_url=url_for('subscription_success', _external=True) + '?session_id={CHECKOUT_SESSION_ID}',
            cancel_url=url_for('subscription_page', _external=True),
            customer_email=current_user.email,
            metadata={
                'user_id': current_user.id,
                'plan_id': plan_id
            }
        )
        
        return jsonify({'checkout_url': checkout_session.url})
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/subscription/success')
@login_required
def subscription_success():
    """Handle successful subscription"""
    session_id = request.args.get('session_id')
    
    if session_id:
        try:
            # Retrieve the checkout session
            session = stripe.checkout.Session.retrieve(session_id)
            
            if session.payment_status == 'paid':
                # Update user subscription
                plan_id = session.metadata.get('plan_id')
                current_user.subscription_tier = plan_id
                current_user.subscription_status = 'active'
                current_user.stripe_customer_id = session.customer
                db.session.commit()
                
                flash('Subscription activated successfully!', 'success')
            else:
                flash('Payment was not completed. Please try again.', 'error')
                
        except Exception as e:
            flash('Error processing subscription. Please contact support.', 'error')
    
    return redirect(url_for('subscription_page'))

@app.route('/api/cancel_subscription', methods=['POST'])
@login_required
def cancel_subscription():
    """Cancel user subscription"""
    try:
        if not current_user.stripe_customer_id:
            return jsonify({'error': 'No active subscription found'}), 400
        
        # Get customer's subscriptions
        subscriptions = stripe.Subscription.list(
            customer=current_user.stripe_customer_id,
            status='active'
        )
        
        if subscriptions.data:
            # Cancel the first active subscription
            subscription = subscriptions.data[0]
            stripe.Subscription.delete(subscription.id)
            
            # Update user record
            current_user.subscription_tier = 'free'
            current_user.subscription_status = 'cancelled'
            db.session.commit()
            
            return jsonify({'status': 'success', 'message': 'Subscription cancelled successfully'})
        else:
            return jsonify({'error': 'No active subscription found'}), 400
            
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/update_payment_method', methods=['POST'])
@login_required
def update_payment_method():
    """Update payment method"""
    try:
        if not current_user.stripe_customer_id:
            return jsonify({'error': 'No customer record found'}), 400
        
        # Create setup intent for updating payment method
        setup_intent = stripe.SetupIntent.create(
            customer=current_user.stripe_customer_id,
            payment_method_types=['card'],
        )
        
        return jsonify({'client_secret': setup_intent.client_secret})
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/webhook/stripe', methods=['POST'])
def stripe_webhook():
    """Handle Stripe webhooks"""
    payload = request.get_data()
    sig_header = request.headers.get('Stripe-Signature')
    endpoint_secret = os.environ.get('STRIPE_WEBHOOK_SECRET')
    
    try:
        event = stripe.Webhook.construct_event(
            payload, sig_header, endpoint_secret
        )
    except ValueError:
        return 'Invalid payload', 400
    except stripe.error.SignatureVerificationError:
        return 'Invalid signature', 400
    
    # Handle the event
    if event['type'] == 'invoice.payment_succeeded':
        # Handle successful payment
        invoice = event['data']['object']
        customer_id = invoice['customer']
        
        # Find user by Stripe customer ID
        user = User.query.filter_by(stripe_customer_id=customer_id).first()
        if user:
            user.subscription_status = 'active'
            db.session.commit()
            
    elif event['type'] == 'invoice.payment_failed':
        # Handle failed payment
        invoice = event['data']['object']
        customer_id = invoice['customer']
        
        # Find user by Stripe customer ID
        user = User.query.filter_by(stripe_customer_id=customer_id).first()
        if user:
            user.subscription_status = 'past_due'
            db.session.commit()
            
    elif event['type'] == 'customer.subscription.deleted':
        # Handle subscription cancellation
        subscription = event['data']['object']
        customer_id = subscription['customer']
        
        # Find user by Stripe customer ID
        user = User.query.filter_by(stripe_customer_id=customer_id).first()
        if user:
            user.subscription_tier = 'free'
            user.subscription_status = 'cancelled'
            db.session.commit()
    
    return jsonify({'status': 'success'})

@app.route('/search')
def search():
    """Advanced search page"""
    query = request.args.get('q', '')
    genre = request.args.get('genre', '')
    year = request.args.get('year', '')
    
    if not query and not genre and not year:
        return redirect(url_for('movies'))
    
    # Build search query
    search_query = Movie.query
    
    if query:
        search_query = search_query.filter(
            (Movie.title.contains(query)) |
            (Movie.description.contains(query)) |
            (Movie.director.contains(query)) |
            (Movie.cast.contains(query))
        )
    
    if genre:
        search_query = search_query.filter_by(genre=genre)
    
    if year:
        search_query = search_query.filter_by(release_year=int(year))
    
    results = search_query.all()
    
    return render_template('search_results.html', 
                         results=results, 
                         query=query, 
                         genre=genre, 
                         year=year)

# =============================================================================
# VIDEO STREAMING ENGINE
# =============================================================================

def allowed_file(filename, allowed_extensions):
    """Check if file extension is allowed"""
    return '.' in filename and \
           filename.rsplit('.', 1)[1].lower() in allowed_extensions

def get_video_info(filepath):
    """Get video file information"""
    try:
        file_size = os.path.getsize(filepath)
        return {
            'size': file_size,
            'exists': True
        }
    except:
        return {'exists': False}

@app.route('/stream/<int:movie_id>')
@login_required
def stream_video(movie_id):
    """Stream video with range requests support"""
    movie = Movie.query.get_or_404(movie_id)
    
    # Check subscription access
    if movie.subscription_required != 'free' and current_user.subscription_tier == 'free':
        return jsonify({'error': 'Subscription required'}), 403
    
    # For demo purposes, we'll create a sample video path
    video_path = f"static/uploads/movies/{movie_id}.mp4"
    
    # In production, you would have actual video files
    # For now, we'll return a placeholder response
    if not os.path.exists(video_path):
        # Return demo video URL or create placeholder
        return jsonify({
            'video_url': f'/api/demo_video/{movie_id}',
            'qualities': movie.get_available_qualities(),
            'duration': movie.duration * 60  # Convert to seconds
        })
    
    return serve_video(video_path)

def serve_video(video_path):
    """Serve video with HTTP range requests support"""
    def generate():
        with open(video_path, 'rb') as f:
            data = f.read(1024)
            while data:
                yield data
                data = f.read(1024)
    
    range_header = request.headers.get('Range', None)
    if not range_header:
        return Response(generate(), 
                       mimetype="video/mp4")
    
    # Handle range requests for video seeking
    file_size = os.path.getsize(video_path)
    byte_start = 0
    byte_end = file_size - 1
    
    if range_header:
        match = re.search(r'bytes=(\d+)-(\d*)', range_header)
        if match:
            byte_start = int(match.group(1))
            if match.group(2):
                byte_end = int(match.group(2))
    
    content_length = byte_end - byte_start + 1
    
    def generate_range():
        with open(video_path, 'rb') as f:
            f.seek(byte_start)
            remaining = content_length
            while remaining:
                chunk_size = min(1024, remaining)
                data = f.read(chunk_size)
                if not data:
                    break
                remaining -= len(data)
                yield data
    
    response = Response(generate_range(), 
                       206,  # Partial Content
                       mimetype="video/mp4")
    response.headers.add('Content-Range', f'bytes {byte_start}-{byte_end}/{file_size}')
    response.headers.add('Accept-Ranges', 'bytes')
    response.headers.add('Content-Length', str(content_length))
    return response

@app.route('/api/demo_video/<int:movie_id>')
def demo_video(movie_id):
    """Serve demo video content"""
    # For demo purposes, return a JSON response with video metadata
    movie = Movie.query.get_or_404(movie_id)
    
    return jsonify({
        'status': 'demo',
        'message': 'This is a demo video player',
        'movie': {
            'id': movie.id,
            'title': movie.title,
            'duration': movie.duration,
            'qualities': movie.get_available_qualities()
        },
        'demo_url': 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4'
    })

@app.route('/api/video_progress/<int:movie_id>')
@login_required
def get_video_progress(movie_id):
    """Get user's viewing progress for a movie"""
    history = ViewingHistory.query.filter_by(
        user_id=current_user.id, 
        movie_id=movie_id
    ).first()
    
    if history:
        return jsonify({
            'progress': history.progress,
            'timestamp': history.progress * (Movie.query.get(movie_id).duration * 60) / 100
        })
    
    return jsonify({'progress': 0, 'timestamp': 0})

@app.route('/api/update_quality_preference', methods=['POST'])
@login_required
def update_quality_preference():
    """Update user's preferred video quality"""
    data = request.json
    quality = data.get('quality')
    
    if quality in ['auto', '480p', '720p', '1080p', '4k']:
        current_user.preferred_quality = quality
        db.session.commit()
        return jsonify({'status': 'success'})
    
    return jsonify({'error': 'Invalid quality'}), 400

@app.route('/admin')
@login_required
def admin_dashboard():
    """Admin dashboard for content management"""
    # Simple admin check (in production, use proper role-based access)
    if current_user.email != 'demo@gospelmovies.com':
        flash('Access denied. Admin privileges required.', 'error')
        return redirect(url_for('index'))
    
    movies = Movie.query.all()
    users = User.query.all()
    
    stats = {
        'total_movies': len(movies),
        'total_users': len(users),
        'total_views': sum(movie.view_count for movie in movies),
        'premium_users': len([u for u in users if u.subscription_tier in ['premium', 'family']])
    }
    
    return render_template('admin/dashboard.html', movies=movies, stats=stats)

@app.route('/admin/upload', methods=['GET', 'POST'])
@login_required
def upload_movie():
    """Upload new movie content"""
    if current_user.email != 'demo@gospelmovies.com':
        flash('Access denied. Admin privileges required.', 'error')
        return redirect(url_for('index'))
    
    if request.method == 'POST':
        # Handle movie upload
        title = request.form.get('title')
        description = request.form.get('description')
        genre = request.form.get('genre')
        director = request.form.get('director')
        release_year = request.form.get('release_year', type=int)
        duration = request.form.get('duration', type=int)
        
        # Handle file uploads
        video_file = request.files.get('video_file')
        thumbnail_file = request.files.get('thumbnail_file')
        
        video_filename = None
        thumbnail_filename = None
        
        if video_file and allowed_file(video_file.filename, app.config['ALLOWED_VIDEO_EXTENSIONS']):
            video_filename = secure_filename(video_file.filename)
            video_path = os.path.join(app.config['UPLOAD_FOLDER'], 'movies', video_filename)
            video_file.save(video_path)
        
        if thumbnail_file and allowed_file(thumbnail_file.filename, app.config['ALLOWED_IMAGE_EXTENSIONS']):
            thumbnail_filename = secure_filename(thumbnail_file.filename)
            thumbnail_path = os.path.join(app.config['UPLOAD_FOLDER'], 'thumbnails', thumbnail_filename)
            thumbnail_file.save(thumbnail_path)
        
        # Create movie record
        movie = Movie(
            title=title,
            description=description,
            genre=genre,
            director=director,
            release_year=release_year,
            duration=duration,
            video_file=f'/static/uploads/movies/{video_filename}' if video_filename else None,
            thumbnail=f'/static/uploads/thumbnails/{thumbnail_filename}' if thumbnail_filename else None,
            available_qualities='["480p", "720p", "1080p"]'
        )
        
        db.session.add(movie)
        db.session.commit()
        
        flash('Movie uploaded successfully!', 'success')
        return redirect(url_for('admin_dashboard'))
    
    return render_template('admin/upload.html')

# =============================================================================
# RECOMMENDATION SYSTEM
# =============================================================================

def calculate_movie_similarity(movie1, movie2):
    """Calculate similarity score between two movies"""
    similarity_score = 0
    
    # Genre similarity (40% weight)
    if movie1.genre == movie2.genre:
        similarity_score += 0.4
    
    # Release year proximity (20% weight)
    year_diff = abs(movie1.release_year - movie2.release_year)
    if year_diff <= 2:
        similarity_score += 0.2
    elif year_diff <= 5:
        similarity_score += 0.1
    
    # Director similarity (20% weight)
    if movie1.director and movie2.director and movie1.director == movie2.director:
        similarity_score += 0.2
    
    # Rating similarity (10% weight)
    if movie1.app_rating and movie2.app_rating:
        rating_diff = abs(movie1.app_rating - movie2.app_rating)
        if rating_diff <= 0.5:
            similarity_score += 0.1
        elif rating_diff <= 1.0:
            similarity_score += 0.05
    
    # Duration similarity (10% weight)
    duration_diff = abs(movie1.duration - movie2.duration)
    if duration_diff <= 15:
        similarity_score += 0.1
    elif duration_diff <= 30:
        similarity_score += 0.05
    
    return similarity_score

def get_user_preferences(user_id):
    """Analyze user preferences based on viewing history"""
    # Get user's viewing history
    viewing_history = db.session.query(ViewingHistory, Movie).join(Movie).filter(
        ViewingHistory.user_id == user_id,
        ViewingHistory.progress > 70  # Only movies watched significantly
    ).all()
    
    if not viewing_history:
        return None
    
    # Analyze preferences
    genres = {}
    directors = {}
    avg_rating = 0
    avg_duration = 0
    total_movies = len(viewing_history)
    
    for history, movie in viewing_history:
        # Genre preferences
        if movie.genre:
            genres[movie.genre] = genres.get(movie.genre, 0) + 1
        
        # Director preferences
        if movie.director:
            directors[movie.director] = directors.get(movie.director, 0) + 1
        
        # Rating and duration averages
        if movie.app_rating:
            avg_rating += movie.app_rating
        avg_duration += movie.duration
    
    # Calculate preferences
    preferred_genres = sorted(genres.items(), key=lambda x: x[1], reverse=True)[:3]
    preferred_directors = sorted(directors.items(), key=lambda x: x[1], reverse=True)[:3]
    avg_rating = avg_rating / total_movies if total_movies > 0 else 0
    avg_duration = avg_duration / total_movies if total_movies > 0 else 0
    
    return {
        'genres': preferred_genres,
        'directors': preferred_directors,
        'avg_rating': avg_rating,
        'avg_duration': avg_duration,
        'total_watched': total_movies
    }

@app.route('/api/recommendations/<int:user_id>')
@login_required
def get_recommendations(user_id):
    """Get personalized movie recommendations for user"""
    if current_user.id != user_id:
        return jsonify({'error': 'Unauthorized'}), 403
    
    # Get user preferences
    preferences = get_user_preferences(user_id)
    
    # Get movies user hasn't watched
    watched_movie_ids = db.session.query(ViewingHistory.movie_id).filter_by(
        user_id=user_id
    ).subquery()
    
    unwatched_movies = Movie.query.filter(
        ~Movie.id.in_(watched_movie_ids)
    ).all()
    
    if not preferences or not unwatched_movies:
        # Fallback to popular movies
        recommendations = Movie.query.filter(
            ~Movie.id.in_(watched_movie_ids) if watched_movie_ids else True
        ).order_by(Movie.view_count.desc()).limit(10).all()
    else:
        # Score movies based on user preferences
        scored_movies = []
        
        for movie in unwatched_movies:
            score = 0
            
            # Genre preference scoring
            for genre, count in preferences['genres']:
                if movie.genre == genre:
                    score += (count / preferences['total_watched']) * 0.4
            
            # Director preference scoring
            for director, count in preferences['directors']:
                if movie.director == director:
                    score += (count / preferences['total_watched']) * 0.3
            
            # Rating preference scoring
            if movie.app_rating and preferences['avg_rating']:
                rating_diff = abs(movie.app_rating - preferences['avg_rating'])
                if rating_diff <= 0.5:
                    score += 0.2
                elif rating_diff <= 1.0:
                    score += 0.1
            
            # Popularity boost
            if movie.view_count > 1000:
                score += 0.1
            
            # Featured/trending boost
            if movie.is_featured:
                score += 0.05
            if movie.is_trending:
                score += 0.05
            
            scored_movies.append((movie, score))
        
        # Sort by score and get top recommendations
        scored_movies.sort(key=lambda x: x[1], reverse=True)
        recommendations = [movie for movie, score in scored_movies[:10]]
    
    # Format recommendations
    recommendations_data = []
    for movie in recommendations:
        recommendations_data.append({
            'id': movie.id,
            'title': movie.title,
            'description': movie.description,
            'thumbnail': movie.thumbnail,
            'genre': movie.genre,
            'release_year': movie.release_year,
            'duration': movie.duration,
            'app_rating': movie.app_rating,
            'is_featured': movie.is_featured,
            'is_trending': movie.is_trending
        })
    
    return jsonify({
        'recommendations': recommendations_data,
        'user_preferences': preferences
    })

@app.route('/api/similar_movies/<int:movie_id>')
def get_similar_movies(movie_id):
    """Get movies similar to the given movie"""
    target_movie = Movie.query.get_or_404(movie_id)
    all_movies = Movie.query.filter(Movie.id != movie_id).all()
    
    # Calculate similarity scores
    similar_movies = []
    for movie in all_movies:
        similarity = calculate_movie_similarity(target_movie, movie)
        if similarity > 0.3:  # Minimum similarity threshold
            similar_movies.append((movie, similarity))
    
    # Sort by similarity and get top 6
    similar_movies.sort(key=lambda x: x[1], reverse=True)
    top_similar = similar_movies[:6]
    
    # Format response
    similar_data = []
    for movie, similarity in top_similar:
        similar_data.append({
            'id': movie.id,
            'title': movie.title,
            'thumbnail': movie.thumbnail,
            'genre': movie.genre,
            'release_year': movie.release_year,
            'app_rating': movie.app_rating,
            'similarity_score': round(similarity * 100, 1)
        })
    
    return jsonify({
        'similar_movies': similar_data,
        'target_movie': {
            'id': target_movie.id,
            'title': target_movie.title
        }
    })

@app.route('/recommendations')
@login_required
def recommendations_page():
    """Personalized recommendations page"""
    return render_template('recommendations.html')

@app.route('/api/trending_content')
def get_trending_content():
    """Get trending movies and analytics"""
    # Most viewed this week (simulated)
    trending_movies = Movie.query.order_by(Movie.view_count.desc()).limit(10).all()
    
    # Most added to watchlist this week
    popular_watchlist = db.session.query(Movie, func.count(Watchlist.id).label('watchlist_count')).join(
        Watchlist
    ).group_by(Movie.id).order_by(func.count(Watchlist.id).desc()).limit(10).all()
    
    # Top rated movies
    top_rated = Movie.query.filter(Movie.app_rating > 0).order_by(
        Movie.app_rating.desc()
    ).limit(10).all()
    
    return jsonify({
        'trending_movies': [
            {
                'id': movie.id,
                'title': movie.title,
                'thumbnail': movie.thumbnail,
                'view_count': movie.view_count,
                'genre': movie.genre
            } for movie in trending_movies
        ],
        'popular_watchlist': [
            {
                'id': movie.id,
                'title': movie.title,
                'thumbnail': movie.thumbnail,
                'watchlist_count': count
            } for movie, count in popular_watchlist
        ],
        'top_rated': [
            {
                'id': movie.id,
                'title': movie.title,
                'thumbnail': movie.thumbnail,
                'app_rating': movie.app_rating,
                'genre': movie.genre
            } for movie in top_rated
        ]
    })

if __name__ == '__main__':
    with app.app_context():
        db.create_all()
        
        # Add sample data if empty
        if Movie.query.count() == 0:
            sample_movies = [
                {
                    'title': 'The Passion of the Christ',
                    'description': 'A powerful depiction of the final hours of Jesus Christ, showing His love and sacrifice for humanity.',
                    'release_year': 2004,
                    'duration': 127,
                    'genre': 'Drama',
                    'director': 'Mel Gibson',
                    'cast': '["Jim Caviezel", "Monica Bellucci", "Maia Morgenstern"]',
                    'is_featured': True,
                    'app_rating': 4.5,
                    'view_count': 15420,
                    'available_qualities': '["480p", "720p", "1080p"]'
                },
                {
                    'title': 'God\'s Not Dead',
                    'description': 'A college student defends his faith in philosophy class against an atheist professor.',
                    'release_year': 2014,
                    'duration': 113,
                    'genre': 'Drama',
                    'director': 'Harold Cronk',
                    'cast': '["Kevin Sorbo", "Shane Harper", "David A.R. White"]',
                    'is_trending': True,
                    'app_rating': 4.2,
                    'view_count': 8930,
                    'available_qualities': '["480p", "720p", "1080p"]'
                },
                {
                    'title': 'Miracles from Heaven',
                    'description': 'A young girl suffering from a rare digestive disorder finds herself miraculously cured after surviving a terrible accident.',
                    'release_year': 2016,
                    'duration': 109,
                    'genre': 'Drama',
                    'director': 'Patricia Riggen',
                    'cast': '["Jennifer Garner", "Kylie Rogers", "Martin Henderson"]',
                    'is_featured': True,
                    'app_rating': 4.3,
                    'view_count': 12150,
                    'available_qualities': '["480p", "720p", "1080p", "4k"]'
                },
                {
                    'title': 'I Can Only Imagine',
                    'description': 'The inspiring true story behind MercyMe\'s beloved song about forgiveness and redemption.',
                    'release_year': 2018,
                    'duration': 110,
                    'genre': 'Biography',
                    'director': 'Andrew Erwin',
                    'cast': '["J. Michael Finley", "Madeline Carroll", "Dennis Quaid"]',
                    'is_trending': True,
                    'app_rating': 4.6,
                    'view_count': 9870,
                    'available_qualities': '["480p", "720p", "1080p"]'
                },
                {
                    'title': 'War Room',
                    'description': 'A seemingly perfect family disintegrates when the parents\' marriage fails, but they find hope through the power of prayer.',
                    'release_year': 2015,
                    'duration': 120,
                    'genre': 'Drama',
                    'director': 'Alex Kendrick',
                    'cast': '["Priscilla Shirer", "T.C. Stallings", "Karen Abercrombie"]',
                    'is_featured': True,
                    'app_rating': 4.4,
                    'view_count': 11200,
                    'available_qualities': '["480p", "720p", "1080p"]'
                },
                {
                    'title': 'The Case for Christ',
                    'description': 'An investigative journalist and self-proclaimed atheist sets out to disprove the existence of God after his wife becomes a Christian.',
                    'release_year': 2017,
                    'duration': 112,
                    'genre': 'Drama',
                    'director': 'Jon Gunn',
                    'cast': '["Mike Vogel", "Erika Christensen", "Faye Dunaway"]',
                    'app_rating': 4.1,
                    'view_count': 7650,
                    'available_qualities': '["480p", "720p", "1080p"]'
                },
                {
                    'title': 'Breakthrough',
                    'description': 'When her 14-year-old son drowns in a lake, a faithful mother prays for him to come back from the brink of death.',
                    'release_year': 2019,
                    'duration': 116,
                    'genre': 'Drama',
                    'director': 'Roxann Dawson',
                    'cast': '["Chrissy Metz", "Josh Lucas", "Topher Grace"]',
                    'is_trending': True,
                    'app_rating': 4.3,
                    'view_count': 6890,
                    'available_qualities': '["480p", "720p", "1080p", "4k"]'
                },
                {
                    'title': 'Heaven Is for Real',
                    'description': 'A small-town father must find the courage and conviction to share his son\'s extraordinary, life-changing experience with the world.',
                    'release_year': 2014,
                    'duration': 100,
                    'genre': 'Family',
                    'director': 'Randall Wallace',
                    'cast': '["Greg Kinnear", "Kelly Reilly", "Connor Corum"]',
                    'app_rating': 4.0,
                    'view_count': 8450,
                    'available_qualities': '["480p", "720p", "1080p"]'
                },
                {
                    'title': 'Fireproof',
                    'description': 'A firefighter, along with his wife, learns the value of commitment and forgiveness through a 40-day challenge.',
                    'release_year': 2008,
                    'duration': 122,
                    'genre': 'Drama',
                    'director': 'Alex Kendrick',
                    'cast': '["Kirk Cameron", "Erin Bethea", "Ken Bevel"]',
                    'app_rating': 4.2,
                    'view_count': 13200,
                    'available_qualities': '["480p", "720p", "1080p"]'
                },
                {
                    'title': 'Courageous',
                    'description': 'Four men, one calling: To serve and protect. As law enforcement officers, they face challenges that shake them to the core.',
                    'release_year': 2011,
                    'duration': 129,
                    'genre': 'Drama',
                    'director': 'Alex Kendrick',
                    'cast': '["Alex Kendrick", "Ken Bevel", "Kevin Downes"]',
                    'app_rating': 4.3,
                    'view_count': 10100,
                    'available_qualities': '["480p", "720p", "1080p"]'
                }
            ]
            
            for movie_data in sample_movies:
                movie = Movie(**movie_data)
                db.session.add(movie)
            
            db.session.commit()
            print("Sample movies added successfully!")
        
        # Create demo user if doesn't exist
        if not User.query.filter_by(email='demo@gospelmovies.com').first():
            demo_user = User(
                username='demo_user',
                email='demo@gospelmovies.com',
                first_name='Demo',
                last_name='User',
                subscription_tier='premium'
            )
            demo_user.set_password('demo123')
            db.session.add(demo_user)
            db.session.commit()
            print("Demo user created successfully!")
            print("   Email: demo@gospelmovies.com")
            print("   Password: demo123")
    
    app.run(debug=True, host='0.0.0.0', port=5000)