import Anthropic from '@anthropic-ai/sdk';
import { IaCGenerationRequest, IaCGenerationResponse, AWSAPICall } from '@aws-iac/shared-types';

const MODEL = 'claude-3-haiku-20240307'; // Fast and widely available

/**
 * Generate IaC code using Claude AI
 */
export async function generateIaC(request: IaCGenerationRequest): Promise<IaCGenerationResponse> {
  try {
    if (!process.env.ANTHROPIC_API_KEY) {
      throw new Error('ANTHROPIC_API_KEY not set in environment');
    }

    // Create client with API key from environment
    const anthropic = new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY
    });

    const prompt = buildPrompt(request);

    const message = await anthropic.messages.create({
      model: MODEL,
      max_tokens: 4096,
      messages: [
        {
          role: 'user',
          content: prompt
        }
      ]
    });

    const content = message.content[0];
    if (content.type !== 'text') {
      throw new Error('Unexpected response type from AI');
    }

    const responseText = content.text;

    // Parse response
    const parsed = parseAIResponse(responseText);

    return {
      success: true,
      tool: parsed.tool,
      code: parsed.code,
      explanation: parsed.explanation,
      filename: generateFilename(request.apiCalls, parsed.tool)
    };

  } catch (error) {
    console.error('AI generation error:', error);
    return {
      success: false,
      tool: 'unknown',
      code: '',
      filename: '',
      error: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}

/**
 * Build prompt for Claude AI
 */
function buildPrompt(request: IaCGenerationRequest): string {
  const toolPreference = request.preferredTool || 'auto';

  // Count total parameters across all calls
  const totalParams = request.apiCalls.reduce((sum, call) => {
    return sum + (call.params ? Object.keys(call.params).length : 0);
  }, 0);

  let prompt = `You are an expert Infrastructure as Code (IaC) engineer. Your task is to analyze AWS Console form data and generate production-ready IaC code.

## Captured Data

The user filled out an AWS Console form with ${totalParams} parameters. Here is the complete captured data including the URL, page title, and all form fields:

\`\`\`json
${JSON.stringify(request.apiCalls, null, 2)}
\`\`\`

## Your Task

1. **Analyze the captured data** to determine:
   - What AWS resource is being created (look at URL, page title, field names)
   - What service (EC2, S3, Lambda, DynamoDB, RDS, etc.)
   - What action (Create instance, Create bucket, etc.)

2. **Use ALL ${totalParams} parameters** from the captured form data to generate the IaC code

## CRITICAL REQUIREMENTS

**YOU MUST USE ALL ${totalParams} CAPTURED PARAMETERS.** Do not skip or omit any parameters from the captured data.

1. Analyze ALL parameters in the \`params\` field of each API call
2. Map form field names to proper IaC resource attributes
   - Example: "bucket-name" or "BucketName" → bucket = "value"
   - Example: "Enable versioning" checkbox → enable versioning configuration
   - Example: "encryption-type" → server-side encryption settings
3. For each parameter, determine the correct resource block or nested configuration
4. Include ALL configurations the user specified - versioning, encryption, tags, networking, etc.

## Your Task

1. Identify the AWS resource type from service and action
2. Choose the most appropriate IaC tool: ${toolPreference === 'auto' ? 'Terraform, CloudFormation, Pulumi, or CDK (choose the best fit)' : toolPreference}
3. Generate clean, production-ready IaC code that includes EVERY parameter
4. **CRITICAL FOR TERRAFORM**: Use AWS Provider v4+ syntax with separate resource blocks
5. Include explanatory comments in the code
6. Use best practices (proper resource naming, dependencies, etc.)

## Terraform AWS Provider v4+ Requirements (MANDATORY)

If generating Terraform, you MUST use separate resource blocks for S3 configurations:

**WRONG (deprecated v3 syntax):**
\`\`\`hcl
resource "aws_s3_bucket" "example" {
  bucket = "my-bucket"
  acl    = "private"  # ❌ DEPRECATED

  versioning {        # ❌ DEPRECATED nested block
    enabled = true
  }
}
\`\`\`

**CORRECT (v4+ syntax):**
\`\`\`hcl
resource "aws_s3_bucket" "example" {
  bucket = "my-bucket"
}

resource "aws_s3_bucket_versioning" "example" {
  bucket = aws_s3_bucket.example.id

  versioning_configuration {
    status = "Enabled"
  }
}

resource "aws_s3_bucket_server_side_encryption_configuration" "example" {
  bucket = aws_s3_bucket.example.id

  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm = "AES256"
    }
  }
}

resource "aws_s3_bucket_public_access_block" "example" {
  bucket = aws_s3_bucket.example.id

  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}
\`\`\`

**Key v4+ S3 Resource Types:**
- \`aws_s3_bucket\` - base bucket (bucket name only)
- \`aws_s3_bucket_versioning\` - for versioning
- \`aws_s3_bucket_server_side_encryption_configuration\` - for encryption
- \`aws_s3_bucket_acl\` - for ACL (instead of acl argument)
- \`aws_s3_bucket_public_access_block\` - for public access settings
- \`aws_s3_bucket_ownership_controls\` - for ownership
- \`aws_s3_bucket_lifecycle_configuration\` - for lifecycle rules
- \`aws_s3_bucket_cors_configuration\` - for CORS
- \`aws_s3_bucket_website_configuration\` - for static website
- \`aws_s3_bucket_logging\` - for access logging

**Other AWS Resources Best Practices:**
- **EC2**: Use \`aws_instance\`, include vpc_security_group_ids, subnet_id, proper ami
- **Lambda**: Use \`aws_lambda_function\`, separate \`aws_lambda_permission\` for triggers
- **DynamoDB**: Use \`aws_dynamodb_table\`, define all attributes and keys properly
- **IAM**: Separate roles, policies, and attachments into distinct resources
- **VPC**: Use dedicated resources for subnets, route tables, internet gateways

## Parameter Mapping Guidelines

- Text inputs → resource attributes
- Checkboxes (true) → enable features or nested blocks
- Dropdowns → enum values or configuration choices
- Numbers → integer/float attributes
- Treat form field IDs/names as hints for the actual resource attribute names

## Response Format

Respond with the following structure:

**Tool:** [Name of IaC tool you chose: terraform/cloudformation/pulumi/cdk]

**Code:**
\`\`\`[language]
[Your IaC code here with ALL ${totalParams} parameters - use modern syntax!]
\`\`\`

**Explanation:**
This code creates [resource type] with the following ${totalParams} configurations:
1. [parameter 1 name]: [what it does]
2. [parameter 2 name]: [what it does]
... [list ALL ${totalParams} parameters]

[Any additional notes about syntax version, dependencies, or usage]

**Validation Checklist:**
- ✓ Used modern Terraform v4+ syntax (separate resources)
- ✓ Included all ${totalParams} captured parameters
- ✓ No deprecated arguments or nested blocks
- ✓ Proper resource naming and dependencies

${request.context ? `\n## Additional Context\n${request.context}\n` : ''}

Now generate the complete IaC code using ALL captured parameters:`;

  return prompt;
}

/**
 * Parse AI response to extract tool, code, and explanation
 */
function parseAIResponse(response: string): { tool: string; code: string; explanation: string } {
  const result = {
    tool: 'terraform',
    code: '',
    explanation: ''
  };

  // Extract tool
  const toolMatch = response.match(/\*\*Tool:\*\*\s*([^\n]+)/i);
  if (toolMatch) {
    result.tool = toolMatch[1].trim().toLowerCase();
  }

  // Extract code block
  const codeMatch = response.match(/```(?:\w+)?\n([\s\S]+?)```/);
  if (codeMatch) {
    result.code = codeMatch[1].trim();
  }

  // Extract explanation
  const explanationMatch = response.match(/\*\*Explanation:\*\*\s*([\s\S]+?)(?:\n\n|$)/i);
  if (explanationMatch) {
    result.explanation = explanationMatch[1].trim();
  } else {
    // Fallback: use everything after the code block
    const afterCode = response.split('```').pop();
    if (afterCode) {
      result.explanation = afterCode.trim();
    }
  }

  return result;
}

