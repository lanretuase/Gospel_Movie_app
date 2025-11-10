# 🎬 Gospel Movies - World's #1 Gospel Streaming Platform

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)
[![Python](https://img.shields.io/badge/python-3.8+-blue.svg)](https://www.python.org/downloads/)
[![Flask](https://img.shields.io/badge/flask-2.3.3-green.svg)](https://flask.palletsprojects.com/)

A professional Netflix-style gospel movie streaming platform built with Flask, featuring social interactions, advanced analytics, and mobile support.

## ✨ Features

### Core Features
- **🎨 Netflix-Style UI**: Modern, responsive design with superior UX
- **🔐 User Authentication**: Secure login/registration with session management
- **💳 Subscription System**: Multiple tiers (Free, Basic, Premium, Family) with Stripe integration
- **🎥 Advanced Video Player**: Quality selection, progress tracking, picture-in-picture
- **🔍 Smart Search**: Advanced filtering and search capabilities
- **📱 Responsive Design**: Optimized for all devices (desktop, tablet, mobile)

### Social Features
- **👥 Social Connections**: Follow/unfollow users, build your network
- **💬 Activity Feed**: See what your friends are watching and reviewing
- **⭐ Reviews & Ratings**: Write detailed reviews, rate movies, mark spoilers
- **👍 Engagement**: Like reviews, mark them as helpful
- **🎯 Recommendations**: Get personalized suggestions based on viewing habits
- **📊 User Profiles**: Comprehensive profiles with stats and activity history

### Advanced Features
- **📊 Analytics Dashboard**: Comprehensive platform analytics and insights
- **🎬 Movie Management**: Browse, search, filter extensive movie library
- **📝 Watchlist**: Create and manage personal movie collections
- **🔔 Notifications**: Real-time updates for social interactions
- **🌐 Social Sharing**: Share movies via social media platforms
- **📈 Performance Tracking**: View counts, ratings, engagement metrics

### Mobile App (React Native)
- **📱 Cross-Platform**: iOS and Android native apps
- **🔒 Biometric Auth**: Face ID/Touch ID/Fingerprint login
- **💾 Offline Downloads**: Download movies for offline viewing
- **🔔 Push Notifications**: Stay updated with new content and interactions
- **🎯 Adaptive Streaming**: Quality adjustment based on network conditions

## 🚀 Quick Start

### Prerequisites
- Python 3.8 or higher
- pip (Python package manager)
- Git

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/lanretuase/Gospel_Movie_app.git
   cd Gospel_Movie_app
   ```

2. **Create virtual environment** (recommended)
   ```bash
   python -m venv venv
   
   # Windows
   venv\Scripts\activate
   
   # macOS/Linux
   source venv/bin/activate
   ```

3. **Install dependencies**
   ```bash
   pip install -r requirements.txt
   ```

4. **Set up environment variables**
   ```bash
   # Copy the example environment file
   cp .env.example .env
   
   # Edit .env and add your configuration
   ```

5. **Run the application**
   ```bash
   python main.py
   ```

6. **Visit the application**
   ```
   http://localhost:5000
   ```

## 🎮 Demo Account

- **Username**: `demo@gospelmovies.com`
- **Password**: `demo123`

## 🛠️ Technology Stack

### Backend
- **Flask** - Web framework
- **SQLAlchemy** - ORM for database operations
- **Flask-Login** - User session management
- **Flask-WTF** - Form handling and CSRF protection
- **Flask-Mail** - Email functionality
- **Flask-Talisman** - Security headers
- **Gunicorn** - WSGI HTTP server
- **Celery** - Background task processing
- **Redis** - Caching and session storage

### Frontend
- **Bootstrap 5** - UI framework
- **Custom CSS** - Modern, Netflix-inspired design
- **JavaScript** - Interactive features
- **jQuery** - DOM manipulation
- **AJAX** - Asynchronous requests

### Database
- **SQLite** - Development database
- **PostgreSQL** - Production database (recommended)

### Payment Processing
- **Stripe** - Subscription and payment management

### Mobile (React Native)
- **React Native 0.72.6** - Cross-platform mobile framework
- **Firebase** - Push notifications
- **SQLite** - Local data storage
- **React Navigation** - App navigation

## 📁 Project Structure

```
Gospel_Movie_app/
├── main.py                    # Main application file
├── config.py                  # Configuration settings
├── requirements.txt           # Python dependencies
├── .env.example              # Environment variables template
├── .gitignore                # Git ignore rules
├── Dockerfile                # Docker configuration
├── docker-compose.yml        # Docker Compose setup
├── nginx.conf                # Nginx configuration
│
├── templates/                # HTML templates
│   ├── base.html            # Base template
│   ├── index.html           # Homepage
│   ├── movies.html          # Movie browsing
│   ├── movie_detail.html    # Movie details page
│   ├── watch.html           # Video player
│   ├── profile.html         # User profile
│   ├── social.html          # Social feed
│   ├── watchlist.html       # User watchlist
│   ├── subscription.html    # Subscription management
│   ├── recommendations.html # Personalized recommendations
│   ├── search_results.html  # Search results
│   ├── auth/                # Authentication pages
│   │   ├── login.html
│   │   └── register.html
│   └── admin/               # Admin pages
│       ├── dashboard.html
│       └── analytics.html
│
├── static/                   # Static files
│   ├── css/                 # Stylesheets
│   ├── js/                  # JavaScript files
│   ├── images/              # Images
│   └── uploads/             # User uploads
│
├── instance/                # Instance-specific files
│   └── gospel_movies.db    # SQLite database (development)
│
└── mobile/                  # React Native mobile app
    ├── src/
    │   ├── screens/        # App screens
    │   ├── components/     # Reusable components
    │   ├── services/       # API services
    │   └── utils/          # Utility functions
    ├── android/            # Android native code
    ├── ios/                # iOS native code
    └── package.json        # Node dependencies
```

## 🔧 Configuration

### Environment Variables

Create a `.env` file based on `.env.example`:

```env
# Flask Configuration
SECRET_KEY=your-super-secret-key-here
FLASK_ENV=development

# Database Configuration
DATABASE_URL=sqlite:///gospel_movies.db

# Stripe Configuration (optional)
STRIPE_PUBLISHABLE_KEY=pk_test_your_key
STRIPE_SECRET_KEY=sk_test_your_key

# Email Configuration (optional)
MAIL_SERVER=smtp.gmail.com
MAIL_PORT=587
MAIL_USERNAME=your-email@gmail.com
MAIL_PASSWORD=your-app-password
```

## 🐳 Docker Deployment

### Using Docker Compose

```bash
# Build and start services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

### Manual Docker Build

```bash
# Build image
docker build -t gospel-movies .

# Run container
docker run -p 5000:5000 gospel-movies
```

## 📱 Mobile App Setup

### Prerequisites
- Node.js 14+
- React Native CLI
- Android Studio (for Android)
- Xcode (for iOS, macOS only)

### Installation

```bash
cd mobile
npm install

# iOS
cd ios && pod install && cd ..
npx react-native run-ios

# Android
npx react-native run-android
```

## 🎯 Key Features Breakdown

### User Management
- Secure registration and authentication
- Profile management with statistics
- Activity history tracking
- Social connections (followers/following)

### Content Management
- Extensive movie library
- Advanced search and filtering
- Genre-based categorization
- Rating and review system
- Watchlist functionality

### Social Features
- User activity feed
- Follow/unfollow functionality
- Review engagement (likes, helpful votes)
- Personalized recommendations
- Social sharing

### Analytics & Insights
- Platform overview metrics
- Content performance tracking
- User behavior analysis
- Revenue analytics
- Engagement metrics

### Security Features
- CSRF protection
- Secure session management
- Password hashing with bcrypt
- Content Security Policy (CSP)
- HTTPS enforcement
- Rate limiting

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 👨‍💻 Developer

**Lanre Tuase**
- GitHub: [@lanretuase](https://github.com/lanretuase)

## 🙏 Acknowledgments

- Built with Flask and modern web technologies
- Inspired by Netflix and modern streaming platforms
- Designed for the gospel community

## 📞 Support

For support, email support@gospelmovies.com or open an issue on GitHub.

---

**Professional Gospel Movie Streaming Platform © 2024**
