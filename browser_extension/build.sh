#!/bin/bash

# Build script for Manga Translation Browser Extension

set -e

echo "🔧 Building Manga Translation Extension..."

# Check if Chrome is available
if ! command -v google-chrome && ! command -v chromium-browser && ! command -v chrome; then
    echo "❌ Chrome/Chromium not found. Please install Chrome or Chromium."
    exit 1
fi

# Create build directory
BUILD_DIR="build/extension"
rm -rf $BUILD_DIR
mkdir -p $BUILD_DIR

echo "📁 Creating extension package..."

# Copy all extension files
cp -r browser_extension/* $BUILD_DIR/

# Validate manifest
if ! python3 -m json.tool $BUILD_DIR/manifest.json &> /dev/null; then
    echo "❌ Invalid manifest.json"
    exit 1
fi

# Check file permissions
echo "🔍 Checking file permissions..."
find $BUILD_DIR -type f -name "*.js" -exec chmod 644 {} \;
find $BUILD_DIR -type f -name "*.html" -exec chmod 644 {} \;
find $BUILD_DIR -type f -name "*.css" -exec chmod 644 {} \;

# Create zip package
echo "📦 Creating extension package..."
cd $BUILD_DIR
zip -r ../manga-translation-extension.zip .
cd - > /dev/null

echo "✅ Extension built successfully!"
echo "📁 Location: $BUILD_DIR"
echo "📦 Package: build/manga-translation-extension.zip"
echo ""
echo "💡 To install:"
echo "1. Open Chrome://extensions/"
echo "2. Enable Developer mode"
echo "3. Click 'Load unpacked'"
echo "4. Select the 'build/extension' directory"
echo ""
echo "🔧 To test the extension:"
echo "1. Load the extension in Chrome"
echo "2. Navigate to a manga page"
echo "3. Click the extension icon"
echo "4. Toggle 'Enable Detection'"
echo "5. Observe text region highlights"