/**
 * Generate filename based on API calls and tool
 */
function generateFilename(calls: AWSAPICall[], tool: string): string {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').split('T')[0];

  // Try to extract a meaningful name from URL or params
  const firstCall = calls[0];
  let resourceName = 'aws-resource';

  // Try to detect from URL
  if (firstCall.metadata?.url) {
    const url = firstCall.metadata.url;
    if (url.includes('ec2')) resourceName = 'ec2';
    else if (url.includes('s3')) resourceName = 's3';
    else if (url.includes('lambda')) resourceName = 'lambda';
    else if (url.includes('dynamodb')) resourceName = 'dynamodb';
    else if (url.includes('rds')) resourceName = 'rds';
    else if (url.includes('vpc')) resourceName = 'vpc';
  }

  // Try to extract resource identifier from params
  if (firstCall.params) {
    const identifiers = [
      firstCall.params.BucketName,
      firstCall.params.bucket,
      firstCall.params.FunctionName,
      firstCall.params.functionName,
      firstCall.params.TableName,
      firstCall.params.tableName,
      firstCall.params.InstanceName,
      firstCall.params.Name,
      firstCall.params.name
    ].filter(Boolean);

    if (identifiers.length > 0) {
      resourceName = `${resourceName}-${identifiers[0]}`;
    }
  }

  // Sanitize filename
  resourceName = resourceName
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '-')
    .replace(/-+/g, '-')
    .substring(0, 50);

  const extension = getFileExtension(tool);

  return `${timestamp}-${resourceName}${extension}`;
}

/**
 * Get file extension for IaC tool
 */
function getFileExtension(tool: string): string {
  const extensions: Record<string, string> = {
    terraform: '.tf',
    cloudformation: '.yaml',
    pulumi: '.ts',
    cdk: '.ts',
    hcl: '.tf'
  };

  return extensions[tool.toLowerCase()] || '.txt';
}
