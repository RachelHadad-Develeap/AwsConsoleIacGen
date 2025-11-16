# Server - AWS IaC Generator

Node.js/Express server that receives captured AWS API calls and generates IaC code using Claude AI.

## Structure

```
.
├── src/
│   ├── index.ts           # Express server & routes
│   ├── iac-generator.ts   # Claude AI integration
│   └── storage.ts         # File storage helpers
├── .env.example           # Environment template
└── .env                   # Your configuration (create this)
```

## Configuration

Create `.env` file:

```env
ANTHROPIC_API_KEY=sk-ant-your-key-here
PORT=8787
DEFAULT_IAC_TOOL=auto
```

## API Endpoints

### GET /health

Health check endpoint.

**Response:**
```json
{
  "status": "ok",
  "timestamp": "2024-01-15T10:30:00.000Z",
  "capturedCalls": 5
}
```

### POST /capture

Receives captured API call from extension.

**Request:**
```json
{
  "type": "aws-api-call",
  "data": {
    "url": "https://s3.amazonaws.com/...",
    "method": "POST",
    "headers": {...},
    "body": "...",
    "service": "s3",
    "action": "CreateBucket",
    "params": {...}
  }
}
```

**Response:**
```json
{
  "success": true,
  "stored": 1
}
```

### POST /generate

Generate IaC code from captured calls.

**Request:**
```json
{
  "apiCalls": [...],
  "preferredTool": "terraform",
  "context": "Optional context"
}
```

**Response:**
```json
{
  "success": true,
  "tool": "terraform",
  "code": "resource \"aws_s3_bucket\" ...",
  "explanation": "Creates an S3 bucket...",
  "filename": "2024-01-15-s3-my-bucket.tf"
}
```

### GET /calls

Get all recent captured calls.

**Response:**
```json
{
  "calls": [...]
}
```

### DELETE /calls

Clear all captured calls.

## AI Integration

Uses **Anthropic Claude 3.5 Sonnet** via the official SDK.

### Prompt Engineering

The prompt in `iac-generator.ts` instructs Claude to:

1. Analyze AWS API calls
2. Choose appropriate IaC tool
3. Generate production-ready code
4. Add helpful comments
5. Use best practices

### Customization

Edit `buildPrompt()` in `iac-generator.ts` to:

- Change default IaC tool
- Add custom requirements
- Modify output format
- Add examples

Example:
```typescript
let prompt = `You are an expert...

IMPORTANT: Always use Terraform with remote state.
Always include provider configuration.
Use data sources for existing resources.

${yourCustomInstructions}
`;
```

## Auto-Generation

Certain AWS actions trigger automatic IaC generation:

- CreateBucket (S3)
- RunInstances (EC2)
- CreateFunction (Lambda)
- CreateRole (IAM)
- CreateTable (DynamoDB)
- CreateDBInstance (RDS)
- CreateRepository (ECR)
- CreateTopic (SNS)
- CreateQueue (SQS)
- CreateStack (CloudFormation)

Customize in `shouldAutoGenerate()` function.

## Storage

Generated IaC files are saved to `../artifacts/` directory.

Filename format:
```
YYYY-MM-DD-{service}-{resource}.{ext}
```

Example:
```
2024-01-15-s3-my-bucket.tf
2024-01-15-lambda-my-function.ts
```

## Development

```bash
# Watch mode (auto-reload)
pnpm dev

# Build
pnpm build

# Run production build
pnpm start
```

## Error Handling

The server handles:

- Missing API key
- Claude API errors
- Invalid requests
- CORS issues
- Parse errors

All errors are logged to console and returned as JSON.

## Rate Limiting

No rate limiting is implemented. Consider adding:

```typescript
import rateLimit from 'express-rate-limit';

const limiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 10 // 10 requests per minute
});

app.use('/generate', limiter);
```

## Future Improvements

- Add caching (avoid regenerating same calls)
- Support batch generation
- Add websocket for real-time updates
- Integrate with Terraform/CloudFormation APIs
- Add cost estimation
- Multi-user support with auth
