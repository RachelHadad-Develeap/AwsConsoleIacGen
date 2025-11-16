/**
 * Injected script that runs in the page context
 * Monkey-patches fetch and XMLHttpRequest to capture AWS API calls
 */

interface CapturedCall {
  url: string;
  method: string;
  headers: Record<string, string>;
  body?: string;
  responseStatus?: number;
  responseBody?: string;
  timestamp: number;
  pageUrl: string;
}

console.log('[AWS IaC Gen] Inject script loaded');

// Helper to parse AWS service and action from URL and body
function parseAWSCall(url: string, body?: string): { service?: string; action?: string; region?: string; params?: Record<string, any> } {
  const result: { service?: string; action?: string; region?: string; params?: Record<string, any> } = {};

  try {
    const urlObj = new URL(url);

    // Extract region from hostname (e.g., s3.us-east-1.amazonaws.com)
    const hostParts = urlObj.hostname.split('.');
    if (hostParts.includes('amazonaws')) {
      const regionIndex = hostParts.findIndex(p => /^[a-z]{2}-[a-z]+-\d$/.test(p));
      if (regionIndex !== -1) {
        result.region = hostParts[regionIndex];
      }

      // Service is usually the first part
      if (hostParts[0] !== 'console') {
        result.service = hostParts[0];
      }
    }

    // Try to extract action from body
    if (body) {
      try {
        const parsed = JSON.parse(body);

        // Check common action field names
        result.action = parsed.Action || parsed.action || parsed.operationName || parsed.operation;
        result.params = parsed;

        // Some AWS services use headers for action
      } catch (e) {
        // Body might not be JSON, try URL-encoded
        const params = new URLSearchParams(body);
        result.action = params.get('Action') || params.get('action') || undefined;
        if (result.action) {
          result.params = Object.fromEntries(params.entries());
        }
      }
    }

    // Check URL params
    const urlParams = urlObj.searchParams;
    if (!result.action) {
      result.action = urlParams.get('Action') || urlParams.get('action') || undefined;
    }

    // Extract service from path if not found yet
    if (!result.service) {
      const pathParts = urlObj.pathname.split('/').filter(Boolean);
      if (pathParts.length > 0) {
        // Common patterns: /v1/service/action or /service/action
        const potentialService = pathParts.find(p =>
          ['s3', 'ec2', 'iam', 'lambda', 'dynamodb', 'rds', 'ecr', 'sns', 'sqs', 'cloudformation', 'eks', 'ecs'].includes(p.toLowerCase())
        );
        if (potentialService) {
          result.service = potentialService.toLowerCase();
        }
      }
    }

  } catch (e) {
    console.error('[AWS IaC Gen] Error parsing AWS call:', e);
  }

  return result;
}

// Helper to send captured call to content script
function sendToContentScript(call: CapturedCall) {
  window.postMessage({
    type: 'AWS_API_CALL_CAPTURED',
    data: call
  }, '*');
}

// Monkey-patch fetch
const originalFetch = window.fetch;
window.fetch = async function(...args: Parameters<typeof fetch>): Promise<Response> {
  const [resource, init] = args;
  const url = typeof resource === 'string' ? resource : resource.url;
  const method = init?.method || 'GET';

  // Check if this is an AWS API call
  if (url.includes('amazonaws.com') || url.includes('aws.amazon.com')) {
    const headers: Record<string, string> = {};
    if (init?.headers) {
      if (init.headers instanceof Headers) {
        init.headers.forEach((value, key) => {
          headers[key] = value;
        });
      } else if (Array.isArray(init.headers)) {
        init.headers.forEach(([key, value]) => {
          headers[key] = value;
        });
      } else {
        Object.assign(headers, init.headers);
      }
    }

    const body = init?.body ? String(init.body) : undefined;

    const call: CapturedCall = {
      url,
      method,
      headers,
      body,
      timestamp: Date.now(),
      pageUrl: window.location.href
    };

    try {
      const response = await originalFetch.apply(this, args);

      // Clone response to read body without consuming it
      const clonedResponse = response.clone();

      call.responseStatus = response.status;

      // Try to read response body
      try {
        const responseText = await clonedResponse.text();
        call.responseBody = responseText;
      } catch (e) {
        // Response body might not be readable
      }

      // Parse and send
      const parsed = parseAWSCall(url, body);
      sendToContentScript({ ...call, ...parsed });

      return response;
    } catch (error) {
      // Even on error, send the call info
      const parsed = parseAWSCall(url, body);
      sendToContentScript({ ...call, ...parsed });
      throw error;
    }
  }

  return originalFetch.apply(this, args);
};

// Monkey-patch XMLHttpRequest
const XHRProto = XMLHttpRequest.prototype;
const originalOpen = XHRProto.open;
const originalSend = XHRProto.send;
const originalSetRequestHeader = XHRProto.setRequestHeader;

interface ExtendedXHR extends XMLHttpRequest {
  _awsIaCCapture?: {
    url: string;
    method: string;
    headers: Record<string, string>;
    body?: string;
  };
}

XHRProto.open = function(this: ExtendedXHR, method: string, url: string | URL, ...rest: any[]) {
  const urlStr = typeof url === 'string' ? url : url.toString();

  if (urlStr.includes('amazonaws.com') || urlStr.includes('aws.amazon.com')) {
    this._awsIaCCapture = {
      url: urlStr,
      method,
      headers: {}
    };
  }

  return originalOpen.apply(this, [method, url, ...rest] as any);
};

XHRProto.setRequestHeader = function(this: ExtendedXHR, name: string, value: string) {
  if (this._awsIaCCapture) {
    this._awsIaCCapture.headers[name] = value;
  }
  return originalSetRequestHeader.apply(this, [name, value]);
};

XHRProto.send = function(this: ExtendedXHR, body?: Document | XMLHttpRequestBodyInit | null) {
  if (this._awsIaCCapture) {
    if (body) {
      this._awsIaCCapture.body = String(body);
    }

    const captureData = this._awsIaCCapture;

    // Listen for response
    this.addEventListener('load', function() {
      const call: CapturedCall = {
        ...captureData,
        responseStatus: this.status,
        responseBody: this.responseText,
        timestamp: Date.now(),
        pageUrl: window.location.href
      };

      const parsed = parseAWSCall(captureData.url, captureData.body);
      sendToContentScript({ ...call, ...parsed });
    });

    // Also listen for errors
    this.addEventListener('error', function() {
      const call: CapturedCall = {
        ...captureData,
        timestamp: Date.now(),
        pageUrl: window.location.href
      };

      const parsed = parseAWSCall(captureData.url, captureData.body);
      sendToContentScript({ ...call, ...parsed });
    });
  }

  return originalSend.apply(this, [body as any]);
};

console.log('[AWS IaC Gen] API interceptors installed');
