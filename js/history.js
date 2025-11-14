// History page functionality
const historyList = document.getElementById('historyList');
let allHistory = [];

// Load and display history
async function loadHistory() {
    const username = sessionStorage.getItem('username');
    if (!username) {
        window.location.href = 'index.html';
        return;
    }

    try {
        const res = await fetch(`${API_BASE}/history?username=${encodeURIComponent(username)}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to load history');

        allHistory = data.history || [];
        displayHistory();
    } catch (err) {
        historyList.innerHTML = `
            <div class="error-message">
                <i class="ri-error-warning-line"></i> ${err.message}
            </div>
        `;
    }
}

// Display history
function displayHistory() {
    if (!allHistory.length) {
        historyList.innerHTML = '<p class="text-muted">No records found</p>';
        return;
    }

    historyList.innerHTML = `
        <div class="table-responsive">
            <table class="history-table">
                <thead>
                    <tr>
                        <th>Date</th>
                        <th>Plant Status</th>
                        <th>Confidence</th>
                        <th>Recommendations</th>
                    </tr>
                </thead>
                <tbody>
                    ${allHistory.map(item => {
                        const date = new Date(item.timestamp * 1000).toLocaleString();
                        const status = item.predicted_class.includes('fresh') ? 
                            '<span class="badge badge-success">Healthy</span>' : 
                            '<span class="badge badge-warning">Nutrient Stress</span>';
                        const fert = item.fertilizers && item.fertilizers.length ? 
                            '<ul class="recommendation-list">' + 
                            item.fertilizers.map(f => 
                                '<li><i class="ri-flask-line"></i> ' + (f.name || f) + '</li>'
                            ).join('') +
                            '</ul>' : 
                            '<i class="text-muted">No fertilizers needed</i>';
                        
                        return `
                            <tr>
                                <td>${date}</td>
                                <td>
                                    ${status}
                                    <div class="text-muted">${item.predicted_class}</div>
                                </td>
                                <td>${(item.confidence * 100).toFixed(1)}%</td>
                                <td>${fert}</td>
                            </tr>
                        `;
                    }).join('')}
                </tbody>
            </table>
        </div>
    `;
}

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    if (!checkAuth()) return;
    loadHistory();
});