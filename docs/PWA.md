# Progressive Web App (PWA) Documentation

This application is configured as a Progressive Web App, providing an app-like experience with offline support, fast loading, and the ability to install on devices.

## Features

### 🚀 Installation
- **Install on Mobile**: Add to home screen from browser menu
- **Install on Desktop**: Click the install button in the address bar or use the in-app prompt
- **Install Prompt**: Automatically appears for users who haven't installed yet
- **Cross-Platform**: Works on iOS, Android, Windows, Mac, and Linux

### 📱 App-Like Experience
- **Standalone Mode**: Runs in its own window without browser UI
- **Custom Splash Screen**: Shows app icon and theme colors on launch
- **Status Bar Integration**: Matches app theme on mobile devices
- **App Shortcuts**: Quick actions from home screen/taskbar

### ⚡ Performance
- **Offline Support**: Core functionality works without internet
- **Fast Loading**: Cached assets load instantly
- **Runtime Caching**: Images and media cached for faster browsing
- **Background Updates**: New versions downloaded automatically

### 🔄 Updates
- **Auto-Update**: Service worker updates automatically
- **Update Prompt**: Notifies users when new version is available
- **Seamless Refresh**: One-click update without losing state

## Technical Implementation

### Service Worker
The app uses a custom service worker (`/public/sw.js`) with the following strategies:

- **Static Assets**: Cache-first for HTML, CSS, JavaScript
- **Nostr Images**: Cache-first for images from nostr.build and blossom servers
- **Navigation**: Network-first with offline fallback
- **Runtime Cache**: Stores frequently accessed resources

### Manifest Configuration
Web app manifest located at `/public/manifest.webmanifest` includes:

- **Name & Description**: App identity and description
- **Icons**: Multiple sizes for different devices (SVG-based)
- **Theme Colors**: Light and dark mode colors
- **Display Mode**: Standalone for app-like experience
- **Shortcuts**: Quick actions (Create Post, Global Feed)
- **Categories**: Social, News

### Caching Strategy

#### Cached Resources
1. **Static Assets** (Cache-first)
   - HTML, CSS, JavaScript files
   - App icons and manifest
   - Fonts

2. **Nostr Media** (Cache-first, 30-day expiration)
   - Images from nostr.build
   - Images from image.nostr.build
   - Files from Blossom servers (blossom.primal.net, nostr.download)
   - Maximum 100-150 entries

3. **Runtime Resources** (Network-first with cache fallback)
   - API responses
   - Dynamic content

#### Not Cached
- WebSocket connections (relay connections)
- Real-time data streams

## Installation Instructions

### Mobile (iOS)

1. Open the app in Safari
2. Tap the Share button (box with arrow)
3. Scroll down and tap "Add to Home Screen"
4. Name the app and tap "Add"

**Note**: iOS requires Safari browser for PWA installation

### Mobile (Android)

1. Open the app in Chrome or Firefox
2. Tap the menu button (three dots)
3. Tap "Install app" or "Add to Home screen"
4. Follow the prompts

**Or use the in-app install prompt:**
- A banner will appear at the bottom
- Tap "Install" to add to home screen

### Desktop (Chrome/Edge)

1. Open the app in Chrome or Edge
2. Look for the install icon (⊕) in the address bar
3. Click the icon and confirm installation

**Or use the in-app install prompt:**
- A card will appear in the bottom-right
- Click "Install" to add as desktop app

### Desktop (Firefox)

1. Open the app in Firefox
2. Click the menu button (three lines)
3. Click "Install [App Name]"
4. Follow the prompts

## Offline Functionality

### What Works Offline
- ✅ View previously loaded posts and threads
- ✅ View cached user profiles
- ✅ Navigate between pages
- ✅ View cached images and media
- ✅ Access the app interface

### What Requires Connection
- ❌ Load new posts
- ❌ Create or publish posts
- ❌ Send reactions or interact with posts
- ❌ Upload files
- ❌ Load uncached images
- ❌ Real-time updates from relays

