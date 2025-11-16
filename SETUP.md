# Setup Guide

This guide will walk you through setting up the AWS Console IaC Generator from scratch.

## Step-by-Step Setup

### 1. Prerequisites Check

Ensure you have:

- [ ] **Node.js** 18 or higher
  ```bash
  node --version  # Should be v18.x.x or higher
  ```

- [ ] **pnpm** 8 or higher
  ```bash
  pnpm --version  # Should be 8.x.x or higher
  ```

  If you don't have pnpm:
  ```bash
  npm install -g pnpm
  ```

- [ ] **Anthropic API Key**
  - Go to https://console.anthropic.com
  - Sign up or log in
  - Navigate to API Keys
  - Create a new key
  - Copy it (starts with `sk-ant-`)

- [ ] **Chrome Browser** (or Edge, Brave, etc.)

### 2. Install Dependencies

```bash
# From the project root
pnpm install
```

This will install dependencies for all workspaces:
- Root workspace
- Extension
- Server
- Shared types package

### 3. Configure Server

```bash
# Create .env file from template
cp server/.env.example server/.env

# Edit the file
nano server/.env  # or vim, code, etc.
```

Add your API key:
```env
ANTHROPIC_API_KEY=sk-ant-your-actual-key-here
DEFAULT_IAC_TOOL=auto
PORT=8787
```

### 4. Build the Extension

```bash
# One-time build
pnpm build

# Or, for development (auto-rebuild on changes)
pnpm dev:ext
```

This creates the `extension/dist/` directory with the built extension.

### 5. Fix Icons (Required)

Chrome extensions need PNG icons. Convert the SVG placeholders:

**Option A: Use ImageMagick (if installed)**
```bash
cd extension/icons
convert icon16.svg icon16.png
convert icon48.svg icon48.png
convert icon128.svg icon128.png
cd ../..
```

**Option B: Use online converter**
1. Go to https://cloudconvert.com/svg-to-png
2. Upload each icon .svg file
3. Download as .png
4. Place in `extension/icons/` with same names

**Option C: Use any image editor**
- Open each .svg in GIMP, Photoshop, Preview, etc.
- Export as PNG
- Keep the same dimensions (16x16, 48x48, 128x128)

**Verify icons exist:**
```bash
ls extension/icons/*.png
# Should show: icon16.png icon48.png icon128.png
```

### 6. Load Extension in Chrome

1. Open Chrome
2. Navigate to: `chrome://extensions`
3. Enable **Developer mode** (toggle in top-right corner)
4. Click **Load unpacked**
5. Browse to and select: `[YOUR_PROJECT]/extension/dist/`
6. Extension should appear in the list

**Verify:**
- You should see "AWS Console IaC Generator" in the list
- Icon should appear in Chrome toolbar (or in extensions menu)

### 7. Start the Server

```bash
# From project root
pnpm dev
```

You should see:
```
╔════════════════════════════════════════════╗
║  AWS Console IaC Generator Server          ║
║  Running on http://localhost:8787          ║
╚════════════════════════════════════════════╝
```

**Verify server is running:**
```bash
curl http://localhost:8787/health
```

Should return:
```json
{"status":"ok","timestamp":"...","capturedCalls":0}
```

### 8. Test the Extension

1. Navigate to **AWS Console**: https://console.aws.amazon.com
2. Click the extension icon in Chrome toolbar
3. Popup should show:
   - ✓ Connected to server (green status)
   - "No API calls captured yet"

4. Perform an AWS action (e.g., create an S3 bucket)
5. Extension popup should update with captured call
6. Check server logs for:
   ```
   [Captured] s3:CreateBucket
   [Auto-generating] IaC code for this action...
   [Generated] terraform code saved to ...
   ```

7. Check `artifacts/` folder:
   ```bash
   ls artifacts/
   ```
   You should see generated .tf files!

### 9. Generate IaC On-Demand

1. Perform several AWS actions
2. Click extension icon
3. Click **"Generate IaC Code"** button
4. Wait for generation (usually 3-10 seconds)
5. Check artifacts folder for new file

## Troubleshooting

### "pnpm: command not found"

Install pnpm:
```bash
npm install -g pnpm
```

### "ANTHROPIC_API_KEY not set"

1. Make sure `.env` file exists in `server/` directory
2. Make sure API key is correct (starts with `sk-ant-`)
3. No quotes needed around the key
4. Restart the server after changing `.env`

### Extension not capturing calls

1. Refresh the AWS Console page
2. Open DevTools (F12) and check Console for errors
3. Look for: `[AWS IaC Gen] API interceptors installed`
4. Make sure extension is enabled in `chrome://extensions`

### Server connection failed

1. Make sure server is running (`pnpm dev`)
2. Check firewall isn't blocking localhost:8787
3. Try accessing http://localhost:8787/health in browser

### Icons not showing / Extension won't load

1. Make sure PNG icons exist (not just SVG)
2. Check `extension/dist/icons/` has .png files
3. Rebuild extension: `pnpm build`
4. Reload extension in `chrome://extensions`

## Next Steps

Once everything is working:

- Read [README.md](./README.md) for detailed documentation
- Check [TODO section](./README.md#future-enhancements-todo) for planned features
- Customize AI prompts in `server/src/iac-generator.ts`
- Adjust which actions trigger auto-generation in `server/src/index.ts`

## Development Workflow

### Making Changes to Extension

1. Edit files in `extension/src/`
2. Rebuild: `pnpm dev:ext` (watch mode) or `pnpm build`
3. Go to `chrome://extensions`
4. Click reload icon on the extension card
5. Refresh AWS Console page

### Making Changes to Server

1. Edit files in `server/src/`
2. Server auto-reloads (if using `pnpm dev`)
3. Check logs for errors

### Running Linter

```bash
pnpm lint
```

### Formatting Code

```bash
pnpm format
```

## Getting Help

- Check [README.md](./README.md) for detailed info
- Check server logs for errors
- Check browser DevTools console
- Open an issue on GitHub

---

Happy generating!
