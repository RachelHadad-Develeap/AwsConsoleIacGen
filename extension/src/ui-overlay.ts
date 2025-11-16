/**
 * Floating UI overlay for AWS Console
 * Wrapped in IIFE to avoid variable name conflicts
 */

(function() {
  'use strict';

  console.log('[AWS IaC Gen] ui-overlay.ts executing');

  interface RecordingState {
    isRecording: boolean;
    capturedData: any;
  }

  const state: RecordingState = {
    isRecording: false,
    capturedData: {}
  };

  console.log('[AWS IaC Gen] About to assign initOverlay to window');

  // Make it globally available
  (window as any).initOverlay = function initOverlay() {
  console.log('[AWS IaC Gen] initOverlay called');
  console.log('[AWS IaC Gen] Current hostname:', window.location.hostname);

  // Check if already on AWS Console
  if (!window.location.hostname.includes('console.aws.amazon.com')) {
    console.log('[AWS IaC Gen] Not on AWS Console, skipping overlay');
    return;
  }

  console.log('[AWS IaC Gen] On AWS Console, creating floating UI');
  // Create floating UI
  createFloatingUI();

  // Show welcome popup after a short delay
  setTimeout(() => {
    console.log('[AWS IaC Gen] Showing welcome popup');
    showWelcomePopup();
  }, 1500);
};

console.log('[AWS IaC Gen] initOverlay function assigned, type:', typeof (window as any).initOverlay);

// Auto-initialize when script loads
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    console.log('[AWS IaC Gen] DOMContentLoaded, calling initOverlay');
    (window as any).initOverlay();
  });
} else {
  // DOM already loaded
  console.log('[AWS IaC Gen] DOM already loaded, calling initOverlay');
  (window as any).initOverlay();
}

function createFloatingUI() {
  console.log('[AWS IaC Gen] createFloatingUI called');

  // Check if overlay already exists
  if (document.getElementById('aws-iac-overlay')) {
    console.log('[AWS IaC Gen] Overlay already exists, skipping');
    return;
  }

  const container = document.createElement('div');
  container.id = 'aws-iac-overlay';
  container.innerHTML = `
    <style>
      #aws-iac-overlay {
        position: fixed;
        top: 20px;
        right: 20px;
        z-index: 999999;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      }

      .iac-widget {
        background: white;
        border-radius: 12px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        padding: 16px;
        min-width: 280px;
        border: 2px solid #FF9900;
      }

      .iac-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 12px;
      }

      .iac-title {
        font-weight: 600;
        font-size: 14px;
        color: #232F3E;
        display: flex;
        align-items: center;
        gap: 8px;
      }

      .iac-status-dot {
        width: 10px;
        height: 10px;
        border-radius: 50%;
        background: #ccc;
      }

      .iac-status-dot.recording {
        background: #FF0000;
        animation: pulse 1.5s ease-in-out infinite;
      }

      @keyframes pulse {
        0%, 100% { opacity: 1; }
        50% { opacity: 0.5; }
      }

      .iac-button {
        padding: 8px 16px;
        border: none;
        border-radius: 6px;
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;
        transition: all 0.2s;
      }

      .iac-button.primary {
        background: #FF9900;
        color: white;
      }

      .iac-button.primary:hover {
        background: #EC7211;
      }

      .iac-button.secondary {
        background: #f0f0f0;
        color: #232F3E;
      }

      .iac-button.secondary:hover {
        background: #e0e0e0;
      }

      .iac-info {
        font-size: 12px;
        color: #666;
        margin-top: 8px;
        line-height: 1.4;
      }

      .iac-captured {
        margin-top: 12px;
        padding: 8px;
        background: #f7f7f7;
        border-radius: 6px;
        font-size: 12px;
      }

      .iac-welcome {
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        background: white;
        padding: 32px;
        border-radius: 16px;
        box-shadow: 0 8px 32px rgba(0,0,0,0.2);
        z-index: 1000000;
        max-width: 400px;
        text-align: center;
      }

      .iac-welcome h2 {
        margin: 0 0 16px 0;
        font-size: 24px;
        color: #232F3E;
      }

      .iac-welcome p {
        margin: 0 0 24px 0;
        color: #666;
        line-height: 1.6;
      }

      .iac-overlay-backdrop {
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        background: rgba(0,0,0,0.5);
        z-index: 999999;
      }

      .iac-close {
        position: absolute;
        top: 12px;
        right: 12px;
        background: none;
        border: none;
        font-size: 24px;
        color: #999;
        cursor: pointer;
        padding: 0;
        width: 24px;
        height: 24px;
        line-height: 24px;
      }

      .iac-close:hover {
        color: #333;
      }
    </style>

    <div class="iac-widget">
      <div class="iac-header">
        <div class="iac-title">
          <span class="iac-status-dot" id="iac-status-dot"></span>
          <span>IaC Generator</span>
        </div>
        <button class="iac-close" id="iac-minimize">−</button>
      </div>
      <div id="iac-content">
        <button class="iac-button primary" id="iac-start-btn">Start Recording</button>
        <div class="iac-info" id="iac-status">
          Click to start capturing AWS actions
        </div>
        <div class="iac-captured" id="iac-captured" style="display:none;"></div>

        <div id="iac-generate-section" style="display:none; margin-top: 12px;">
          <label style="font-size: 12px; color: #666; display: block; margin-bottom: 6px;">
            Choose IaC Tool:
          </label>
          <select id="iac-tool-select" style="width: 100%; padding: 6px; border: 1px solid #ddd; border-radius: 4px; margin-bottom: 8px; font-size: 12px;">
            <option value="auto">Auto-detect</option>
            <option value="terraform" selected>Terraform (HCL)</option>
            <option value="cloudformation">CloudFormation (YAML)</option>
            <option value="pulumi">Pulumi (TypeScript)</option>
            <option value="cdk">AWS CDK (TypeScript)</option>
          </select>
          <button class="iac-button primary" id="iac-generate-btn" style="width: 100%;">
            🚀 Generate IaC Code
          </button>
        </div>
      </div>
    </div>
  `;

  try {
    document.body.appendChild(container);
    console.log('[AWS IaC Gen] Floating UI container added to DOM');
  } catch (err) {
    console.error('[AWS IaC Gen] Error adding container to DOM:', err);
    return;
  }

  // Event listeners
  document.getElementById('iac-start-btn')?.addEventListener('click', toggleRecording);
  document.getElementById('iac-minimize')?.addEventListener('click', () => {
    container.style.display = 'none';
  });
  document.getElementById('iac-generate-btn')?.addEventListener('click', generateIaCManually);
  console.log('[AWS IaC Gen] Event listeners attached');
}

