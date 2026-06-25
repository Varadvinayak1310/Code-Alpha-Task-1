const API_BASE = '/api';

const API = {
  // Token management
  getToken() {
    return localStorage.getItem('jwt_token');
  },
  
  setToken(token) {
    if (token) {
      localStorage.setItem('jwt_token', token);
    } else {
      localStorage.removeItem('jwt_token');
    }
  },

  getUser() {
    const userStr = localStorage.getItem('user_details');
    try {
      return userStr ? JSON.parse(userStr) : null;
    } catch {
      return null;
    }
  },

  setUser(user) {
    if (user) {
      localStorage.setItem('user_details', JSON.stringify(user));
    } else {
      localStorage.removeItem('user_details');
    }
  },

  isAuthenticated() {
    return !!this.getToken();
  },

  isAdmin() {
    const user = this.getUser();
    return user && user.role === 'admin';
  },

  // Base HTTP Request Wrapper
  async request(endpoint, options = {}) {
    const url = `${API_BASE}${endpoint}`;
    
    // Setup default headers
    const headers = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    // Attach JWT if authenticated
    const token = this.getToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const config = {
      ...options,
      headers,
    };

    try {
      const response = await fetch(url, config);
      const data = await response.json();

      if (!response.ok) {
        // If unauthorized, clear invalid tokens
        if (response.status === 401) {
          this.setToken(null);
          this.setUser(null);
        }
        throw new Error(data.error || 'Something went wrong');
      }

      return data;
    } catch (error) {
      console.error(`API Error on ${endpoint}:`, error);
      throw error;
    }
  },

  // HTTP Method Shortcuts
  async get(endpoint) {
    return this.request(endpoint, { method: 'GET' });
  },

  async post(endpoint, data) {
    return this.request(endpoint, {
      method: 'POST',
      body: JSON.stringify(data)
    });
  },

  async put(endpoint, data) {
    return this.request(endpoint, {
      method: 'PUT',
      body: JSON.stringify(data)
    });
  },

  async delete(endpoint, data = null) {
    return this.request(endpoint, {
      method: 'DELETE',
      body: data ? JSON.stringify(data) : undefined
    });
  },

  // Auth Operations
  async register(fullName, email, password, phone = '', address = '') {
    const res = await this.post('/register', {
      full_name: fullName,
      email,
      password,
      phone,
      address
    });
    this.setToken(res.token);
    this.setUser(res.user);
    return res;
  },

  async login(email, password) {
    const res = await this.post('/login', { email, password });
    this.setToken(res.token);
    this.setUser(res.user);
    return res;
  },

  async logout() {
    try {
      await this.post('/logout');
    } catch (err) {
      // Ignored since we clear locally anyway
    }
    this.setToken(null);
    this.setUser(null);
    window.location.href = '/';
  },

  async getProfile() {
    return this.get('/profile');
  },

  async updateProfile(profileData) {
    const res = await this.put('/profile', profileData);
    this.setUser(res.user);
    return res;
  },

  // Toast Notifications
  showToast(message, type = 'success') {
    let container = document.getElementById('toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      container.className = 'toast-container';
      document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
      <span>${message}</span>
      <button class="toast-close" style="background:transparent;border:none;color:inherit;cursor:pointer;font-weight:700;">&times;</button>
    `;

    container.appendChild(toast);

    const removeToast = () => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(10px)';
      setTimeout(() => toast.remove(), 300);
    };

    // Close on button click
    toast.querySelector('.toast-close').addEventListener('click', removeToast);

    // Auto remove
    setTimeout(removeToast, 4000);
  }
};
