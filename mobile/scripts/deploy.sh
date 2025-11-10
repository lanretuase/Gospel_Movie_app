#!/bin/bash

# Gospel Movies Mobile App Deployment Script
# Builds and deploys the app to app stores

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
APP_NAME="Gospel Movies"
BUNDLE_ID="com.gospelmovies.app"
VERSION=$(node -p "require('./package.json').version")
BUILD_NUMBER=$(date +%Y%m%d%H%M)

echo -e "${BLUE}🎬 Gospel Movies Mobile App Deployment${NC}"
echo -e "${BLUE}======================================${NC}"
echo "Version: $VERSION"
echo "Build: $BUILD_NUMBER"
echo ""

# Function to print status
print_status() {
    echo -e "${GREEN}✓${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}⚠${NC} $1"
}

print_error() {
    echo -e "${RED}✗${NC} $1"
}

# Check if we're in the right directory
if [ ! -f "package.json" ]; then
    print_error "package.json not found. Please run this script from the mobile app root directory."
    exit 1
fi

# Parse command line arguments
PLATFORM=""
BUILD_TYPE="release"
UPLOAD_TO_STORE=false

while [[ $# -gt 0 ]]; do
    case $1 in
        --platform)
            PLATFORM="$2"
            shift 2
            ;;
        --build-type)
            BUILD_TYPE="$2"
            shift 2
            ;;
        --upload)
            UPLOAD_TO_STORE=true
            shift
            ;;
        --help)
            echo "Usage: $0 [OPTIONS]"
            echo ""
            echo "Options:"
            echo "  --platform PLATFORM    Build for specific platform (android|ios|both)"
            echo "  --build-type TYPE       Build type (debug|release)"
            echo "  --upload               Upload to app stores after build"
            echo "  --help                 Show this help message"
            exit 0
            ;;
        *)
            print_error "Unknown option: $1"
            exit 1
            ;;
    esac
done

# Default to both platforms if not specified
if [ -z "$PLATFORM" ]; then
    PLATFORM="both"
fi

echo "Platform: $PLATFORM"
echo "Build Type: $BUILD_TYPE"
echo "Upload to Store: $UPLOAD_TO_STORE"
echo ""

# Install dependencies
echo -e "${BLUE}📦 Installing dependencies...${NC}"
npm install
print_status "Dependencies installed"

# Clean previous builds
echo -e "${BLUE}🧹 Cleaning previous builds...${NC}"
if [ "$PLATFORM" = "android" ] || [ "$PLATFORM" = "both" ]; then
    cd android && ./gradlew clean && cd ..
    print_status "Android build cleaned"
fi

if [ "$PLATFORM" = "ios" ] || [ "$PLATFORM" = "both" ]; then
    if [ -d "ios" ]; then
        cd ios && xcodebuild clean -workspace GospelMovies.xcworkspace -scheme GospelMovies && cd ..
        print_status "iOS build cleaned"
    fi
fi

# Build Android
if [ "$PLATFORM" = "android" ] || [ "$PLATFORM" = "both" ]; then
    echo -e "${BLUE}🤖 Building Android app...${NC}"
    
    if [ "$BUILD_TYPE" = "release" ]; then
        # Check for release keystore
        if [ ! -f "android/app/gospel-movies-release.keystore" ]; then
            print_warning "Release keystore not found. Creating debug build instead."
            BUILD_TYPE="debug"
        fi
    fi
    
    cd android
    if [ "$BUILD_TYPE" = "release" ]; then
        ./gradlew assembleRelease
        print_status "Android release APK built"
        
        # Build AAB for Play Store
        ./gradlew bundleRelease
        print_status "Android App Bundle built"
        
        APK_PATH="app/build/outputs/apk/release/app-release.apk"
        AAB_PATH="app/build/outputs/bundle/release/app-release.aab"
        
        echo "APK: android/$APK_PATH"
        echo "AAB: android/$AAB_PATH"
    else
        ./gradlew assembleDebug
        print_status "Android debug APK built"
        
        APK_PATH="app/build/outputs/apk/debug/app-debug.apk"
        echo "APK: android/$APK_PATH"
    fi
    cd ..
fi

