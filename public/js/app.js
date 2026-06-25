const App = {
  init() {
    this.renderHeaderState();
    this.injectAuthModal();
    this.setupEventListeners();
    this.updateCartBadge();
    this.renderFooter();
  },

  // Update navbar login/profile dropdown based on user auth status
  renderHeaderState() {
    const navLinks = document.getElementById('navbar-nav-links');
    if (!navLinks) return;

    if (API.isAuthenticated()) {
      const user = API.getUser();
      const isAdmin = API.isAdmin();
      navLinks.innerHTML = `
        <a href="/" class="nav-link">Home</a>
        <a href="/cart" class="nav-link cart-icon-wrapper">
          Cart
          <span class="cart-badge" id="nav-cart-badge">0</span>
        </a>
        <div class="user-menu">
          <button class="user-menu-btn" id="user-menu-btn">
            <span class="user-avatar" style="background:var(--primary-color);color:white;width:28px;height:28px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:12px;">
              ${user?.full_name ? user.full_name.charAt(0).toUpperCase() : 'U'}
            </span>
            <span style="font-weight:600;font-size:14px;color:var(--secondary-color);">${user?.full_name?.split(' ')[0] || 'Account'}</span>
          </button>
          <div class="user-dropdown" id="user-dropdown-menu">
            <a href="/profile">My Profile</a>
            ${isAdmin ? '<a href="/admin-panel" style="font-weight:600;color:var(--primary-color);">Admin Panel</a>' : ''}
            <button id="logout-btn">Logout</button>
          </div>
        </div>
      `;

      // Set up dropdown toggle
      const dropdownBtn = document.getElementById('user-menu-btn');
      const dropdownMenu = document.getElementById('user-dropdown-menu');
      if (dropdownBtn && dropdownMenu) {
        dropdownBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          dropdownMenu.classList.toggle('show');
        });
      }

      // Logout handler
      const logoutBtn = document.getElementById('logout-btn');
      if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
          API.logout();
        });
      }
    } else {
      navLinks.innerHTML = `
        <a href="/" class="nav-link">Home</a>
        <a href="/cart" class="nav-link cart-icon-wrapper">
          Cart
          <span class="cart-badge" id="nav-cart-badge">0</span>
        </a>
        <button class="secondary-btn" id="login-nav-btn" style="padding:6px 16px;font-size:14px;">Login</button>
        <button class="primary-btn" id="register-nav-btn" style="padding:6px 16px;font-size:14px;">Register</button>
      `;

      const loginNavBtn = document.getElementById('login-nav-btn');
      const registerNavBtn = document.getElementById('register-nav-btn');
      if (loginNavBtn) loginNavBtn.addEventListener('click', () => this.showAuthModal('login'));
      if (registerNavBtn) registerNavBtn.addEventListener('click', () => this.showAuthModal('register'));
    }
  },

  // Setup generic listeners (dropdown clickaway, global search)
  setupEventListeners() {
    // Clickaway dropdown closer
    document.addEventListener('click', () => {
      const dropdownMenu = document.getElementById('user-dropdown-menu');
      if (dropdownMenu) dropdownMenu.classList.remove('show');
    });

    // Global Search Submission
    const searchForm = document.getElementById('global-search-form');
    const searchInput = document.getElementById('global-search-input');
    if (searchForm && searchInput) {
      // Pre-fill search from URL
      const params = new URLSearchParams(window.location.search);
      if (params.has('search')) {
        searchInput.value = params.get('search');
      }

      searchForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const query = searchInput.value.trim();
        window.location.href = `/?search=${encodeURIComponent(query)}`;
      });
    }
  },

  // Update quantity badge in header
  async updateCartBadge() {
    const badge = document.getElementById('nav-cart-badge');
    if (!badge) return;

    if (!API.isAuthenticated()) {
      badge.textContent = '0';
      badge.style.display = 'none';
      return;
    }

    try {
      const data = await API.get('/cart');
      const count = data.cart_items.reduce((total, item) => total + item.quantity, 0);
      badge.textContent = count;
      badge.style.display = count > 0 ? 'flex' : 'none';
    } catch (err) {
      badge.textContent = '0';
      badge.style.display = 'none';
    }
  },

  // Inject Login / Registration Dynamic Modal Overlay into DOM
  injectAuthModal() {
    if (document.getElementById('auth-modal-overlay')) return;

    const overlay = document.createElement('div');
    overlay.id = 'auth-modal-overlay';
    overlay.className = 'modal-overlay';
    overlay.innerHTML = `
      <div class="modal-container" style="max-width:400px;">
        <div class="modal-header">
          <h3 class="modal-title" id="auth-modal-title">Sign In</h3>
          <button class="modal-close-btn" id="auth-modal-close">&times;</button>
        </div>
        <div class="modal-body">
          <!-- Login Form -->
          <form id="login-modal-form">
            <div class="form-group">
              <label for="login-email">Email Address</label>
              <input type="email" id="login-email" class="form-control" placeholder="name@example.com" required>
            </div>
            <div class="form-group">
              <label for="login-password">Password</label>
              <input type="password" id="login-password" class="form-control" placeholder="••••••••" required>
            </div>
            <div class="error-message" id="login-error-msg" style="margin-bottom:16px;"></div>
            <button type="submit" class="primary-btn" style="width:100%;">Sign In</button>
            <p style="text-align:center;margin-top:16px;font-size:14px;color:var(--text-muted);">
              New to Shop? <a href="#" id="switch-to-register" style="color:var(--primary-color);font-weight:600;">Create account</a>
            </p>
          </form>

          <!-- Register Form -->
          <form id="register-modal-form" style="display:none;">
            <div class="form-group">
              <label for="register-name">Full Name</label>
              <input type="text" id="register-name" class="form-control" placeholder="John Doe" required>
            </div>
            <div class="form-group">
              <label for="register-email">Email Address</label>
              <input type="email" id="register-email" class="form-control" placeholder="name@example.com" required>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label for="register-password">Password</label>
                <input type="password" id="register-password" class="form-control" placeholder="••••••••" required>
              </div>
              <div class="form-group">
                <label for="register-phone">Phone (Optional)</label>
                <input type="text" id="register-phone" class="form-control" placeholder="123-456-7890">
              </div>
            </div>
            <div class="form-group">
              <label for="register-address">Shipping Address (Optional)</label>
              <textarea id="register-address" class="form-control" placeholder="Street, City, Zip Code" rows="2"></textarea>
            </div>
            <div class="error-message" id="register-error-msg" style="margin-bottom:16px;"></div>
            <button type="submit" class="primary-btn" style="width:100%;">Create Account</button>
            <p style="text-align:center;margin-top:16px;font-size:14px;color:var(--text-muted);">
              Already have an account? <a href="#" id="switch-to-login" style="color:var(--primary-color);font-weight:600;">Sign In</a>
            </p>
          </form>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);

    // Form switches
    document.getElementById('switch-to-register').addEventListener('click', (e) => {
      e.preventDefault();
      this.toggleAuthForm('register');
    });
    document.getElementById('switch-to-login').addEventListener('click', (e) => {
      e.preventDefault();
      this.toggleAuthForm('login');
    });

    // Close button
    document.getElementById('auth-modal-close').addEventListener('click', () => {
      this.closeAuthModal();
    });

    // Overlay click closer
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) this.closeAuthModal();
    });

    // Submit actions
    document.getElementById('login-modal-form').addEventListener('submit', (e) => this.handleLogin(e));
    document.getElementById('register-modal-form').addEventListener('submit', (e) => this.handleRegister(e));
  },

  showAuthModal(type = 'login') {
    const overlay = document.getElementById('auth-modal-overlay');
    if (!overlay) return;
    this.toggleAuthForm(type);
    overlay.classList.add('show');
  },

  closeAuthModal() {
    const overlay = document.getElementById('auth-modal-overlay');
    if (overlay) overlay.classList.remove('show');
  },

  toggleAuthForm(type) {
    const loginForm = document.getElementById('login-modal-form');
    const registerForm = document.getElementById('register-modal-form');
    const title = document.getElementById('auth-modal-title');
    
    if (type === 'login') {
      loginForm.style.display = 'block';
      registerForm.style.display = 'none';
      title.textContent = 'Sign In';
    } else {
      loginForm.style.display = 'none';
      registerForm.style.display = 'block';
      title.textContent = 'Create Account';
    }
  },

  async handleLogin(e) {
    e.preventDefault();
    const email = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value;
    const errorMsg = document.getElementById('login-error-msg');

    errorMsg.style.display = 'none';

    try {
      await API.login(email, password);
      API.showToast('Login successful!');
      this.closeAuthModal();
      this.renderHeaderState();
      this.updateCartBadge();
      
      // Reload current page if it relies on user context (e.g. details, cart)
      if (window.location.pathname !== '/') {
        window.location.reload();
      }
    } catch (err) {
      errorMsg.textContent = err.message;
      errorMsg.style.display = 'block';
    }
  },

  async handleRegister(e) {
    e.preventDefault();
    const name = document.getElementById('register-name').value.trim();
    const email = document.getElementById('register-email').value.trim();
    const password = document.getElementById('register-password').value;
    const phone = document.getElementById('register-phone').value.trim();
    const address = document.getElementById('register-address').value.trim();
    const errorMsg = document.getElementById('register-error-msg');

    errorMsg.style.display = 'none';

    try {
      await API.register(name, email, password, phone, address);
      API.showToast('Registration successful! Welcome.');
      this.closeAuthModal();
      this.renderHeaderState();
      this.updateCartBadge();
      
      if (window.location.pathname !== '/') {
        window.location.reload();
      }
    } catch (err) {
      errorMsg.textContent = err.message;
      errorMsg.style.display = 'block';
    }
  },

  renderFooter() {
    if (document.getElementById('site-footer')) return;
    
    const footer = document.createElement('footer');
    footer.id = 'site-footer';
    footer.style.background = 'var(--secondary-color)';
    footer.style.color = 'rgba(255,255,255,0.7)';
    footer.style.padding = '32px 0';
    footer.style.marginTop = '64px';
    footer.style.borderTop = '1px solid var(--border-color)';
    footer.innerHTML = `
      <div class="container" style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:24px;font-size:14px;">
        <div>
          <span style="font-size:18px;font-weight:800;color:white;display:block;margin-bottom:12px;">ShopSphere</span>
          <span>Your curated marketplace for premium electronics, fashion, and home goods.</span>
        </div>
        <div style="display:flex;gap:48px;">
          <div>
            <strong style="color:white;display:block;margin-bottom:8px;">Customer Care</strong>
            <span style="display:block;margin-bottom:6px;">Help Center</span>
            <span style="display:block;margin-bottom:6px;">Returns & Exchange</span>
            <span style="display:block;">Shipping Info</span>
          </div>
          <div>
            <strong style="color:white;display:block;margin-bottom:8px;">Legal</strong>
            <span style="display:block;margin-bottom:6px;">Privacy Policy</span>
            <span style="display:block;">Terms of Service</span>
          </div>
        </div>
      </div>
      <div class="container" style="margin-top:24px;padding-top:16px;border-top:1px solid rgba(255,255,255,0.1);text-align:center;font-size:12px;">
        © 2026 ShopSphere E-Commerce. All rights reserved. Built with Django & Vanilla JS.
      </div>
    `;
    document.body.appendChild(footer);
  }
};

// Initialize App when DOM is loaded
document.addEventListener('DOMContentLoaded', () => App.init());
