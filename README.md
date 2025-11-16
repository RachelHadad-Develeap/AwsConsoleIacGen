# AWS Console → IaC Generator

An intelligent Chrome extension that captures AWS Console actions and automatically generates Infrastructure as Code using AI.

## Overview

This project helps you:
- **Capture** all AWS Console API calls in real-time
- **Analyze** them using Claude AI
- **Generate** production-ready IaC code (Terraform, CloudFormation, Pulumi, or CDK)
- **Learn** from AI-generated explanations

### Architecture

```
AWS Console → Chrome Extension → Local Server → Claude AI → IaC Code
     ↓              ↓                  ↓             ↓          ↓
  API Calls    Interceptor         Express       Prompts    .tf/.yaml
```

## Features

- **Universal Capture**: Intercepts ALL AWS API calls using fetch/XHR monkey-patching
- **AI-Powered**: Uses Claude 3.5 Sonnet to generate intelligent IaC code
- **Multi-Tool Support**: Automatically chooses or uses your preferred IaC tool:
  - Terraform (HCL)
  - AWS CloudFormation (YAML/JSON)
  - Pulumi (TypeScript)
  - AWS CDK (TypeScript)
- **Smart Parsing**: Handles parameter variations (camelCase, snake_case, PascalCase)
- **Auto-Generation**: Automatically generates code for important "Create" actions
- **No Hardcoded Templates**: Everything is AI-generated based on actual API calls

## Prerequisites