# Build iOS
if [ "$PLATFORM" = "ios" ] || [ "$PLATFORM" = "both" ]; then
    echo -e "${BLUE}🍎 Building iOS app...${NC}"
    
    if [ ! -d "ios" ]; then
        print_error "iOS directory not found. Run 'npx react-native run-ios' first."
        exit 1
    fi
    
    cd ios
    
    # Install CocoaPods dependencies
    pod install
    print_status "CocoaPods dependencies installed"
    
    if [ "$BUILD_TYPE" = "release" ]; then
        # Build for release
        xcodebuild -workspace GospelMovies.xcworkspace \
                   -scheme GospelMovies \
                   -configuration Release \
                   -destination generic/platform=iOS \
                   -archivePath build/GospelMovies.xcarchive \
                   archive
        
        print_status "iOS archive created"
        
        # Export IPA
        xcodebuild -exportArchive \
                   -archivePath build/GospelMovies.xcarchive \
                   -exportOptionsPlist ExportOptions.plist \
                   -exportPath build/
        
        print_status "iOS IPA exported"
        
        IPA_PATH="build/Gospel Movies.ipa"
        echo "IPA: ios/$IPA_PATH"
    else
        # Build for simulator
        xcodebuild -workspace GospelMovies.xcworkspace \
                   -scheme GospelMovies \
                   -configuration Debug \
                   -destination 'platform=iOS Simulator,name=iPhone 14' \
                   build
        
        print_status "iOS debug build completed"
    fi
    cd ..
fi

# Upload to app stores
if [ "$UPLOAD_TO_STORE" = true ] && [ "$BUILD_TYPE" = "release" ]; then
    echo -e "${BLUE}🚀 Uploading to app stores...${NC}"
    
    # Upload Android to Play Store
    if [ "$PLATFORM" = "android" ] || [ "$PLATFORM" = "both" ]; then
        if [ -f "android/$AAB_PATH" ]; then
            echo "Uploading Android App Bundle to Play Store..."
            # This would use Google Play Console API or fastlane
            print_warning "Manual upload required: android/$AAB_PATH"
        fi
    fi
    
    # Upload iOS to App Store
    if [ "$PLATFORM" = "ios" ] || [ "$PLATFORM" = "both" ]; then
        if [ -f "ios/$IPA_PATH" ]; then
            echo "Uploading iOS app to App Store..."
            cd ios
            xcrun altool --upload-app \
                        --type ios \
                        --file "$IPA_PATH" \
                        --username "$APPLE_ID" \
                        --password "$APPLE_APP_PASSWORD"
            cd ..
            print_status "iOS app uploaded to App Store Connect"
        fi
    fi
fi

# Generate release notes
echo -e "${BLUE}📝 Generating release notes...${NC}"
cat > RELEASE_NOTES.md << EOF
# Gospel Movies v$VERSION (Build $BUILD_NUMBER)

## 🎬 What's New

### Features
- Cross-platform mobile streaming app
- Netflix-style user interface
- Offline video downloads
- Social features and user interactions
- Push notifications
- Biometric authentication
- Stripe payment integration

### Technical Improvements
- React Native 0.72.6
- Native video player with adaptive streaming
- SQLite offline storage
- Firebase push notifications
- Advanced security features

### Platforms
- iOS 12.0+
- Android 6.0+ (API 23)

## 📱 Installation

### Android
- Download APK: android/$APK_PATH
- Play Store: Coming soon

### iOS
- TestFlight: Coming soon
- App Store: Coming soon

## 🔧 Development

\`\`\`bash
# Install dependencies
npm install

# Run on Android
npm run android

# Run on iOS
npm run ios
\`\`\`

---
Built with ❤️ for the Gospel community
EOF

print_status "Release notes generated: RELEASE_NOTES.md"

echo ""
echo -e "${GREEN}🎉 Deployment completed successfully!${NC}"
echo -e "${GREEN}===========================================${NC}"

if [ "$BUILD_TYPE" = "release" ]; then
    echo "Release builds created:"
    if [ "$PLATFORM" = "android" ] || [ "$PLATFORM" = "both" ]; then
        echo "  📱 Android APK: android/$APK_PATH"
        if [ -f "android/$AAB_PATH" ]; then
            echo "  📦 Android AAB: android/$AAB_PATH"
        fi
    fi
    if [ "$PLATFORM" = "ios" ] || [ "$PLATFORM" = "both" ]; then
        if [ -f "ios/$IPA_PATH" ]; then
            echo "  🍎 iOS IPA: ios/$IPA_PATH"
        fi
    fi
    echo ""
    echo "Next steps:"
    echo "1. Test the builds on physical devices"
    echo "2. Upload to app stores for review"
    echo "3. Update app store listings with screenshots and descriptions"
    echo "4. Monitor crash reports and user feedback"
else
    echo "Debug builds completed for testing"
fi

echo ""
echo "Happy streaming! 🎬✨"
