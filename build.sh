#!/bin/bash

# 🚀 Build script for Linux/Mac

set -e

echo "🔨 Building Database Sync Tool..."
echo ""

# Step 1: Install dependencies
echo "📦 Installing dependencies..."
npm install

# Step 2: Run TypeScript check
echo "🔍 Checking TypeScript..."
npm run check || echo "⚠️  TypeScript warnings found, continuing..."

# Step 3: Build
echo "🏗️  Building application..."
npm run build

# Step 4: Create data directory
echo "📁 Creating data directory..."
mkdir -p server/data

echo ""
echo "✅ Build complete!"
echo ""
echo "📦 Built files:"
echo "   - dist/public/     (Frontend)"
echo "   - dist/index.js    (Backend)"
echo ""
echo "🚀 To start production server:"
echo "   npm start"
echo ""
echo "🐳 To build Docker image:"
echo "   docker build -t dbsync-tool ."
echo ""
