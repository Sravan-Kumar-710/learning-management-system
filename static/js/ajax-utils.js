// AJAX Utilities for Django LMS
// Centralized AJAX handling with CSRF token management

class LMSAjaxUtils {
    constructor() {
        this.csrfToken = this.getCSRFToken();
        this.setupAjaxDefaults();
    }

    // Get CSRF token from cookies
    getCSRFToken() {
        let cookieValue = null;
        if (document.cookie && document.cookie !== '') {
            const cookies = document.cookie.split(';');
            for (let i = 0; i < cookies.length; i++) {
                const cookie = cookies[i].trim();
                if (cookie.substring(0, 10) === ('csrftoken=')) {
                    cookieValue = decodeURIComponent(cookie.substring(10));
                    break;
                }
            }
        }
        return cookieValue;
    }

    // Setup jQuery AJAX defaults with CSRF token
    setupAjaxDefaults() {
        $.ajaxSetup({
            beforeSend: function(xhr, settings) {
                if (!this.crossDomain) {
                    xhr.setRequestHeader("X-CSRFToken", this.csrfToken);
                }
            }.bind(this),
            error: this.handleAjaxError.bind(this)
        });
    }

    // Handle AJAX errors consistently
    handleAjaxError(xhr, status, error) {
        console.error('AJAX Error:', status, error);
        
        let errorMessage = 'An error occurred. Please try again.';
        
        if (xhr.status === 403) {
            errorMessage = 'Session expired. Please refresh the page.';
            this.showNotification(errorMessage, 'error');
            setTimeout(() => location.reload(), 2000);
        } else if (xhr.status === 404) {
            errorMessage = 'Resource not found.';
        } else if (xhr.status >= 500) {
            errorMessage = 'Server error. Please try again later.';
        }
        
        this.showNotification(errorMessage, 'error');
    }

    // Show notification to user
    showNotification(message, type = 'info') {
        // Create notification element
        const notification = document.createElement('div');
        notification.className = `alert alert-${type} alert-dismissible fade show position-fixed`;
        notification.style.cssText = `
            top: 20px;
            right: 20px;
            z-index: 9999;
            min-width: 300px;
            max-width: 500px;
        `;
        
        notification.innerHTML = `
            ${message}
            <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
        `;
        
        document.body.appendChild(notification);
        
        // Auto remove after 5 seconds
        setTimeout(() => {
            if (notification.parentNode) {
                notification.remove();
            }
        }, 5000);
    }

    // Show loading indicator
    showLoading(selector = 'body') {
        const loadingDiv = document.createElement('div');
        loadingDiv.className = 'loading-overlay';
        loadingDiv.innerHTML = `
            <div class="spinner-border text-primary" role="status">
                <span class="visually-hidden">Loading...</span>
            </div>
        `;
        loadingDiv.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(255, 255, 255, 0.8);
            display: flex;
            justify-content: center;
            align-items: center;
            z-index: 9998;
        `;
        
        document.querySelector(selector).appendChild(loadingDiv);
        return loadingDiv;
    }

    // Hide loading indicator
    hideLoading() {
        const loadingElements = document.querySelectorAll('.loading-overlay');
        loadingElements.forEach(el => el.remove());
    }

    // Make AJAX request with consistent error handling
    makeRequest(url, data = {}, method = 'POST', options = {}) {
        const defaults = {
            url: url,
            type: method,
            data: data,
            dataType: 'json',
            contentType: 'application/json',
            processData: false,
            beforeSend: () => this.showLoading(),
            complete: () => this.hideLoading(),
            success: options.success || function(response) {
                this.showNotification('Operation completed successfully', 'success');
                if (options.callback) options.callback(response);
            }.bind(this),
            error: options.error || this.handleAjaxError.bind(this)
        };

        return $.ajax({ ...defaults, ...options });
    }

    // Parse form data to JSON
    formToJSON(formElement) {
        const formData = new FormData(formElement);
        const jsonData = {};
        
        for (let [key, value] of formData.entries()) {
            jsonData[key] = value;
        }
        
        return JSON.stringify(jsonData);
    }

    // Update content dynamically
    updateContent(selector, html) {
        const element = document.querySelector(selector);
        if (element) {
            element.innerHTML = html;
        }
    }

    // Append content dynamically
    appendContent(selector, html) {
        const element = document.querySelector(selector);
        if (element) {
            element.insertAdjacentHTML('beforeend', html);
        }
    }

    // Prepend content dynamically
    prependContent(selector, html) {
        const element = document.querySelector(selector);
        if (element) {
            element.insertAdjacentHTML('afterbegin', html);
        }
    }
}

// Initialize AJAX utilities
const lmsAjax = new LMSAjaxUtils();

// Export for use in other files
if (typeof module !== 'undefined' && module.exports) {
    module.exports = lmsAjax;
}
