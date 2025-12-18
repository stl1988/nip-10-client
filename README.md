# NIP-10 Client

A comprehensive Nostr client implementing multiple NIPs for a rich social media experience with text notes, threads, reactions, and collaborative editing. **Now available as a Progressive Web App (PWA)** - install it on your device for offline access and a native app experience!

## Features

### Core NIPs Implemented

#### NIP-10: Text Notes and Threads
- Full thread support with root/reply markers
- Proper NIP-10 compliant `e` tag structure
- Thread context and navigation
- Reply functionality with proper parent references
- Parent post preview shown on replies
- Click parent preview to view full thread

#### NIP-25: Reactions
- Like (+) and dislike (-) reactions (kind 7)
- Custom emoji reactions
- Remove reactions (delete kind 7 events)
- Real-time reaction counts
- **Requires login** to create or remove reactions

#### NIP-36: Sensitive Content / Content Warning
- Content warning tags for sensitive posts
- Blur sensitive content by default
- Optional reason for content warning
- Click to reveal sensitive content

#### NIP-41: Editable Short Notes
- Edit your own posts (kind 1010)
- Edit history tracking
- View all previous versions
- **Edit proposals** from other users
- Accept edit proposals as the author
- Message to author when proposing edits
- **Requires login** for all edit operations

#### NIP-09: Event Deletion
- Delete your own posts
- Broadcasts deletion request to all relays
- Confirmation dialog before deletion
- **Requires login** and author ownership
- Note: Deletion not guaranteed across all relays

#### NIP-18: Reposts
- Repost text notes to your followers (kind 6)
- Generic reposts for other event types (kind 16)
- Quote posts with your own commentary (kind 1 with q tags)
- Repost counter showing total reposts
- Quote counter showing total quotes
- Visual indicator when you've reposted
- Toggle repost on/off (unrepost)
- Delete quote posts
- **Requires login** to repost or quote

### Additional Features

#### Anonymous Posting
- Post without logging in
- Each anonymous post uses a new keypair
- Keypair displayed after posting (nsec/npub)
- Save keys to manage anonymous posts later
- Perfect for privacy-focused users
- Replying anonymously is supported

#### File Uploads
- Upload images, videos, and audio files
- Blossom (NIP-B7) integration
- NIP-92 imeta tags for file metadata
- Progress tracking for uploads
- **Requires login** for file uploads

#### Relay Publishing Progress
- Real-time relay response tracking
- See which relays accepted your post
- Upload server response monitoring
- Detailed error messages
- Progress dialog with status indicators

#### User Interface
- Modern, beautiful gradient design
- Responsive layout for all devices
- Dark mode support
- Smooth animations and transitions
- Skeleton loading states
- Empty state handling

#### Progressive Web App (PWA)
- **Install as native app** on mobile and desktop
- **Offline support** with service worker caching
- **Fast loading** with cached assets
- **Auto-updates** with update notifications
- **App-like experience** when installed
- Cached images and media for faster browsing
- Works offline for previously viewed content

#### Navigation & Feeds
- **Profile Pages**: Click on avatars/names to view user profiles
- **Thread View**: Click on timestamps to view full conversation threads
- **Global Feed**: See all posts from the network
- **Following Feed**: See posts from users you follow (requires login and follows)
- Feed switching between global and following views

## Usage

### Creating Posts

1. **Logged In**: Full features including file uploads and edit capabilities
2. **Anonymous**: Post and reply without an account (new keypair per post)

### Reactions

Three types of reactions are available (login required):

- **Like (+)**: Thumbs up button
- **Dislike (-)**: Thumbs down button
- **Custom**: Enter any emoji or text as a reaction

Click the same reaction again to remove it.

### Editing Posts

**As the Author** (login required):
1. Click "Edit" button on your post
2. Modify the content
3. Click "Publish Edit"
4. View edit history with the "History" button

**As Another User** (login required):
1. Click "Propose Edit" button on someone else's post
2. Modify the content
3. Add an optional message to the author
4. Click "Submit Proposal"

**Accepting Proposals** (login required, author only):
1. Click "Proposals" button on your post
2. Review suggested changes
3. Click "Accept Proposal" to apply changes

### Deleting Posts

**Author Only** (login required):
1. Click "Delete" button on your post
2. Confirm deletion in the dialog
3. A kind 5 deletion request is broadcast to all relays
4. Post may take time to disappear from all relays

**Important**: Deletion is not guaranteed. Some relays or clients may choose to ignore deletion requests.

### Reposts and Quotes

**Reposting** (login required):
1. Click "Repost" button to share to your followers
2. Button changes to "Unrepost" - click again to remove
3. Repost count shows total reposts
4. Uses kind 6 for text notes, kind 16 for other kinds

**Quote Posts** (login required):
1. Click "Quote" button
2. Add your own commentary
3. See a preview of the original post
4. Click "Post Quote" to publish
5. Your quote is a new kind 1 post with q tags

**Delete Quote** (login required):
1. If you've quoted a post, "Delete Quote" button appears
2. Click to remove your quote post
3. Confirmation dialog before deletion

### Content Warnings

When creating a post:
1. Toggle "Content Warning" switch
2. Optionally add a reason
3. Content will be blurred until clicked

### File Uploads

**Login Required**

1. Click "Add Files" button
2. Select images, videos, or audio
3. Files appear as attachments
4. Monitor upload progress in the dialog
5. Files are embedded in your post

**Recommended Blossom Servers**:
- `blossom.primal.net` (default, tested and working)
- `nostr.download` (alternative option)

### Installing as a Progressive Web App

**Mobile (iOS)**:
1. Open app in Safari
2. Tap Share button → "Add to Home Screen"
3. App opens in standalone mode

**Mobile (Android)**:
1. Open app in Chrome/Firefox
2. Tap "Install app" in menu or use the install prompt
3. App appears on home screen

**Desktop**:
1. Look for install icon (⊕) in address bar
2. Or click "Install" in the app prompt
3. App opens in its own window

**Benefits**:
- Works offline with cached content
- Faster loading with cached assets
- App-like experience without browser UI
- Automatic updates in the background

For detailed PWA documentation, see [`docs/PWA.md`](docs/PWA.md)

## NIP-10 Thread Structure

This client properly implements NIP-10 marked tags:

```json
{
  "kind": 1,
  "tags": [
    ["e", "<root-id>", "<relay>", "root"],
    ["e", "<reply-id>", "<relay>", "reply", "<author-pubkey>"],
    ["p", "<author-pubkey>", "<relay>"]
  ]
}
```

- **Root marker**: References the thread root
- **Reply marker**: References the direct parent
- **P tags**: Notify mentioned users

## Technical Stack

- React 18 with TypeScript
- TailwindCSS for styling
- Nostrify for Nostr protocol
- TanStack Query for data management
- shadcn/ui components
- Blossom for file storage
- nostr-tools for keypair generation

## NIP-41 Specification

This client implements NIP-41 for collaborative editing:

- **kind:1010**: Edit events reference original kind:1
- **Edit history**: All edits are preserved
- **Author edits**: Same pubkey as original
- **Edit proposals**: Different pubkey with `p` and `summary` tags
- **Acceptance**: Author signs new kind:1010 with proposal content

See `NIP.md` for the complete specification.

## Development

```bash
# Install dependencies
npm install

# Start dev server
npm run dev

# Build for production
npm run build

# Run tests
npm test
```

## License

Public domain (CC0)

## Credits

Vibed with [Shakespeare](https://shakespeare.diy)
