# 🎬 Gospel Movies Mobile App

A cross-platform mobile streaming application for iOS and Android, built with React Native. Stream faith-based movies with a Netflix-style interface, social features, and offline viewing capabilities.

## ✨ Features

### 🎥 **Core Streaming**
- **Netflix-style UI** - Modern, intuitive interface
- **Adaptive Video Streaming** - Quality adjusts to network conditions
- **Offline Downloads** - Watch movies without internet
- **Multiple Quality Options** - 480p, 720p, 1080p, Auto
- **Resume Playback** - Continue where you left off
- **Chromecast Support** - Stream to TV

### 👥 **Social Features**
- **User Profiles** - Personalized viewing experience
- **Follow System** - Connect with other users
- **Activity Feed** - See what friends are watching
- **Reviews & Ratings** - Share your thoughts
- **Social Watchlists** - Collaborative movie lists
- **Share Movies** - Recommend to friends

### 🔒 **Security & Authentication**
- **Biometric Login** - Face ID / Fingerprint
- **Secure Storage** - Encrypted user data
- **Session Management** - Automatic logout
- **Multi-device Support** - Sync across devices

### 💳 **Subscription Management**
- **Stripe Integration** - Secure payments
- **Multiple Tiers** - Basic, Premium, Family
- **In-app Purchases** - Seamless upgrades
- **Subscription Status** - Real-time updates

### 📱 **Mobile-Specific**
- **Push Notifications** - New movies, social activity
- **Background Downloads** - Continue downloading when app is closed
- **Picture-in-Picture** - Watch while using other apps
- **Orientation Support** - Portrait and landscape modes
- **Gesture Controls** - Swipe for brightness/volume

## 🚀 Quick Start

### Prerequisites
- Node.js 16+
- React Native CLI
- Android Studio (for Android)
- Xcode (for iOS)
- CocoaPods (for iOS)

### Installation

```bash
# Clone the repository
git clone https://github.com/your-org/gospel-movies-mobile.git
cd gospel-movies-mobile

# Install dependencies
npm install

# iOS setup
cd ios && pod install && cd ..

# Start Metro bundler
npm start

# Run on Android
npm run android

# Run on iOS
npm run ios
```

### Environment Setup

Create a `.env` file in the root directory:

```env
# API Configuration
API_BASE_URL=http://localhost:5000
API_TIMEOUT=30000

# Firebase Configuration
FIREBASE_API_KEY=your_firebase_api_key
FIREBASE_PROJECT_ID=gospel-movies
FIREBASE_MESSAGING_SENDER_ID=your_sender_id

# Stripe Configuration
STRIPE_PUBLISHABLE_KEY=pk_test_your_stripe_key

# App Configuration
APP_VERSION=1.0.0
BUILD_NUMBER=1
```

## 📱 Platform Support

### iOS
- **Minimum Version**: iOS 12.0
- **Supported Devices**: iPhone 6s and newer, iPad (5th generation) and newer
- **Features**: Face ID, Touch ID, Background App Refresh, Picture-in-Picture

### Android
- **Minimum SDK**: API 23 (Android 6.0)
- **Target SDK**: API 33 (Android 13)
- **Architecture**: ARM64, ARMv7, x86, x86_64
- **Features**: Fingerprint, Background Downloads, Adaptive Icons

## 🏗️ Architecture

### Project Structure
```
mobile/
├── src/
│   ├── components/          # Reusable UI components
│   │   ├── common/         # Generic components
│   │   ├── movies/         # Movie-related components
│   │   ├── video/          # Video player components
│   │   └── auth/           # Authentication components
│   ├── screens/            # Screen components
│   │   ├── main/           # Main app screens
│   │   ├── auth/           # Authentication screens
│   │   └── movie/          # Movie detail screens
│   ├── services/           # API and business logic
│   │   ├── ApiService.js   # HTTP client
│   │   ├── AuthService.js  # Authentication
│   │   ├── OfflineService.js # Offline functionality
│   │   └── NotificationService.js # Push notifications
│   ├── context/            # React Context providers
│   ├── theme/              # Design system
│   └── utils/              # Helper functions
├── android/                # Android-specific code
├── ios/                    # iOS-specific code
└── scripts/                # Build and deployment scripts
```

### Key Technologies
- **React Native 0.72.6** - Cross-platform framework
- **React Navigation 6** - Navigation library
- **React Native Video** - Video playback
- **SQLite** - Local database
- **AsyncStorage** - Persistent storage
- **Firebase** - Push notifications
- **Stripe** - Payment processing
- **FastImage** - Optimized image loading

