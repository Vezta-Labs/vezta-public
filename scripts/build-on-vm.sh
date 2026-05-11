#!/bin/bash
# Build script to run on VM via SSH
# Usage: ./scripts/build-on-vm.sh <branch> <github_sha>

set -e

BRANCH=$1
GITHUB_SHA=$2

if [ -z "$BRANCH" ] || [ -z "$GITHUB_SHA" ]; then
    echo "Usage: $0 <branch> <github_sha>"
    exit 1
fi

# Determine environment based on branch
if [ "$BRANCH" = "main" ]; then
    ENVIRONMENT="production"
    BACKEND_URL="https://backend.vezta.io"
    WS_URL="wss://backend.vezta.io/ws"
else
    ENVIRONMENT="staging"
    BACKEND_URL="https://staging.backend.vezta.io"
    WS_URL="wss://staging.backend.vezta.io/ws"
fi

BUILD_DIR="/tmp/vezta-fe-build-$GITHUB_SHA"
OUTPUT_DIR="/tmp/vezta-fe-output-$GITHUB_SHA"

echo "=== Building Vezta Frontend on VM ==="
echo "Branch: $BRANCH"
echo "Environment: $ENVIRONMENT"
echo "Build dir: $BUILD_DIR"
echo "Output dir: $OUTPUT_DIR"

# Clean up any existing build directory
rm -rf "$BUILD_DIR" "$OUTPUT_DIR"
mkdir -p "$BUILD_DIR" "$OUTPUT_DIR"

echo ""
echo "=== Building Docker image ==="
docker build \
    -f Dockerfile.build \
    --build-arg NEXT_PUBLIC_BACKEND_URL="$BACKEND_URL" \
    --build-arg NEXT_PUBLIC_WS_URL="$WS_URL" \
    --build-arg NEXT_PUBLIC_GOOGLE_CLIENT_ID="$NEXT_PUBLIC_GOOGLE_CLIENT_ID" \
    -t "vezta-fe-build:$GITHUB_SHA" \
    "$BUILD_DIR"

echo ""
echo "=== Extracting build output ==="
# Create a temporary container to copy files
CONTAINER_ID=$(docker create "vezta-fe-build:$GITHUB_SHA")
docker cp "$CONTAINER_ID:/app/.vercel/output" "$OUTPUT_DIR/"
docker rm "$CONTAINER_ID"

echo ""
echo "=== Cleaning up Docker image ==="
docker rmi "vezta-fe-build:$GITHUB_SHA" || true

echo ""
echo "=== Build complete ==="
echo "Output available at: $OUTPUT_DIR/output"
ls -la "$OUTPUT_DIR/output"
