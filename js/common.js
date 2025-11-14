// Common functionality shared across pages
const API_BASE = 'http://127.0.0.1:5000';

// Auth check
function checkAuth() {
    const username = sessionStorage.getItem('username');
    if (!username && !window.location.href.includes('index.html')) {
        window.location.href = 'index.html';
    }
    return username;
}

// Toast notification
function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    if (!toast) return;

    toast.innerHTML = `
        <i class="ri-${type === 'success' ? 'check-double-line' : 'error-warning-line'}" 
           style="color:${type === 'success' ? '#059669' : '#ef4444'}"></i>
        <span>${message}</span>
    `;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 3000);
}

// Mobile menu toggle
document.querySelector('.mobile-menu-btn')?.addEventListener('click', () => {
    document.querySelector('.nav-links').classList.toggle('show');
});

// Logout handler
document.getElementById('logoutBtn')?.addEventListener('click', () => {
    sessionStorage.removeItem('username');
    window.location.href = 'index.html';
    showToast('Logged out successfully');
});

// Run auth check
checkAuth();