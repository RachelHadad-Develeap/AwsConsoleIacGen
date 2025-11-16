/**
 * Content script - acts as bridge between inject.js and background.js
 */

console.log('[AWS IaC Gen] Content script loaded');

// Inject the script into the page context
const script = document.createElement('script');
script.src = chrome.runtime.getURL('inject.js');
script.onload = function() {
  script.remove();
};
(document.head || document.documentElement).appendChild(script);

// Inject UI overlay (it will auto-initialize itself)
const uiScript = document.createElement('script');
uiScript.src = chrome.runtime.getURL('ui-overlay.js');
uiScript.onload = function() {
  console.log('[AWS IaC Gen] ui-overlay.js loaded and will auto-initialize');
};
(document.head || document.documentElement).appendChild(uiScript);

// Listen for messages from inject.js and ui-overlay.js
window.addEventListener('message', (event) => {
  // Only accept messages from same window
  if (event.source !== window) return;

  if (event.data && event.data.type === 'AWS_API_CALL_CAPTURED') {
    console.log('[AWS IaC Gen] Captured AWS API call:', event.data.data);

    // Forward to background script
    chrome.runtime.sendMessage({
      type: 'AWS_API_CALL',
      data: event.data.data
    }).catch((err) => {
      console.error('[AWS IaC Gen] Error sending to background:', err);
    });
  } else if (event.data && event.data.type === 'AWS_FORM_CAPTURED') {
    console.log('[AWS IaC Gen] Captured form data:', event.data.data);

    // Forward form captures to background script too
    chrome.runtime.sendMessage({
      type: 'AWS_API_CALL',
      data: event.data.data
    }).catch((err) => {
      console.error('[AWS IaC Gen] Error sending to background:', err);
    });
  } else if (event.data && event.data.type === 'AWS_GENERATE_IAC') {
    console.log('[AWS IaC Gen] Manual generation request:', event.data.data);

    // Forward to background script
    chrome.runtime.sendMessage({
      type: 'GENERATE_IAC',
      data: event.data.data
    }).then((response) => {
      console.log('[AWS IaC Gen] Generation response:', response);

      // Send response back to page
      window.postMessage({
        type: 'AWS_GENERATE_IAC_RESPONSE',
        data: response
      }, '*');
    }).catch((err) => {
      console.error('[AWS IaC Gen] Error generating:', err);

      // Send error response back to page
      window.postMessage({
        type: 'AWS_GENERATE_IAC_RESPONSE',
        data: {
          success: false,
          error: err.message || 'Unknown error'
        }
      }, '*');
    });
  }
});

console.log('[AWS IaC Gen] Listening for AWS API calls, form data, and generation requests');
