// Dashboard State
let logs = [];
let requestStats = {
    "/": 0,
    "/feedback": 0,
    "/error": 0
};
let totalRequests = 0;
let errorCount = 0;
let autoRefreshEnabled = true;
let startTime = Date.now();
let backendUrl = window.location.origin; // Use current origin

// Initialize Dashboard
document.addEventListener('DOMContentLoaded', function() {
    // Auto-detect backend URL
    backendUrl = window.location.href.includes('dashboard') 
        ? window.location.origin 
        : 'http://localhost:8000';
    
    initializeDashboard();
    setInterval(refreshData, 2000); // Auto-refresh every 2 seconds
});

function initializeDashboard() {
    addLog("Dashboard initialized", "info");
    addLog(`Connecting to backend: ${backendUrl}`, "info");
    checkServerStatus();
    refreshData();
}

// Tab Switching
function switchTab(tabName) {
    // Hide all tabs
    document.querySelectorAll('.tab-content').forEach(tab => {
        tab.classList.remove('active');
    });
    
    // Deactivate all buttons
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    
    // Show selected tab
    document.getElementById(tabName + '-tab').classList.add('active');
    
    // Activate button
    document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');
}

// Add Log Entry
function addLog(message, level = 'info') {
    const timestamp = new Date().toLocaleTimeString('en-US', { 
        hour12: false,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
    });
    
    const logEntry = {
        timestamp,
        level,
        message
    };
    
    logs.unshift(logEntry);
    
    // Keep only last 100 logs
    if (logs.length > 100) {
        logs.pop();
    }
    
    renderLogs();
}

// Render Logs
function renderLogs() {
    const logsList = document.getElementById('logsList');
    logsList.innerHTML = logs.map(log => `
        <div class="log-entry ${log.level}">
            <span class="log-time">[${log.timestamp}]</span>
            <span class="log-level">${log.level.toUpperCase()}</span>
            <span class="log-message">${escapeHtml(log.message)}</span>
        </div>
    `).join('');
    
    // Auto scroll to top
    logsList.scrollTop = 0;
}

// Clear Logs
function clearLogs() {
    logs = [];
    addLog("Logs cleared", "info");
}

// Refresh Dashboard Data
async function refreshData() {
    if (!autoRefreshEnabled) return;
    
    try {
        // Fetch metrics from backend API
        const response = await fetch(`${backendUrl}/api/stats`, {
            method: 'GET',
            headers: {
                'Accept': 'application/json'
            }
        });
        
        if (response.ok) {
            const data = await response.json();
            
            totalRequests = data.total_requests || 0;
            errorCount = data.errors || 0;
            requestStats = data.requests_by_endpoint || {};
            
            updateDashboard();
        } else {
            console.log(`Stats response: ${response.status}`);
        }
    } catch (error) {
        console.error('Error fetching data:', error);
    }
    
    updateTimestamp();
}

