// script.js
const userForm = document.getElementById('userForm');
const submitBtn = document.getElementById('submitBtn');
const loading = document.getElementById('loading');
const result = document.getElementById('result');
const fileInput = document.getElementById('avatar');
const fileInfo = document.getElementById('fileInfo');

// Display file information when selected
fileInput.addEventListener('change', function () {
    if (this.files.length > 0) {
        const file = this.files[0];
        fileInfo.innerHTML = `
            <strong>Selected file:</strong> ${escapeHtml(file.name)}<br>
            <strong>Size:</strong> ${(file.size / 1024).toFixed(2)} KB<br>
            <strong>Type:</strong> ${escapeHtml(file.type)}
        `;
    } else {
        fileInfo.innerHTML = '';
    }
});

// REAL server Form submission
userForm.onsubmit = async (e) => {
    e.preventDefault();

    // show loading UI
    loading.classList.add('show');
    result.classList.remove('show');
    submitBtn.disabled = true;

    try {
        const formData = new FormData(userForm);

        // IMPORTANT: Update URL if your server is at a different host/port
        const response = await fetch('http://localhost:3000/api/user/submit', {
            method: 'POST',
            body: formData
        });

        // parse JSON response
        const resultData = await response.json();

        // hide loading UI
        loading.classList.remove('show');
        submitBtn.disabled = false;

        if (response.ok && resultData.success) {
            // success UI
            result.className = 'result success show';
            result.innerHTML = `
                <h3>✓ ${escapeHtml(resultData.message || 'User registered successfully!')}</h3>
                <div class="result-data">
                    <strong>Saved to Database:</strong>
                    <p><strong>ID:</strong> ${escapeHtml(String(resultData.data.id || ''))}</p>
                    <p><strong>Name:</strong> ${escapeHtml(resultData.data.name || '')} ${escapeHtml(resultData.data.surname || '')}</p>
                    <p><strong>Email:</strong> ${escapeHtml(resultData.data.email || '')}</p>
                </div>
            `;

            setTimeout(() => {
                if (confirm('Form submitted successfully! Reset form?')) {
                    userForm.reset();
                    fileInfo.innerHTML = '';
                }
            }, 1500);

        } else {
            // server returned an error
            const message = (resultData && resultData.message) ? resultData.message : 'Submission failed';
            throw new Error(message);
        }

    } catch (error) {
        // hide loading UI and show error
        loading.classList.remove('show');
        submitBtn.disabled = false;

        result.className = 'result error show';
        result.innerHTML = `
            <h3>✗ Error</h3>
            <p>${escapeHtml(error.message || 'Unknown error')}</p>
            <p style="margin-top: 10px; font-size: 0.9em;">Please check server and CORS settings and try again.</p>
        `;
        console.error('Form submission error:', error);
    }
};

// Real-time validation example
const emailInput = document.getElementById('email');
emailInput.addEventListener('blur', function () {
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (this.value && !emailPattern.test(this.value)) {
        this.style.borderColor = '#dc3545';
    } else {
        this.style.borderColor = '#e0e0e0';
    }
});

// small helper to avoid injecting raw strings into DOM
function escapeHtml(unsafe = '') {
    return String(unsafe)
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&#039;');
}
