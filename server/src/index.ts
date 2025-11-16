import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { CaptureEvent, IaCGenerationRequest, AWSAPICall } from '@aws-iac/shared-types';
import { generateIaC } from './iac-generator.js';
import { saveArtifact } from './storage.js';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Load .env from server directory
dotenv.config({ path: path.join(__dirname, '../.env') });

const app = express();
const PORT = process.env.PORT || 8787;

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// In-memory storage for recent API calls
const recentCalls: AWSAPICall[] = [];
const MAX_CALLS = 100;

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    capturedCalls: recentCalls.length
  });
});

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    name: 'AWS Console IaC Generator Server',
    version: '1.0.0',
    endpoints: {
      health: 'GET /health',
      capture: 'POST /capture',
      generate: 'POST /generate',
      calls: 'GET /calls'
    }
  });
});

// Capture API call from extension
app.post('/capture', async (req, res) => {
  try {
    const event: CaptureEvent = req.body;

    if (event.type !== 'aws-api-call') {
      return res.status(400).json({ error: 'Invalid event type' });
    }

    const apiCall = event.data;

    const paramCount = apiCall.params ? Object.keys(apiCall.params).length : 0;
    console.log(`[Captured] ${apiCall.service || 'unknown'}:${apiCall.action || 'unknown'} (${paramCount} params)`);

    if (paramCount > 0) {
      console.log(`[Parameters]`, JSON.stringify(apiCall.params, null, 2));
    }

    // Store in memory
    recentCalls.unshift(apiCall);
    if (recentCalls.length > MAX_CALLS) {
      recentCalls.pop();
    }

    // Optional: Auto-generate for important actions
    // Disabled - user will generate manually via extension UI
    const AUTO_GENERATE = process.env.AUTO_GENERATE === 'true';

    if (AUTO_GENERATE && shouldAutoGenerate(apiCall)) {
      console.log('[Auto-generating] IaC code for this action...');

      try {
        const result = await generateIaC({
          apiCalls: [apiCall],
          preferredTool: (process.env.DEFAULT_IAC_TOOL as any) || 'auto'
        });

        if (result.success) {
          await saveArtifact(result.filename, result.code);
          console.log(`[Saved] ${result.filename}`);
        }
      } catch (error) {
        console.error('[Auto-generate error]', error);
      }
    }

    res.json({ success: true, stored: recentCalls.length });
  } catch (error) {
    console.error('[Capture error]', error);
    res.status(500).json({ error: 'Failed to capture API call' });
  }
});

// Generate IaC from captured calls
app.post('/generate', async (req, res) => {
  try {
    const request: IaCGenerationRequest = req.body;

    if (!request.apiCalls || request.apiCalls.length === 0) {
      return res.status(400).json({ error: 'No API calls provided' });
    }

    console.log(`[Generating] IaC for ${request.apiCalls.length} API call(s)...`);

    // Log captured parameters for debugging
    request.apiCalls.forEach((call, idx) => {
      const paramCount = call.params ? Object.keys(call.params).length : 0;
      console.log(`[API Call ${idx + 1}] URL: ${call.metadata?.url || call.pageUrl}`);
      console.log(`[API Call ${idx + 1}] Page Title: ${call.pageTitle || 'N/A'}`);
      console.log(`[API Call ${idx + 1}] Parameters (${paramCount}):`, JSON.stringify(call.params, null, 2));
    });

    const result = await generateIaC(request);

    if (result.success) {
      // Save to file
      await saveArtifact(result.filename, result.code);
      console.log(`[Generated] ${result.tool} code saved to ${result.filename}`);
    }

    res.json(result);
  } catch (error) {
    console.error('[Generate error]', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Get recent calls
app.get('/calls', (req, res) => {
  res.json({ calls: recentCalls });
});

// Clear calls
app.delete('/calls', (req, res) => {
  const count = recentCalls.length;
  recentCalls.length = 0;
  res.json({ cleared: count });
});

// Helper: Determine if we should auto-generate for this call
function shouldAutoGenerate(call: AWSAPICall): boolean {
  const createActions = [
    'CreateBucket',
    'RunInstances',
    'CreateRole',
    'CreateFunction',
    'CreateTable',
    'CreateDBInstance',
    'CreateRepository',
    'CreateTopic',
    'CreateQueue',
    'CreateStack'
  ];

  return createActions.includes(call.action || '');
}

// Start server
app.listen(PORT, () => {
  console.log(`
╔════════════════════════════════════════════╗
║  AWS Console IaC Generator Server          ║
║  Running on http://localhost:${PORT}       ║
╚════════════════════════════════════════════╝

Endpoints:
  GET  /health   - Health check
  POST /capture  - Capture API call from extension
  POST /generate - Generate IaC code
  GET  /calls    - Get recent API calls

Make sure:
  ✓ ANTHROPIC_API_KEY is set in .env
  ✓ Chrome extension is installed and enabled
  ✓ Navigate to AWS Console to start capturing

Artifacts will be saved to: ${path.join(__dirname, '../artifacts')}
`);
});