- **Node.js** 18+ and pnpm 8+
- **Anthropic API Key** (get from [console.anthropic.com](https://console.anthropic.com))
- **Chrome Browser** (or Chromium-based)

## Quick Start

### 1. Install Dependencies

```bash
pnpm install
```

### 2. Configure Environment

Create `.env` file in the `server/` directory:

```bash
cp server/.env.example server/.env
```

Edit `server/.env` and add your Anthropic API key:

```env
ANTHROPIC_API_KEY=sk-ant-xxxxxxxxxxxxx
DEFAULT_IAC_TOOL=auto
PORT=8787
```

### 3. Build Extension

```bash
# Build the extension
pnpm build

# Or for development with watch mode
pnpm dev:ext
```

### 4. Load Extension in Chrome

1. Open Chrome and navigate to `chrome://extensions`
2. Enable **Developer mode** (toggle in top-right)
3. Click **Load unpacked**
4. Select the `extension/dist/` directory

**Note**: Icon files need to be PNG format. Convert the SVG placeholders:
```bash
cd extension/icons
# Use ImageMagick or online tool to convert .svg to .png
convert icon16.svg icon16.png
convert icon48.svg icon48.png
convert icon128.svg icon128.png
```

Or use an online tool: https://cloudconvert.com/svg-to-png

### 5. Start the Server

```bash
pnpm dev
```

You should see:

```
╔════════════════════════════════════════════╗
║  AWS Console IaC Generator Server          ║
║  Running on http://localhost:8787          ║
╚════════════════════════════════════════════╝
```

### 6. Use It!

1. Navigate to **AWS Console** (https://console.aws.amazon.com)
2. Perform actions (e.g., create an S3 bucket, launch EC2 instance)
3. Watch the extension icon badge update with captured calls
4. Click the extension icon to see captured calls
5. Click **"Generate IaC Code"** to generate code
6. Check the `artifacts/` folder for generated files

## Development Workflow

### Scripts

| Command | Description |
|---------|-------------|
| `pnpm dev` | Start server in watch mode |
| `pnpm dev:ext` | Build extension in watch mode |
| `pnpm build` | Build everything |
| `pnpm lint` | Run ESLint |
| `pnpm format` | Format code with Prettier |
| `pnpm pack-ext` | Package extension as .zip |

### Project Structure

```
.
├── extension/              # Chrome Extension (MV3)
│   ├── src/
│   │   ├── inject.ts      # Page-level API interceptor
│   │   ├── content.ts     # Bridge script
│   │   ├── background.ts  # Service worker
│   │   ├── popup.ts       # Popup UI logic
│   │   └── popup.html     # Popup UI
│   ├── manifest.json      # Extension manifest
│   └── vite.config.ts     # Vite build config
│
├── server/                 # Node.js Server
│   ├── src/
│   │   ├── index.ts       # Express server
│   │   ├── iac-generator.ts # AI integration
│   │   └── storage.ts     # File storage
│   └── .env              # Configuration
│
├── packages/
│   └── shared-types/      # Shared TypeScript types
│
└── artifacts/             # Generated IaC files (created automatically)
```

## How It Works

### 1. API Call Capture

The extension injects a script into AWS Console pages that monkey-patches:

- `window.fetch` - Intercepts modern fetch API calls
- `XMLHttpRequest` - Intercepts legacy AJAX calls

For each request, it captures:
- URL, method, headers, body
- Response status and body
- Parsed AWS service, action, region, parameters

### 2. Data Flow

```
AWS Console → inject.js → content.js → background.js → Server → Claude AI
```

1. **inject.js**: Runs in page context, intercepts API calls
2. **content.js**: Bridges page and extension
3. **background.js**: Service worker, forwards to server
4. **Server**: Receives calls, sends to Claude AI
5. **Claude AI**: Analyzes and generates IaC code

### 3. AI Generation

The server sends captured API calls to Claude with a detailed prompt that includes:

- The raw API call data (URL, params, etc.)
- Instructions to choose appropriate IaC tool
- Requirements for production-ready code
- Best practices (variables, outputs, comments)

Claude responds with:
- Chosen IaC tool
- Generated code
- Explanation

### 4. Auto-Generation

For important "Create" actions, code is auto-generated immediately:
- CreateBucket (S3)
- RunInstances (EC2)
- CreateFunction (Lambda)
- CreateTable (DynamoDB)
- CreateRole (IAM)
- And more...

## Configuration

### Server (.env)

```env
# Required: Your Anthropic API key
ANTHROPIC_API_KEY=sk-ant-xxxxx

# Optional: Server port (default: 8787)
PORT=8787

# Optional: Preferred IaC tool (default: auto)
# Options: auto, terraform, cloudformation, pulumi, cdk
DEFAULT_IAC_TOOL=auto
```

### Extension

Manifest V3 compliant:
- **Permissions**: `scripting`, `activeTab`, `storage`
- **Host Permissions**: `https://*.console.aws.amazon.com/*`
- **CSP Compliant**: Uses runtime.getURL for injection

## Packaging for Distribution

### Create .zip for Chrome Web Store

```bash
pnpm pack-ext
```

This creates `extension/aws-iac-generator.zip` ready for upload.

### Load Unpacked (Development)

1. `pnpm build` (or `pnpm dev:ext` for watch mode)
2. Chrome → `chrome://extensions`
3. Enable Developer Mode
4. Load unpacked → select `extension/dist/`

## Security Considerations

### What This Extension Does

- **Passively monitors** AWS Console API calls
- **Does NOT block or modify** any requests
- **Does NOT** store AWS credentials
- **Only sends** API metadata to your local server
- **Complies** with Chrome MV3 security requirements

### What You Should Know

- API calls contain resource parameters (bucket names, instance IDs, etc.)
- Response bodies may contain AWS resource data
- All data stays local (extension → your local server → Claude API)
- Use secure API keys and keep `.env` file private

### Best Practices

- Only use on trusted networks
- Keep your Anthropic API key secure
- Review generated IaC code before applying
- Don't commit `.env` or `artifacts/` to version control

## Troubleshooting

### Extension Not Capturing Calls

1. Check extension is loaded: `chrome://extensions`
2. Refresh AWS Console page
3. Open DevTools Console and look for:
   ```
   [AWS IaC Gen] Inject script loaded
   [AWS IaC Gen] API interceptors installed
   ```

### Server Connection Error

1. Verify server is running: http://localhost:8787/health
2. Check CORS is enabled (should be by default)
3. Extension popup shows connection status

### No Code Generated

1. Check server logs for errors
2. Verify `ANTHROPIC_API_KEY` is set correctly in `.env`
3. Ensure API key has remaining credits

### Icons Not Showing

Convert SVG icons to PNG:
```bash
cd extension/icons
# Use ImageMagick
for size in 16 48 128; do
  convert icon${size}.svg icon${size}.png
done
```

## Future Enhancements (TODO)

Prioritized roadmap for future development:

### High Priority
1. **Terraformer Integration**: Use Terraformer or AWS Cloud Control API for more accurate resource generation
2. **Multi-Resource Operations**: Handle batch operations (e.g., creating multiple instances)
3. **Resource Relationships**: Detect and model dependencies between resources
4. **Popup Download UI**: Add button to download latest .tf file directly from popup

### Medium Priority
5. **State Management**: Track resource IDs and generate terraform import commands
6. **Diff View**: Show what changed between captures
7. **Cost Estimation**: Integrate with Infracost or similar
8. **Template Library**: Save and reuse common patterns

### Low Priority
9. **Local Telemetry**: Track usage stats (strictly local only, no external calls)
10. **Multi-Region Support**: Better handling of cross-region resources
11. **Workspace Support**: Organize captures by AWS account/project
12. **Export Formats**: JSON, CSV export of captured calls

## Contributing

This project uses:
- **TypeScript** for type safety
- **pnpm** for fast, efficient package management
- **Vite** for fast extension builds
- **ESLint + Prettier** for code quality
- **Vitest** for testing (setup ready in shared-types)

To contribute:
1. Fork the repository
2. Create a feature branch
3. Make changes with tests
4. Run `pnpm lint` and `pnpm format`
5. Submit a pull request

## License

MIT License - see LICENSE file for details

## Credits

Built with:
- [Anthropic Claude](https://anthropic.com) - AI generation
- [Vite](https://vitejs.dev) - Build tool
- [Express](https://expressjs.com) - Server framework

---

**Happy IaC Generating!**

For issues or questions, please open an issue on GitHub.
