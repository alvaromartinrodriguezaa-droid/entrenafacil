// Main application controller
const app = {
    // Service worker registration
    registerServiceWorker() {
        if ('serviceWorker' in navigator) {
            navigator.serviceWorker.register('/service-worker.js')
                .then(registration => {
                    console.log('SW registered: ', registration);
                })
                .catch(registrationError => {
                    console.log('SW registration failed: ', registrationError);
                });
        }
    },

    // PWA installation prompt
    installPrompt: null,

    init() {
        this.registerServiceWorker();
        this.setupInstallPrompt();
        this.setupOfflineIndicator();
        this.setupNavigationHandlers();
    },

    setupInstallPrompt() {
        // Listen for the beforeinstallprompt event
        window.addEventListener('beforeinstallprompt', (e) => {
            e.preventDefault();
            this.installPrompt = e;
            this.showInstallButton();
        });

        // Handle install button click
        const installBtn = document.getElementById('installBtn');
        if (installBtn) {
            installBtn.addEventListener('click', () => {
                if (this.installPrompt) {
                    this.installPrompt.prompt();
                    this.installPrompt.userChoice.then((choiceResult) => {
                        if (choiceResult.outcome === 'accepted') {
                            console.log('PWA installed');
                            this.showToast('¡App instalada! Ya puedes usar EntrenaFácil desde tu pantalla de inicio.', 'success');
                        }
                        this.installPrompt = null;
                        this.hideInstallButton();
                    });
                }
            });
        }

        // iOS Safari detection and install instructions
        if (this.isIOS() && !this.isInStandaloneMode()) {
            setTimeout(() => {
                this.showIOSInstallInstructions();
            }, 3000);
        }

        // Check if already installed
        window.addEventListener('appinstalled', () => {
            console.log('PWA was installed');
            this.hideInstallButton();
            this.showToast('¡App instalada correctamente!', 'success');
        });
    },

    showInstallButton() {
        // Create install banner if not exists
        if (!document.getElementById('installBanner')) {
            const banner = document.createElement('div');
            banner.id = 'installBanner';
            banner.className = 'install-banner';
            banner.innerHTML = `
                <div class="install-banner-content">
                    <div class="install-banner-info">
                        <i class="fas fa-mobile-alt me-2"></i>
                        <span>¡Instala EntrenaFácil en tu móvil!</span>
                    </div>
                    <div class="install-banner-actions">
                        <button class="btn btn-sm btn-light" id="installBtn">
                            <i class="fas fa-download me-1"></i>Instalar
                        </button>
                        <button class="btn btn-sm btn-outline-light" id="dismissInstall">
                            <i class="fas fa-times"></i>
                        </button>
                    </div>
                </div>
            `;
            document.body.appendChild(banner);

            // Add dismiss functionality
            document.getElementById('dismissInstall').addEventListener('click', () => {
                this.hideInstallButton();
            });

            // Re-attach install event listener
            document.getElementById('installBtn').addEventListener('click', () => {
                if (this.installPrompt) {
                    this.installPrompt.prompt();
                    this.installPrompt.userChoice.then((choiceResult) => {
                        if (choiceResult.outcome === 'accepted') {
                            console.log('PWA installed');
                            this.showToast('¡App instalada! Ya puedes usar EntrenaFácil desde tu pantalla de inicio.', 'success');
                        }
                        this.installPrompt = null;
                        this.hideInstallButton();
                    });
                }
            });
        }
        
        setTimeout(() => {
            document.getElementById('installBanner').classList.add('show');
        }, 1000);
    },

    hideInstallButton() {
        const banner = document.getElementById('installBanner');
        if (banner) {
            banner.classList.remove('show');
            setTimeout(() => {
                banner.remove();
            }, 300);
        }
    },

    isIOS() {
        return /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
    },

    isInStandaloneMode() {
        return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone;
    },

    showIOSInstallInstructions() {
        if (localStorage.getItem('iosInstallDismissed')) return;
        
        const modal = document.createElement('div');
        modal.className = 'modal fade';
        modal.id = 'iosInstallModal';
        modal.innerHTML = `
            <div class="modal-dialog modal-dialog-centered">
                <div class="modal-content">
                    <div class="modal-header">
                        <h5 class="modal-title">
                            <i class="fab fa-apple me-2"></i>Instalar en iOS
                        </h5>
                        <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                    </div>
                    <div class="modal-body text-center">
                        <p>Para instalar EntrenaFácil en tu iPhone o iPad:</p>
                        <div class="ios-install-steps">
                            <div class="step">
                                <i class="fas fa-share fa-2x text-primary mb-2"></i>
                                <p>1. Toca el botón <strong>Compartir</strong></p>
                            </div>
                            <div class="step">
                                <i class="fas fa-plus-square fa-2x text-success mb-2"></i>
                                <p>2. Selecciona <strong>"Añadir a pantalla de inicio"</strong></p>
                            </div>
                            <div class="step">
                                <i class="fas fa-check fa-2x text-info mb-2"></i>
                                <p>3. Confirma con <strong>"Añadir"</strong></p>
                            </div>
                        </div>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-outline-secondary" id="dontShowAgain">
                            No mostrar de nuevo
                        </button>
                        <button type="button" class="btn btn-primary" data-bs-dismiss="modal">
                            Entendido
                        </button>
                    </div>
                </div>
            </div>
        `;
        
        document.body.appendChild(modal);
        const bootstrapModal = new bootstrap.Modal(modal);
        bootstrapModal.show();

        document.getElementById('dontShowAgain').addEventListener('click', () => {
            localStorage.setItem('iosInstallDismissed', 'true');
            bootstrapModal.hide();
        });

        modal.addEventListener('hidden.bs.modal', () => {
            modal.remove();
        });
    },

    setupOfflineIndicator() {
        const offlineIndicator = document.createElement('div');
        offlineIndicator.className = 'offline-indicator';
        offlineIndicator.innerHTML = '<i class="fas fa-wifi me-2"></i>Sin conexión - Funcionando en modo offline';
        document.body.appendChild(offlineIndicator);

        // Listen for online/offline events
        window.addEventListener('online', () => {
            offlineIndicator.classList.remove('show');
        });

        window.addEventListener('offline', () => {
            offlineIndicator.classList.add('show');
        });

        // Check initial state
        if (!navigator.onLine) {
            offlineIndicator.classList.add('show');
        }
    },

    setupNavigationHandlers() {
        // Handle navigation for SPA-like behavior
        const navLinks = document.querySelectorAll('.nav-link');
        navLinks.forEach(link => {
            link.addEventListener('click', (e) => {
                // Remove active class from all links
                navLinks.forEach(l => l.classList.remove('active'));
                // Add active class to clicked link
                e.target.classList.add('active');
            });
        });
    },

    // Utility functions
    formatTime(seconds) {
        const hrs = Math.floor(seconds / 3600);
        const mins = Math.floor((seconds % 3600) / 60);
        const secs = seconds % 60;
        
        if (hrs > 0) {
            return `${hrs}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
        }
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    },

    formatDate(date) {
        return new Date(date).toLocaleDateString('es-ES', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    },

    formatDateShort(date) {
        return new Date(date).toLocaleDateString('es-ES', {
            month: 'short',
            day: 'numeric'
        });
    },

    showToast(message, type = 'success') {
        // Create toast notification
        const toastContainer = document.getElementById('toast-container') || this.createToastContainer();
        
        const toast = document.createElement('div');
        toast.className = `toast align-items-center text-white bg-${type} border-0`;
        toast.setAttribute('role', 'alert');
        toast.innerHTML = `
            <div class="d-flex">
                <div class="toast-body">
                    ${message}
                </div>
                <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button>
            </div>
        `;
        
        toastContainer.appendChild(toast);
        
        const bsToast = new bootstrap.Toast(toast);
        bsToast.show();
        
        // Remove toast after it's hidden
        toast.addEventListener('hidden.bs.toast', () => {
            toast.remove();
        });
    },

    createToastContainer() {
        const container = document.createElement('div');
        container.id = 'toast-container';
        container.className = 'toast-container position-fixed top-0 end-0 p-3';
        container.style.zIndex = '1055';
        document.body.appendChild(container);
        return container;
    },

    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    },

    confirmAction(message, callback) {
        if (confirm(message)) {
            callback();
        }
    },

    // Loading states
    showLoading(element) {
        const original = element.innerHTML;
        element.innerHTML = '<span class="loading-spinner"></span> Cargando...';
        element.disabled = true;
        element.dataset.originalContent = original;
    },

    hideLoading(element) {
        element.innerHTML = element.dataset.originalContent;
        element.disabled = false;
        delete element.dataset.originalContent;
    }
};

// Global error handler
window.addEventListener('error', (e) => {
    console.error('Global error:', e.error);
    app.showToast('Ha ocurrido un error inesperado', 'danger');
});

// Unhandled promise rejection handler
window.addEventListener('unhandledrejection', (e) => {
    console.error('Unhandled promise rejection:', e.reason);
    app.showToast('Error de conexión o procesamiento', 'warning');
});

// Keyboard shortcuts
document.addEventListener('keydown', (e) => {
    // Ctrl/Cmd + S to save (prevent default and show save toast)
    if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        app.showToast('Datos guardados automáticamente', 'info');
    }
});

// Initialize app when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => app.init());
} else {
    app.init();
}