function showWelcomePopup() {
  const backdrop = document.createElement('div');
  backdrop.className = 'iac-overlay-backdrop';

  const popup = document.createElement('div');
  popup.className = 'iac-welcome';
  popup.innerHTML = `
    <h2>🚀 AWS IaC Generator</h2>
    <p>This extension will capture your AWS Console actions and automatically generate Infrastructure as Code (Terraform, CloudFormation, etc.)</p>
    <p><strong>How it works:</strong><br>
    1. Click "Start Recording"<br>
    2. Fill out AWS resource forms<br>
    3. Get IaC code instantly!</p>
    <button class="iac-button primary" id="iac-welcome-start">Start Recording Now</button>
    <button class="iac-button secondary" style="margin-left: 8px;" id="iac-welcome-close">Maybe Later</button>
  `;

  document.body.appendChild(backdrop);
  document.body.appendChild(popup);

  document.getElementById('iac-welcome-start')?.addEventListener('click', () => {
    backdrop.remove();
    popup.remove();
    toggleRecording();
  });

  document.getElementById('iac-welcome-close')?.addEventListener('click', () => {
    backdrop.remove();
    popup.remove();
  });
}

function toggleRecording() {
  state.isRecording = !state.isRecording;

  const statusDot = document.getElementById('iac-status-dot');
  const startBtn = document.getElementById('iac-start-btn') as HTMLButtonElement;
  const statusText = document.getElementById('iac-status');

  if (state.isRecording) {
    statusDot?.classList.add('recording');
    startBtn.textContent = 'Stop Recording';
    startBtn.classList.remove('primary');
    startBtn.classList.add('secondary');
    statusText!.textContent = '🔴 Recording... Fill out any AWS form!';

    // Start monitoring forms
    startFormMonitoring();
  } else {
    statusDot?.classList.remove('recording');
    startBtn.textContent = 'Start Recording';
    startBtn.classList.remove('secondary');
    startBtn.classList.add('primary');
    statusText!.textContent = 'Click to start capturing AWS actions';

    // Stop monitoring
    stopFormMonitoring();
  }
}

let formMonitorInterval: number;
let lastCapturedHash: string = '';

function startFormMonitoring() {
  // Monitor form changes every 3 seconds
  formMonitorInterval = window.setInterval(() => {
    if (!state.isRecording) return;

    captureFormData();
  }, 3000);
}

function stopFormMonitoring() {
  if (formMonitorInterval) {
    clearInterval(formMonitorInterval);
  }
}

