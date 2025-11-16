/**
 * Captured AWS API call from the console
 */
export interface AWSAPICall {
  // Request details
  url: string;
  method: string;
  headers: Record<string, string>;
  body?: string;

  // Response details (optional, if captured)
  responseStatus?: number;
  responseBody?: string;

  // Parsed AWS details
  service?: string;        // e.g., "s3", "ec2", "iam"
  action?: string;         // e.g., "CreateBucket", "RunInstances"
  region?: string;         // e.g., "us-east-1"
  params?: Record<string, any>;

  // Metadata
  timestamp: number;
  pageUrl: string;         // The console page URL where this happened
  pageTitle?: string;      // The console page title
  metadata?: Record<string, any>;  // Additional metadata (URL, hash, etc.)
}

/**
 * Event sent from extension to server
 */
export interface CaptureEvent {
  type: 'aws-api-call';
  data: AWSAPICall;
}

/**
 * IaC generation request
 */
export interface IaCGenerationRequest {
  apiCalls: AWSAPICall[];
  preferredTool?: 'terraform' | 'cloudformation' | 'pulumi' | 'cdk' | 'auto';
  context?: string; // Additional context from user
}

/**
 * IaC generation response
 */
export interface IaCGenerationResponse {
  success: boolean;
  tool: string;           // Which IaC tool was used
  code: string;           // Generated IaC code
  explanation?: string;   // AI's explanation
  filename: string;       // Suggested filename
  error?: string;
}