// Update Dashboard UI
function updateDashboard() {
    // Update metric cards
    document.getElementById('totalRequests').textContent = totalRequests;
    document.getElementById('errorCount').textContent = errorCount;
    
    // Calculate success rate
    const successRate = totalRequests > 0 
        ? ((totalRequests - errorCount) / totalRequests * 100).toFixed(1)
        : 100;
    document.getElementById('successRate').textContent = successRate + '%';
    
    // Update uptime
    const uptimeMs = Date.now() - startTime;
    const hours = Math.floor(uptimeMs / 3600000);
    const minutes = Math.floor((uptimeMs % 3600000) / 60000);
    const seconds = Math.floor((uptimeMs % 60000) / 1000);
    document.getElementById('uptime').textContent = 
        `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    
    // Update metrics tab
    document.getElementById('metricEndpoint').textContent = requestStats['/'] || 0;
    document.getElementById('metricFeedback').textContent = requestStats['/feedback'] || 0;
    document.getElementById('metricError').textContent = requestStats['/error'] || 0;
    
    // Update status
    const statusBadge = document.getElementById('statusBadge');
    const statusText = document.getElementById('statusText');
    if (errorCount === 0) {
        statusText.textContent = '🟢 Application Healthy';
        statusBadge.style.borderColor = 'rgba(39, 174, 96, 0.5)';
    } else if (errorCount < 5) {
        statusText.textContent = '🟡 Minor Issues';
        statusBadge.style.borderColor = 'rgba(243, 156, 18, 0.5)';
    } else {
        statusText.textContent = '🔴 Critical Errors';
        statusBadge.style.borderColor = 'rgba(231, 76, 60, 0.5)';
    }
}

// Check Server Status
async function checkServerStatus() {
    try {
        const response = await fetch(`${backendUrl}/`, {
            method: 'GET',
            headers: {
                'Accept': 'application/json'
            }
        });
        
        if (response.ok) {
            document.getElementById('serverStatus').textContent = '✓ Online';
            addLog("Backend connected successfully", "success");
            return true;
        } else {
            throw new Error(`Server responded with ${response.status}`);
        }
    } catch (error) {
        document.getElementById('serverStatus').textContent = '✗ Offline';
        addLog(`Backend error: ${error.message}`, "error");
        return false;
    }
}

// Test Endpoint
async function testEndpoint(endpoint) {
    addLog(`Testing endpoint: ${endpoint}`, "info");
    try {
        const response = await fetch(`${backendUrl}${endpoint}`, {
            method: 'GET',
            headers: {
                'Accept': 'application/json'
            }
        });
        
        const data = await response.json();
        
        if (response.ok) {
            addLog(`✓ ${endpoint} responded: ${JSON.stringify(data)}`, "success");
            totalRequests++;
        } else {
            addLog(`✗ ${endpoint} error: ${JSON.stringify(data)}`, "error");
            errorCount++;
        }
        
        setTimeout(refreshData, 100);
    } catch (error) {
        addLog(`✗ ${endpoint} failed: ${error.message}`, "error");
        errorCount++;
        updateDashboard();
    }
}

// Toggle Auto Refresh
function toggleAutoRefresh() {
    autoRefreshEnabled = !autoRefreshEnabled;
    document.getElementById('autoStatus').textContent = autoRefreshEnabled ? 'ON' : 'OFF';
    addLog(`Auto-refresh turned ${autoRefreshEnabled ? 'ON' : 'OFF'}`, "info");
    if (autoRefreshEnabled) {
        refreshData();
    }
}

// Update Last Update Timestamp
function updateTimestamp() {
    const now = new Date();
    const timeString = now.toLocaleTimeString('en-US', { hour12: false });
    document.getElementById('lastUpdate').textContent = timeString;
}

// Utility: Escape HTML
function escapeHtml(text) {
    const map = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    };
    return text.replace(/[&<>"']/g, m => map[m]);
}

// Tab Switching
function switchTab(tabName) {
    // Hide all tabs
    document.querySelectorAll('.tab-content').forEach(tab => {
        tab.classList.remove('active');
    });
    
    // Deactivate all buttons
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    
    // Show selected tab
    document.getElementById(tabName + '-tab').classList.add('active');
    
    // Activate button
    document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');
}

// Add Log Entry
function addLog(message, level = 'info') {
    const timestamp = new Date().toLocaleTimeString('en-US', { 
        hour12: false,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
    });
    
    const logEntry = {
        timestamp,
        level,
        message
    };
    
    logs.unshift(logEntry);
    
    // Keep only last 100 logs
    if (logs.length > 100) {
        logs.pop();
    }
    
    renderLogs();
}

// Render Logs
function renderLogs() {
    const logsList = document.getElementById('logsList');
    logsList.innerHTML = logs.map(log => `
        <div class="log-entry ${log.level}">
            <span class="log-time">[${log.timestamp}]</span>
            <span class="log-level">${log.level.toUpperCase()}</span>
            <span class="log-message">${escapeHtml(log.message)}</span>
        </div>
    `).join('');
    
    // Auto scroll to top
    logsList.scrollTop = 0;
}

// Clear Logs
function clearLogs() {
    logs = [];
    addLog("Logs cleared", "info");
}

// Refresh Dashboard Data
async function refreshData() {
    if (!autoRefreshEnabled) return;
    
    try {
        // Fetch metrics from backend API
        const response = await fetch('http://localhost:8000/api/stats');
        if (response.ok) {
            const data = await response.json();
            
            totalRequests = data.total_requests;
            errorCount = data.errors;
            requestStats = data.requests_by_endpoint;
            
            updateDashboard();
        } else {
            console.log("Stats not available yet");
        }
    } catch (error) {
        console.error('Error fetching data:', error);
    }
    
    updateTimestamp();
}

// Update Dashboard UI
function updateDashboard() {
    // Update metric cards
    document.getElementById('totalRequests').textContent = totalRequests;
    document.getElementById('errorCount').textContent = errorCount;
    
    // Calculate success rate
    const successRate = totalRequests > 0 
        ? ((totalRequests - errorCount) / totalRequests * 100).toFixed(1)
        : 100;
    document.getElementById('successRate').textContent = successRate + '%';
    
    // Update uptime
    const uptimeMs = Date.now() - startTime;
    const hours = Math.floor(uptimeMs / 3600000);
    const minutes = Math.floor((uptimeMs % 3600000) / 60000);
    const seconds = Math.floor((uptimeMs % 60000) / 1000);
    document.getElementById('uptime').textContent = 
        `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    
    // Update metrics tab
    document.getElementById('metricEndpoint').textContent = requestStats['/'] || 0;
    document.getElementById('metricFeedback').textContent = requestStats['/feedback'] || 0;
    document.getElementById('metricError').textContent = requestStats['/error'] || 0;
    
    // Update status
    const statusBadge = document.getElementById('statusBadge');
    const statusText = document.getElementById('statusText');
    if (errorCount === 0) {
        statusText.textContent = '🟢 Application Healthy';
        statusBadge.style.borderColor = 'rgba(39, 174, 96, 0.5)';
    } else if (errorCount < 5) {
        statusText.textContent = '🟡 Minor Issues';
        statusBadge.style.borderColor = 'rgba(243, 156, 18, 0.5)';
    } else {
        statusText.textContent = '🔴 Critical Errors';
        statusBadge.style.borderColor = 'rgba(231, 76, 60, 0.5)';
    }
}