## Update Process

1. **Background Check**: Service worker checks for updates every hour
2. **Download**: New version downloaded in background
3. **Notification**: Update prompt appears when ready
4. **Installation**: Click "Update Now" to reload and apply
5. **Cache Refresh**: Old cache cleared, new assets cached

## Development

### Testing PWA Features

**Local Development:**
```bash
npm run dev
```
- Service worker enabled in dev mode
- Install prompt works in development
- Updates may require manual refresh

**Production Build:**
```bash
npm run build
npm run preview
```
- Test full PWA functionality
- Verify service worker caching
- Test offline mode

### Debugging

**Chrome DevTools:**
1. Open DevTools (F12)
2. Go to "Application" tab
3. Check "Service Workers" section
4. View "Cache Storage" for cached resources
5. Test offline mode with "Offline" checkbox

**Service Worker Logs:**
- Open browser console
- Look for "ServiceWorker registration successful"
- Monitor cache operations

### Manifest Validation

Test manifest at: https://manifest-validator.appspot.com/

Common issues:
- Icon sizes must match declared sizes
- Start URL must be valid
- Theme colors should use hex format

## Files

### Core PWA Files
- `/public/manifest.webmanifest` - Web app manifest
- `/public/sw.js` - Service worker (fallback)
- `/public/icons/icon.svg` - App icon (scalable)
- `/src/registerSW.ts` - Service worker registration

### PWA Components
- `/src/components/PWAInstallPrompt.tsx` - Install prompt UI
- `/src/components/PWAUpdatePrompt.tsx` - Update notification
- `/src/hooks/usePWAInstall.ts` - Install prompt logic
- `/src/hooks/useIsPWA.ts` - Detect PWA mode

### Configuration
- `/vite.config.ts` - Vite PWA plugin configuration
- `/index.html` - PWA meta tags and manifest link

## Best Practices

### For Users
1. **Install the app** for best performance
2. **Allow notifications** to receive update alerts
3. **Keep app updated** by clicking update prompts
4. **Use offline** by loading content before going offline

### For Developers
1. **Test offline mode** before deploying
2. **Version service worker** to ensure updates
3. **Monitor cache size** to avoid storage issues
4. **Test on real devices** for accurate PWA experience
5. **Update manifest** when branding changes

## Browser Support

| Browser | Installation | Service Worker | Offline |
|---------|-------------|----------------|---------|
| Chrome | ✅ | ✅ | ✅ |
| Edge | ✅ | ✅ | ✅ |
| Firefox | ✅ | ✅ | ✅ |
| Safari | ✅ | ✅ | ✅ |
| Samsung Internet | ✅ | ✅ | ✅ |

## Security

### HTTPS Requirement
- PWAs require HTTPS (or localhost for development)
- Service workers only work on secure origins
- Production deployment must use HTTPS

### Content Security Policy
- CSP headers configured in `index.html`
- Allows service worker registration
- Restricts inline scripts for security

### Permissions
- **Storage**: Used for caching assets
- **Install**: Requires user consent
- **No special permissions** required for core functionality

## Troubleshooting

### Install Prompt Not Showing
- Ensure HTTPS is enabled
- Clear browser data and reload
- Check if already installed
- Verify manifest is valid

### Service Worker Not Registering
- Check browser console for errors
- Ensure `/sw.js` is accessible
- Verify Content-Security-Policy allows workers
- Try hard refresh (Ctrl+Shift+R)

### Updates Not Working
- Clear service worker in DevTools
- Unregister and re-register
- Check for console errors
- Verify network connectivity

### Offline Mode Not Working
- Check if resources were cached
- Verify service worker is active
- Test with DevTools offline mode
- Check cache storage in DevTools

## Resources

- [PWA Documentation](https://web.dev/progressive-web-apps/)
- [Service Worker API](https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API)
- [Web App Manifest](https://developer.mozilla.org/en-US/docs/Web/Manifest)
- [Workbox](https://developers.google.com/web/tools/workbox)