function captureFormData() {
  const fullUrl = window.location.href;
  const path = window.location.pathname;
  const hash = window.location.hash;

  const params: any = {};
  const metadata: any = {
    url: fullUrl,
    path,
    hash,
    pageTitle: document.title
  };

  console.log('[AWS IaC Gen] Starting form data capture...');

  // Comprehensive form field capture
  const allInputs = document.querySelectorAll(`
    input[type="text"],
    input[type="number"],
    input[type="email"],
    input[type="password"],
    input[type="url"],
    input[type="tel"],
    textarea,
    select
  `);

  console.log(`[AWS IaC Gen] Found ${allInputs.length} input fields`);

  allInputs.forEach((input: any) => {
    // Skip our own extension UI
    if (input.closest('#iac-container, .iac-widget, .iac-welcome')) {
      console.log('[AWS IaC Gen] Skipping extension UI element');
      return;
    }

    // Skip AWS Console UI elements (theme selector, etc)
    if (input.id && (input.id.includes('awsui-radio') || input.id.includes('awsui-theme'))) {
      console.log(`[AWS IaC Gen] Skipping AWS UI element: ${input.id}`);
      return;
    }
    if (input.value && input.value.trim()) {
      let fieldName = input.name || input.id || input.placeholder || input.getAttribute('aria-label') || '';

      // Try to find associated label
      let labelText = '';
      if (input.id) {
        const label = document.querySelector(`label[for="${input.id}"]`);
        if (label) {
          labelText = label.textContent?.trim() || '';
        }
      }

      // If no label found, look for nearby label (parent/sibling)
      if (!labelText) {
        const parent = input.closest('div, fieldset, section');
        if (parent) {
          const nearbyLabel = parent.querySelector('label');
          if (nearbyLabel) {
            labelText = nearbyLabel.textContent?.trim() || '';
          }
        }
      }

      // Use label if available, otherwise use field name
      const finalName = labelText || input.placeholder || fieldName;

      // Skip AWS Console UI elements (cookie consent, etc) and empty/generic names
      if (finalName &&
          !finalName.includes('awsccc') &&
          !finalName.includes('cookie') &&
          !finalName.match(/^formField\d+/)) {
        params[finalName] = input.value.trim();
        console.log(`[AWS IaC Gen] Captured: "${finalName}" = "${input.value.trim()}" ${labelText ? '(from label)' : '(from ' + (input.placeholder ? 'placeholder' : 'field ID') + ')'}`);
      } else if (finalName.match(/^formField\d+/)) {
        console.log(`[AWS IaC Gen] Skipped generic field ID: ${finalName}`);
      }
    }
  });

  // Capture checkboxes and radio buttons
  const checkboxes = document.querySelectorAll('input[type="checkbox"]:checked');
  console.log(`[AWS IaC Gen] Found ${checkboxes.length} checked checkboxes`);

  checkboxes.forEach((checkbox: any) => {
    let fieldName = checkbox.name || checkbox.id || checkbox.getAttribute('aria-label') || '';

    // Try to find associated label
    let labelText = '';
    if (checkbox.id) {
      const label = document.querySelector(`label[for="${checkbox.id}"]`);
      if (label) labelText = label.textContent?.trim() || '';
    }

    const finalName = labelText || fieldName;

    // Skip AWS Console UI elements
    if (finalName && !finalName.includes('awsccc') && !finalName.includes('cookie')) {
      params[finalName] = true;
      console.log(`[AWS IaC Gen] Captured checkbox: "${finalName}" = true ${labelText ? '(from label)' : ''}`);
    }
  });

  const radios = document.querySelectorAll('input[type="radio"]:checked');
  console.log(`[AWS IaC Gen] Found ${radios.length} checked radio buttons`);

  radios.forEach((radio: any) => {
    let fieldName = radio.name || radio.id || '';

    // Try to find associated label
    let labelText = '';
    if (radio.id) {
      const label = document.querySelector(`label[for="${radio.id}"]`);
      if (label) labelText = label.textContent?.trim() || '';
    }

    const finalName = labelText || fieldName;

    // Skip AWS Console UI elements
    if (finalName && !finalName.includes('awsccc') && !finalName.includes('cookie')) {
      params[finalName] = radio.value || true;
      console.log(`[AWS IaC Gen] Captured radio: "${finalName}" = ${radio.value || true} ${labelText ? '(from label)' : ''}`);
    }
  });

  // AWS Console uses custom components - capture data-testid and aria attributes
  const awsCustomInputs = document.querySelectorAll(`
    [data-testid*="input"],
    [data-testid*="select"],
    [data-testid*="field"],
    [aria-label]:not(button):not([role="button"]),
    [role="textbox"],
    [role="combobox"],
    [role="spinbutton"]
  `);

  console.log(`[AWS IaC Gen] Found ${awsCustomInputs.length} AWS custom components`);

  awsCustomInputs.forEach((element: any) => {
    // Skip extension UI
    if (element.closest('#iac-container, .iac-widget')) return;

    // Skip AWS UI elements
    if (element.id && element.id.includes('awsui-radio')) return;

    const value = element.value || element.textContent?.trim() || element.getAttribute('data-value') || '';
    if (!value) return;

    const label = element.getAttribute('aria-label') ||
                  element.getAttribute('data-testid') ||
                  element.getAttribute('placeholder') || '';

    if (label && !label.includes('awsui') && !label.includes('cookie')) {
      params[label] = value;
      console.log(`[AWS IaC Gen] Captured AWS component: "${label}" = "${value}"`);
    }
  });

  // Create a hash of current data to avoid duplicates
  const dataHash = JSON.stringify({ params, metadata });

  console.log(`[AWS IaC Gen] Total parameters captured: ${Object.keys(params).length}`);
  console.log('[AWS IaC Gen] Captured parameters:', params);

  // Only send if we have meaningful data AND it's different from last capture
  if (Object.keys(params).length > 0 && dataHash !== lastCapturedHash) {
    lastCapturedHash = dataHash;

    // Store captured data for manual generation - let AI figure out service/action
    state.capturedData = {
      params,
      metadata,
      timestamp: Date.now(),
      pageUrl: window.location.href,
      pageTitle: document.title
    };

    const capturedDiv = document.getElementById('iac-captured');
    if (capturedDiv) {
      capturedDiv.style.display = 'block';
      capturedDiv.innerHTML = `
        <strong>AWS Console Form</strong><br>
        ${Object.keys(params).length} parameters captured
      `;
    }

    // Show the generate section
    const generateSection = document.getElementById('iac-generate-section');
    if (generateSection) {
      generateSection.style.display = 'block';
    }

    console.log('[AWS IaC Gen] Form data captured:', { paramCount: Object.keys(params).length, url: fullUrl });

    // Also send to background script for auto-generation option
    window.postMessage({
      type: 'AWS_FORM_CAPTURED',
      data: state.capturedData
    }, '*');
  }
}

