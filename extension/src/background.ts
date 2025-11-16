/**
 * Service worker (background script)
 * Receives captured API calls and forwards to local server
 */

const SERVER_URL = 'http://localhost:8787';

console.log('[AWS IaC Gen] Background service worker started');

// Store recent API calls for the popup
const recentCalls: any[] = [];
const MAX_RECENT_CALLS = 50;

// Listen for messages from content script
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'AWS_API_CALL') {
    handleAPICall(message.data);
  } else if (message.type === 'GET_RECENT_CALLS') {
    sendResponse({ calls: recentCalls });
  } else if (message.type === 'GET_STATUS') {
    checkServerStatus().then(status => sendResponse(status));
    return true; // Will respond asynchronously
  } else if (message.type === 'GENERATE_IAC') {
    handleGenerateIaC(message.data).then(result => sendResponse(result));
    return true; // Will respond asynchronously
  }
});

// Handle captured API call
async function handleAPICall(data: any) {
  console.log('[AWS IaC Gen] Processing API call:', data);

  // Add to recent calls
  recentCalls.unshift({
    ...data,
    id: Date.now() + Math.random()
  });

  // Keep only recent calls
  if (recentCalls.length > MAX_RECENT_CALLS) {
    recentCalls.pop();
  }

  // Forward to server
  try {
    const response = await fetch(`${SERVER_URL}/capture`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        type: 'aws-api-call',
        data
      })
    });

    if (!response.ok) {
      console.error('[AWS IaC Gen] Server returned error:', response.status);
    } else {
      console.log('[AWS IaC Gen] Successfully sent to server');
    }
  } catch (error) {
    console.error('[AWS IaC Gen] Error sending to server:', error);
    console.log('[AWS IaC Gen] Make sure server is running on ' + SERVER_URL);
  }
}

// Check if server is running
async function checkServerStatus(): Promise<{ running: boolean; url: string }> {
  try {
    const response = await fetch(`${SERVER_URL}/health`, {
      method: 'GET'
    });
    return {
      running: response.ok,
      url: SERVER_URL
    };
  } catch (error) {
    return {
      running: false,
      url: SERVER_URL
    };
  }
}

// Handle manual IaC generation request
async function handleGenerateIaC(data: any): Promise<any> {
  console.log('[AWS IaC Gen] Generating IaC with tool:', data.selectedTool);

  try {
    const response = await fetch(`${SERVER_URL}/generate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        apiCalls: [data.capturedData],
        preferredTool: data.selectedTool || 'terraform'
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('[AWS IaC Gen] Server returned error:', response.status, errorText);
      return {
        success: false,
        error: `Server error: ${response.status}`
      };
    }

    const result = await response.json();
    console.log('[AWS IaC Gen] Generation successful:', result);
    return result;

  } catch (error) {
    console.error('[AWS IaC Gen] Error generating IaC:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error. Is server running?'
    };
  }
}

// Badge notification
function updateBadge(count: number) {
  chrome.action.setBadgeText({
    text: count > 0 ? String(count) : ''
  });
  chrome.action.setBadgeBackgroundColor({
    color: '#FF9900' // AWS orange
  });
}

// Update badge when calls are captured
chrome.runtime.onMessage.addListener((message) => {
  if (message.type === 'AWS_API_CALL') {
    updateBadge(recentCalls.length);
  }
});
