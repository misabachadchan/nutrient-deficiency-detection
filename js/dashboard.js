// Dashboard functionality
document.addEventListener('DOMContentLoaded', () => {
    // Check authentication first
    if (!checkAuth()) {
        window.location.href = 'index.html';
        return;
    }

    const dropZone = document.getElementById('dropZone');
    const fileInput = document.getElementById('fileInput');
    const preview = document.getElementById('preview');
    const predictBtn = document.getElementById('predictBtn');
    const resultBox = document.getElementById('resultBox');
    const loader = document.getElementById('loader');

    // Initialize mobile menu
    const mobileMenuBtn = document.querySelector('.mobile-menu-btn');
    const navLinks = document.querySelector('.nav-links');
    if (mobileMenuBtn && navLinks) {
        mobileMenuBtn.addEventListener('click', () => {
            navLinks.classList.toggle('active');
            mobileMenuBtn.classList.toggle('active');
        });
    }

// Update dashboard stats
async function updateStats() {
    const username = sessionStorage.getItem('username');
    if (!username) return;

    try {
        const res = await fetch(`${API_BASE}/history?username=${encodeURIComponent(username)}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to load history');

        const history = data.history || [];
        const totalScans = history.length;
        const healthyCount = history.filter(h => h.predicted_class.includes('fresh')).length;
        const thisMonth = history.filter(h => {
            const date = new Date(h.timestamp * 1000);
            const now = new Date();
            return date.getMonth() === now.getMonth() && 
                   date.getFullYear() === now.getFullYear();
        }).length;

        document.getElementById('totalScans').textContent = totalScans;
        document.getElementById('healthyPercent').textContent = 
            totalScans ? Math.round((healthyCount / totalScans) * 100) + '%' : '0%';
        document.getElementById('monthlyScans').textContent = thisMonth;
    } catch (err) {
        console.error('Failed to update stats:', err);
    }
}

// File upload with drag & drop
let selectedFile = null;

dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZone.style.borderColor = '#059669';
    dropZone.style.background = 'rgba(5,150,105,0.05)';
});

dropZone.addEventListener('dragleave', () => {
    dropZone.style.borderColor = '#e5e7eb';
    dropZone.style.background = 'transparent';
});

dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.style.borderColor = '#e5e7eb';
    dropZone.style.background = 'transparent';
    
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith('image/')) {
        fileInput.files = e.dataTransfer.files;
        handleFile(file);
    } else {
        showToast('Please drop an image file', 'error');
    }
});

fileInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) handleFile(file);
});

function handleFile(file) {
    selectedFile = file;
    const reader = new FileReader();
    reader.onload = (ev) => {
        preview.src = ev.target.result;
        preview.style.display = 'block';
        predictBtn.style.display = 'inline-block';
    };
    reader.readAsDataURL(file);
    showToast('Image loaded successfully');
}

// Predict function
predictBtn.addEventListener('click', async () => {
    if (!selectedFile) {
        showToast('Please select an image first!', 'error');
        return;
    }

    resultBox.style.display = 'none';
    loader.style.display = 'block';
    predictBtn.style.display = 'none';

    const username = sessionStorage.getItem('username');
    if (!username) {
        showToast('Please log in first', 'error');
        window.location.href = 'index.html';
        return;
    }

    const formData = new FormData();
    formData.append('file', selectedFile);
    formData.append('username', username);

    try {
        const response = await fetch(`${API_BASE}/predict`, {
            method: 'POST',
            body: formData,
        });

        if (!response.ok) throw new Error('Network error');
        const data = await response.json();

        loader.style.display = 'none';
        resultBox.style.display = 'block';
        predictBtn.style.display = 'inline-block';

        // Enhanced result display
        const status = data.predicted_class.includes('fresh') ? 
            '<span class="badge badge-success">Healthy</span>' : 
            '<span class="badge badge-warning">Nutrient Stress</span>';

        let fertilizerHtml = '<p class="text-muted">No fertilizers needed - plant appears healthy</p>';
        if (data.fertilizers && data.fertilizers.length > 0) {
            fertilizerHtml = `
                <div class="fertilizer-grid">
                    ${data.fertilizers.map(fert => {
                        if (typeof fert === 'string') {
                            // Handle simple string format
                            return `
                                <div class="fertilizer-card">
                                    <div class="fertilizer-card-header">
                                        <i class="ri-flask-line"></i>
                                        <h4>Fertilizer Suggestion</h4>
                                    </div>
                                    <div class="fertilizer-card-body">
                                        <div class="fertilizer-detail">
                                            <p>${fert}</p>
                                        </div>
                                    </div>
                                </div>
                            `;
                        } else {
                            // Handle detailed object format
                            return `
                                <div class="fertilizer-card">
                                    <div class="fertilizer-card-header">
                                        <i class="ri-flask-line"></i>
                                        <h4>${fert.name}</h4>
                                    </div>
                                    <div class="fertilizer-card-body">
                                        <div class="fertilizer-detail">
                                            <i class="ri-scales-3-line"></i>
                                            <div>
                                                <strong>Dosage</strong>
                                                <p>${fert.dosage}</p>
                                            </div>
                                        </div>
                                        <div class="fertilizer-detail">
                                            <i class="ri-spray-line"></i>
                                            <div>
                                                <strong>Application</strong>
                                                <p>${fert.method}</p>
                                            </div>
                                        </div>
                                        <div class="fertilizer-detail">
                                            <i class="ri-calendar-line"></i>
                                            <div>
                                                <strong>Frequency</strong>
                                                <p>${fert.frequency}</p>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            `;
                        }
                    }).join('')}
                </div>
            `;
        }

        resultBox.innerHTML = `
            <h3 class="mb-4">Analysis Results</h3>
            <div class="mb-4">
                ${status}
                <div class="mt-2">
                    <b>Detected Condition:</b> ${data.predicted_class}<br>
                    <b>Confidence:</b> ${(data.confidence * 100).toFixed(1)}%
                </div>
            </div>
            <div>
                <h4 class="mb-3">Recommended Action</h4>
                ${fertilizerHtml}
            </div>
        `;

        showToast('Analysis completed successfully');
        updateStats();
    } catch (err) {
        loader.style.display = 'none';
        resultBox.style.display = 'block';
        predictBtn.style.display = 'inline-block';
        resultBox.innerHTML = `
            <div class="error-message">
                <i class="ri-error-warning-line"></i> ${err.message}
            </div>
        `;
        showToast(err.message, 'error');
    }
});

    // Initial stats load
    updateStats();
});