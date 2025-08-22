// LMS-specific AJAX functionality
// Uses the LMSAjaxUtils from ajax-utils.js

class LMSAjaxFunctionality {
    constructor() {
        this.utils = lmsAjax;
        this.init();
    }

    init() {
        this.setupSearch();
        this.setupForms();
        this.setupDynamicContent();
        this.setupNotifications();
        $(document).ready(() => this.onDocumentReady());
    }

    onDocumentReady() {
        this.checkNotifications();
        this.setupCourseInteractions();
    }

    // Real-time search functionality
    setupSearch() {
        const searchInput = document.getElementById('searchIn');
        const searchForm = document.querySelector('form[action*="search"]');
        
        if (searchInput && searchForm) {
            let searchTimeout;
            
            searchInput.addEventListener('input', (e) => {
                clearTimeout(searchTimeout);
                searchTimeout = setTimeout(() => {
                    this.performSearch(e.target.value);
                }, 300);
            });

            searchForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.performSearch(searchInput.value);
            });
        }
    }

    performSearch(query) {
        if (query.length < 2) return;

        this.utils.makeRequest('/search/ajax/', { q: query }, 'GET', {
            contentType: 'application/x-www-form-urlencoded',
            processData: true,
            success: (response) => {
                this.updateSearchResults(response.results, response.html);
            },
            error: (xhr) => {
                console.error('Search failed:', xhr);
            }
        });
    }

    updateSearchResults(results, html) {
        // Update search results container if it exists
        const resultsContainer = document.getElementById('search-results');
        if (resultsContainer) {
            resultsContainer.innerHTML = html;
        } else {
            // Create results container if it doesn't exist
            this.createSearchResultsContainer(html);
        }

        // Highlight search terms
        this.highlightSearchTerms();
    }

    createSearchResultsContainer(html) {
        const container = document.createElement('div');
        container.id = 'search-results';
        container.className = 'search-results-container';
        container.style.cssText = `
            position: absolute;
            top: 100%;
            left: 0;
            width: 100%;
            background: white;
            border: 1px solid #ddd;
            border-radius: 4px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
            max-height: 300px;
            overflow-y: auto;
            z-index: 1000;
        `;
        
        container.innerHTML = html;
        document.querySelector('.searchbar').parentNode.appendChild(container);
    }

    highlightSearchTerms() {
        // Implementation for highlighting search terms in results
        $('.search-result-item').each(function() {
            const text = $(this).text();
            // Add highlighting logic here
        });
    }

    // AJAX form submissions
    setupForms() {
        // Announcement forms
        this.setupFormHandler('announcement-form', '/addAnnouncement/ajax/');
        this.setupFormHandler('assignment-form', '/addAssignment/ajax/');
        this.setupFormHandler('material-form', '/addCourseMaterial/ajax/');
        this.setupFormHandler('submission-form', '/addSubmission/ajax/');
        
        // Profile forms
        this.setupFormHandler('password-form', '/changePassword/ajax/');
        this.setupFormHandler('photo-form', '/changePhoto/ajax/');
    }

    setupFormHandler(formId, endpoint) {
        const form = document.getElementById(formId);
        if (form) {
            form.addEventListener('submit', (e) => {
                e.preventDefault();
                this.submitForm(form, endpoint);
            });
        }
    }

    submitForm(form, endpoint) {
        const formData = new FormData(form);
        
        this.utils.makeRequest(endpoint, formData, 'POST', {
            contentType: false,
            processData: false,
            success: (response) => {
                this.utils.showNotification(response.message || 'Operation successful', 'success');
                if (response.redirect) {
                    setTimeout(() => window.location.href = response.redirect, 1000);
                }
                form.reset();
            },
            error: (xhr) => {
                const errors = xhr.responseJSON?.errors || {};
                this.displayFormErrors(form, errors);
            }
        });
    }

    displayFormErrors(form, errors) {
        // Clear previous errors
        form.querySelectorAll('.error-message').forEach(el => el.remove());
        form.querySelectorAll('.is-invalid').forEach(el => el.classList.remove('is-invalid'));

        // Display new errors
        Object.entries(errors).forEach(([field, messages]) => {
            const input = form.querySelector(`[name="${field}"]`);
            if (input) {
                input.classList.add('is-invalid');
                const errorDiv = document.createElement('div');
                errorDiv.className = 'error-message text-danger small mt-1';
                errorDiv.textContent = messages.join(', ');
                input.parentNode.appendChild(errorDiv);
            }
        });
    }

    // Dynamic content loading
    setupDynamicContent() {
        // Lazy load course content
        this.setupLazyLoading();
        
        // Infinite scroll for course lists
        this.setupInfiniteScroll();
        
        // Tab-based content loading
        this.setupTabLoading();
    }

    setupLazyLoading() {
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    this.loadLazyContent(entry.target);
                    observer.unobserve(entry.target);
                }
            });
        });

        document.querySelectorAll('[data-lazy-load]').forEach(el => {
            observer.observe(el);
        });
    }

    loadLazyContent(element) {
        const url = element.getAttribute('data-lazy-load');
        this.utils.makeRequest(url, {}, 'GET', {
            success: (response) => {
                element.innerHTML = response.html;
                element.removeAttribute('data-lazy-load');
            }
        });
    }

    setupInfiniteScroll() {
        let loading = false;
        let page = 2;
        const container = document.querySelector('.infinite-scroll-container');

        if (container) {
            window.addEventListener('scroll', () => {
                if (loading) return;
                
                const { scrollTop, scrollHeight, clientHeight } = document.documentElement;
                if (scrollTop + clientHeight >= scrollHeight - 100) {
                    loading = true;
                    this.loadMoreContent(page++);
                }
            });
        }
    }

    loadMoreContent(page) {
        this.utils.makeRequest(`/courses/?page=${page}`, {}, 'GET', {
            success: (response) => {
                if (response.html) {
                    this.utils.appendContent('.courses-container', response.html);
                }
                loading = false;
            },
            error: () => {
                loading = false;
            }
        });
    }

    setupTabLoading() {
        document.querySelectorAll('[data-tab-load]').forEach(tab => {
            tab.addEventListener('click', (e) => {
                e.preventDefault();
                const url = tab.getAttribute('data-tab-load');
                this.loadTabContent(url, tab);
            });
        });
    }

    loadTabContent(url, tab) {
        this.utils.makeRequest(url, {}, 'GET', {
            success: (response) => {
                document.getElementById('tab-content').innerHTML = response.html;
                // Update active tab
                document.querySelectorAll('.nav-link').forEach(t => t.classList.remove('active'));
                tab.classList.add('active');
            }
        });
    }

    // Notifications system
    setupNotifications() {
        // Check for new notifications periodically
        setInterval(() => this.checkNotifications(), 30000); // Every 30 seconds
    }

    checkNotifications() {
        this.utils.makeRequest('/notifications/ajax/', {}, 'GET', {
            success: (response) => {
                this.updateNotificationBadge(response.count);
                if (response.notifications.length > 0) {
                    this.showNewNotifications(response.notifications);
                }
            }
        });
    }

    updateNotificationBadge(count) {
        const badge = document.getElementById('notification-badge');
        if (badge) {
            badge.textContent = count;
            badge.style.display = count > 0 ? 'inline-block' : 'none';
        }
    }

    showNewNotifications(notifications) {
        notifications.forEach(notification => {
            this.utils.showNotification(notification.message, 'info');
        });
    }

    // Course interactions
    setupCourseInteractions() {
        // Course enrollment
        this.setupCourseEnrollment();
        
        // Assignment submissions
        this.setupAssignmentSubmissions();
        
        // Material downloads tracking
        this.setupMaterialTracking();
    }

    setupCourseEnrollment() {
        document.querySelectorAll('[data-enroll-course]').forEach(button => {
            button.addEventListener('click', (e) => {
                e.preventDefault();
                const courseCode = button.getAttribute('data-enroll-course');
                this.enrollInCourse(courseCode, button);
            });
        });
    }

    enrollInCourse(courseCode, button) {
        this.utils.makeRequest(`/access/ajax/${courseCode}/`, {}, 'POST', {
            success: (response) => {
                this.utils.showNotification('Successfully enrolled in course', 'success');
                button.textContent = 'Enter Course';
                button.removeAttribute('data-enroll-course');
                button.setAttribute('href', `/my/${courseCode}/`);
            }
        });
    }

    setupAssignmentSubmissions() {
        const submissionForms = document.querySelectorAll('form[action*="addSubmission"]');
        submissionForms.forEach(form => {
            form.addEventListener('submit', (e) => {
                e.preventDefault();
                this.submitAssignment(form);
            });
        });
    }

    submitAssignment(form) {
        const formData = new FormData(form);
        const url = form.getAttribute('action') + 'ajax/';
        
        this.utils.makeRequest(url, formData, 'POST', {
            contentType: false,
            processData: false,
            success: (response) => {
                this.utils.showNotification('Assignment submitted successfully', 'success');
                this.updateSubmissionStatus(response.submission);
            }
        });
    }

    updateSubmissionStatus(submission) {
        // Update UI to show submission status
        const statusElement = document.querySelector('.submission-status');
        if (statusElement) {
            statusElement.textContent = `Status: ${submission.status}`;
            statusElement.className = `submission-status text-${submission.status === 'Submitted' ? 'success' : 'warning'}`;
        }
    }

    setupMaterialTracking() {
        document.querySelectorAll('a[href*="/media/materials/"]').forEach(link => {
            link.addEventListener('click', () => {
                const materialId = link.getAttribute('data-material-id');
                if (materialId) {
                    this.trackMaterialDownload(materialId);
                }
            });
        });
    }

    trackMaterialDownload(materialId) {
        this.utils.makeRequest(`/material/track/${materialId}/`, {}, 'POST', {
            success: (response) => {
                console.log('Material download tracked');
            }
        });
    }
}

// Initialize LMS AJAX functionality
const lmsAjaxFunctionality = new LMSAjaxFunctionality();

// Export for use in other files
if (typeof module !== 'undefined' && module.exports) {
    module.exports = lmsAjaxFunctionality;
}
