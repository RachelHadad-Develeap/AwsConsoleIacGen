/**
 * Popup UI script
 */

let recentCalls: any[] = [];

// Check server status
async function checkStatus() {
  const response = await chrome.runtime.sendMessage({ type: 'GET_STATUS' });
  const statusEl = document.getElementById('status')!;

  if (response.running) {
    statusEl.className = 'status connected';
    statusEl.textContent = `✓ Connected to server (${response.url})`;
  } else {
    statusEl.className = 'status disconnected';
    statusEl.textContent = `✗ Server not running. Start server on ${response.url}`;
  }
}

// Load recent calls
async function loadRecentCalls() {
  const response = await chrome.runtime.sendMessage({ type: 'GET_RECENT_CALLS' });
  recentCalls = response.calls || [];

  updateStats();
  renderCalls();
}

// Update statistics
function updateStats() {
  document.getElementById('callCount')!.textContent = String(recentCalls.length);

  const uniqueServices = new Set(
    recentCalls.map(call => call.service).filter(Boolean)
  );
  document.getElementById('serviceCount')!.textContent = String(uniqueServices.size);

  const generateBtn = document.getElementById('generateBtn') as HTMLButtonElement;
  generateBtn.disabled = recentCalls.length === 0;
}

// Render call list
function renderCalls() {
  const listEl = document.getElementById('callList')!;

  if (recentCalls.length === 0) {
    listEl.innerHTML = '<div class="empty">No API calls captured yet.<br>Perform actions in the AWS Console.</div>';
    return;
  }

  listEl.innerHTML = recentCalls
    .slice(0, 10) // Show only last 10
    .map(call => {
      const service = call.service || 'unknown';
      const action = call.action || 'unknown action';
      const time = new Date(call.timestamp).toLocaleTimeString();

      return `
        <div class="call-item">
          <div>
            <span class="call-service">${service}</span>
            <span class="call-action"> → ${action}</span>
          </div>
          <div class="call-time">${time}</div>
        </div>
      `;
    })
    .join('');
}

// Generate IaC code
async function generateIaC() {
  const generateBtn = document.getElementById('generateBtn') as HTMLButtonElement;
  generateBtn.disabled = true;
  generateBtn.textContent = 'Generating...';

  try {
    const response = await fetch('http://localhost:8787/generate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        apiCalls: recentCalls
      })
    });

    if (response.ok) {
      const result = await response.json();
      alert(`IaC code generated!\nTool: ${result.tool}\nFile: ${result.filename}\n\nCheck your artifacts folder.`);
    } else {
      alert('Failed to generate IaC code. Check console for details.');
    }
  } catch (error) {
    alert('Error connecting to server. Make sure it is running on http://localhost:8787');
  } finally {
    generateBtn.disabled = false;
    generateBtn.textContent = 'Generate IaC Code';
  }
}

// Clear history
function clearHistory() {
  if (confirm('Clear all captured API calls?')) {
    recentCalls = [];
    updateStats();
    renderCalls();
  }
}

// Initialize
document.addEventListener('DOMContentLoaded', () => {
  checkStatus();
  loadRecentCalls();

  document.getElementById('generateBtn')!.addEventListener('click', generateIaC);
  document.getElementById('clearBtn')!.addEventListener('click', clearHistory);

  // Refresh every 2 seconds
  setInterval(() => {
    loadRecentCalls();
  }, 2000);
});
