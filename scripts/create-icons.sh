#!/bin/bash

# Create icons directory if it doesn't exist
mkdir -p public/icons

# Copy SVG icon to all required sizes (as fallback)
cp public/icons/icon.svg public/icons/icon-72x72.svg
cp public/icons/icon.svg public/icons/icon-96x96.svg
cp public/icons/icon.svg public/icons/icon-128x128.svg
cp public/icons/icon.svg public/icons/icon-144x144.svg
cp public/icons/icon.svg public/icons/icon-152x152.svg
cp public/icons/icon.svg public/icons/icon-192x192.svg
cp public/icons/icon.svg public/icons/icon-384x384.svg
cp public/icons/icon.svg public/icons/icon-512x512.svg
cp public/icons/icon.svg public/icons/apple-touch-icon.svg
cp public/icons/icon.svg public/favicon.svg

echo "Icon files created. SVG versions will work as fallback."
echo "For production, convert these to PNG using an image processing tool."