function generateIaCManually() {
  if (!state.capturedData || Object.keys(state.capturedData).length === 0) {
    alert('No data captured yet. Fill out the form first!');
    return;
  }

  const toolSelect = document.getElementById('iac-tool-select') as HTMLSelectElement;
  const selectedTool = toolSelect?.value || 'terraform';

  console.log('[AWS IaC Gen] Manually generating IaC with tool:', selectedTool);

  const generateBtn = document.getElementById('iac-generate-btn') as HTMLButtonElement;
  if (generateBtn) {
    generateBtn.disabled = true;
    generateBtn.textContent = '⏳ Generating...';
  }

  // Send generation request via window message to content script
  window.postMessage({
    type: 'AWS_GENERATE_IAC',
    data: {
      capturedData: state.capturedData,
      selectedTool: selectedTool
    }
  }, '*');

  // Listen for response
  const responseHandler = (event: MessageEvent) => {
    if (event.source !== window) return;

    if (event.data && event.data.type === 'AWS_GENERATE_IAC_RESPONSE') {
      window.removeEventListener('message', responseHandler);

      const result = event.data.data;
      console.log('[AWS IaC Gen] Generation result:', result);

      if (generateBtn) {
        generateBtn.disabled = false;
        if (result.success) {
          generateBtn.textContent = '✅ Generated!';
          setTimeout(() => {
            generateBtn.textContent = '🚀 Generate IaC Code';
          }, 3000);
        } else {
          generateBtn.textContent = '❌ Error - Retry';
        }
      }

      if (result.success) {
        // Show success message
        const capturedDiv = document.getElementById('iac-captured');
        if (capturedDiv) {
          capturedDiv.innerHTML = `
            <strong>✅ IaC Generated!</strong><br>
            Tool: ${result.tool}<br>
            File: ${result.filename}<br>
            <small style="color: #888;">Check artifacts/ folder</small>
          `;
        }
      } else {
        alert('Failed to generate IaC: ' + (result.error || 'Unknown error'));
      }
    }
  };

  window.addEventListener('message', responseHandler);

  // Timeout after 60 seconds (Claude API can be slow)
  setTimeout(() => {
    window.removeEventListener('message', responseHandler);
    if (generateBtn && generateBtn.textContent === '⏳ Generating...') {
      generateBtn.disabled = false;
      generateBtn.textContent = '❌ Timeout - Retry';
      console.error('[AWS IaC Gen] Generation timed out after 60 seconds');
      alert('Generation timed out. Check console for errors or try again.');
    }
  }, 60000);
}
})();