## 🔧 Development

### Available Scripts

```bash
# Development
npm start                   # Start Metro bundler
npm run android            # Run on Android
npm run ios               # Run on iOS
npm run lint              # Run ESLint
npm test                  # Run tests

# Building
npm run build:android     # Build Android APK
npm run build:ios        # Build iOS archive
npm run build:both       # Build for both platforms

# Deployment
./scripts/deploy.sh --platform both --build-type release --upload
```

### Code Style
- **ESLint** - JavaScript linting
- **Prettier** - Code formatting
- **TypeScript** - Type checking (optional)

### Testing
```bash
# Unit tests
npm test

# E2E tests (Detox)
npm run test:e2e:android
npm run test:e2e:ios
```

## 📦 Building for Production

### Android Release

1. **Generate Keystore**:
```bash
keytool -genkeypair -v -keystore gospel-movies-release.keystore -alias gospel-movies -keyalg RSA -keysize 2048 -validity 10000
```

2. **Configure Gradle**:
```properties
# android/gradle.properties
GOSPEL_UPLOAD_STORE_FILE=gospel-movies-release.keystore
GOSPEL_UPLOAD_KEY_ALIAS=gospel-movies
GOSPEL_UPLOAD_STORE_PASSWORD=your_store_password
GOSPEL_UPLOAD_KEY_PASSWORD=your_key_password
```

3. **Build**:
```bash
cd android && ./gradlew assembleRelease
```

### iOS Release

1. **Configure Signing** in Xcode
2. **Archive**:
```bash
cd ios && xcodebuild -workspace GospelMovies.xcworkspace -scheme GospelMovies -configuration Release -destination generic/platform=iOS -archivePath build/GospelMovies.xcarchive archive
```

3. **Export IPA**:
```bash
xcodebuild -exportArchive -archivePath build/GospelMovies.xcarchive -exportOptionsPlist ExportOptions.plist -exportPath build/
```

## 🚀 Deployment

### Automated Deployment
```bash
# Build and deploy to both platforms
./scripts/deploy.sh --platform both --build-type release --upload

# Android only
./scripts/deploy.sh --platform android --build-type release

# iOS only
./scripts/deploy.sh --platform ios --build-type release
```

### App Store Submission

#### Google Play Store
1. Upload AAB file to Play Console
2. Complete store listing
3. Set up app signing
4. Submit for review

#### Apple App Store
1. Upload IPA to App Store Connect
2. Complete app information
3. Submit for review
4. Manage TestFlight beta testing

## 🔐 Security

### Data Protection
- **Encrypted Storage** - Sensitive data encrypted at rest
- **Secure Communication** - HTTPS/TLS for all API calls
- **Certificate Pinning** - Prevent man-in-the-middle attacks
- **Biometric Authentication** - Face ID/Touch ID support

### Privacy
- **Data Minimization** - Collect only necessary data
- **User Consent** - Explicit permission for tracking
- **GDPR Compliance** - Right to deletion and data portability
- **Local Processing** - Minimize data sent to servers

## 📊 Analytics & Monitoring

### Crash Reporting
- **Crashlytics** - Real-time crash reporting
- **Error Boundaries** - Graceful error handling
- **Performance Monitoring** - App performance metrics

### User Analytics
- **Usage Tracking** - Feature adoption and usage patterns
- **Retention Metrics** - User engagement and churn
- **A/B Testing** - Feature experimentation

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Development Guidelines
- Follow React Native best practices
- Write unit tests for new features
- Update documentation
- Test on both iOS and Android
- Ensure accessibility compliance

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

### Documentation
- [React Native Docs](https://reactnative.dev/docs/getting-started)
- [API Documentation](../docs/api.md)
- [Troubleshooting Guide](../docs/troubleshooting.md)

### Community
- [Discord Server](https://discord.gg/gospel-movies)
- [GitHub Issues](https://github.com/your-org/gospel-movies/issues)
- [Stack Overflow](https://stackoverflow.com/questions/tagged/gospel-movies)

### Contact
- **Email**: support@gospelmovies.com
- **Website**: https://gospelmovies.com
- **Twitter**: [@GospelMoviesApp](https://twitter.com/GospelMoviesApp)

---

**Built with ❤️ for the Gospel community**

*Bringing faith-based entertainment to your mobile device*