// Check Server Status
async function checkServerStatus() {
    try {
        const response = await fetch('http://localhost:8000/');
        if (response.ok) {
            document.getElementById('serverStatus').textContent = '✓ Online';
            addLog("Backend connected successfully", "success");
            return true;
        }
    } catch (error) {
        document.getElementById('serverStatus').textContent = '✗ Offline';
        addLog("Backend connection failed", "error");
        return false;
    }
}

// Test Endpoint
async function testEndpoint(endpoint) {
    addLog(`Testing endpoint: ${endpoint}`, "info");
    try {
        const response = await fetch('http://localhost:8000' + endpoint);
        const data = await response.json();
        
        if (response.ok) {
            addLog(`✓ ${endpoint} responded: ${JSON.stringify(data)}`, "success");
            totalRequests++;
        } else {
            addLog(`✗ ${endpoint} error: ${JSON.stringify(data)}`, "error");
            errorCount++;
        }
        
        setTimeout(refreshData, 100);
    } catch (error) {
        addLog(`✗ ${endpoint} failed: ${error.message}`, "error");
        errorCount++;
    }
}

// Toggle Auto Refresh
function toggleAutoRefresh() {
    autoRefreshEnabled = !autoRefreshEnabled;
    document.getElementById('autoStatus').textContent = autoRefreshEnabled ? 'ON' : 'OFF';
    addLog(`Auto-refresh turned ${autoRefreshEnabled ? 'ON' : 'OFF'}`, "info");
    if (autoRefreshEnabled) {
        refreshData();
    }
}

// Update Last Update Timestamp
function updateTimestamp() {
    const now = new Date();
    const timeString = now.toLocaleTimeString('en-US', { hour12: false });
    document.getElementById('lastUpdate').textContent = timeString;
}

// Utility: Escape HTML
function escapeHtml(text) {
    const map = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    };
    return text.replace(/[&<>"']/g, m => map[m]);
}