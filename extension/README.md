# Chrome Extension - AWS IaC Generator

This is the Chrome Extension (Manifest V3) component.

## Structure

```
.
├── src/
│   ├── inject.ts       # Injected into page, intercepts API calls
│   ├── content.ts      # Bridge between page and extension
│   ├── background.ts   # Service worker (background script)
│   ├── popup.ts        # Popup UI logic
│   └── popup.html      # Popup UI
├── icons/              # Extension icons (16, 48, 128 px)
├── scripts/
│   ├── pack.js         # Package extension as .zip
│   └── create-icons.js # Generate placeholder icons
├── manifest.json       # Extension manifest (MV3)
└── vite.config.ts      # Build configuration

```

## Build

```bash
# Development (watch mode)
pnpm dev

# Production build
pnpm build

# Package as .zip
pnpm pack-ext
```

## How It Works

### 1. inject.ts (Page Context)

Runs in the actual AWS Console page context with access to `window`:

- Monkey-patches `window.fetch` and `XMLHttpRequest`
- Captures all AWS API calls (request + response)
- Parses service, action, region, params
- Posts messages to content script

### 2. content.ts (Content Script)

Runs in isolated context, bridges page and extension:

- Injects `inject.js` into page using `chrome.runtime.getURL()`
- Listens for `postMessage` events from inject script
- Forwards to background script via `chrome.runtime.sendMessage()`

### 3. background.ts (Service Worker)

Background service worker (MV3):

- Receives captured calls from content script
- Stores recent calls in memory
- Forwards to local server (http://localhost:8787)
- Updates badge with call count
- Provides data to popup

### 4. popup.ts/html (Popup UI)

Extension popup interface:

- Shows connection status
- Lists recent API calls
- Displays stats (call count, service count)
- "Generate IaC Code" button
- "Clear History" button

## Permissions

Declared in `manifest.json`:

- `scripting` - Inject content script
- `activeTab` - Access current tab
- `storage` - Store settings (future use)
- `host_permissions` - Access `https://*.console.aws.amazon.com/*`

## Security

- **CSP Compliant**: Uses `chrome.runtime.getURL()` for script injection
- **No eval()**: All code is statically defined
- **No remote code**: Everything is bundled
- **Pass-through only**: Does NOT modify AWS requests

## Development

### Watch Mode

```bash
pnpm dev
```

Then:
1. Go to `chrome://extensions`
2. Click reload icon on extension
3. Refresh AWS Console page

### Debugging

**Background Script:**
- `chrome://extensions` → Click "service worker"

**Content Script / Inject Script:**
- Open DevTools on AWS Console page
- Check Console for `[AWS IaC Gen]` messages

**Popup:**
- Right-click extension icon → Inspect popup

## Building for Production

```bash
# Build
pnpm build

# Pack into .zip
pnpm pack-ext
```

Upload `aws-iac-generator.zip` to Chrome Web Store.

## Icons

The extension needs PNG icons. Convert SVGs:

```bash
cd icons
convert icon16.svg icon16.png
convert icon48.svg icon48.png
convert icon128.svg icon128.png
```

Or use: https://cloudconvert.com/svg-to-png
