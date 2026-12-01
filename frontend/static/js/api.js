// =========================================================
// Smart Kirana Billing System - API Service Client
// =========================================================

const API_BASE = '/api';

const api = {
  // Token Management
  getToken() {
    return localStorage.getItem('kirana_token');
  },
  setToken(token) {
    localStorage.setItem('kirana_token', token);
  },
  removeToken() {
    localStorage.removeItem('kirana_token');
    localStorage.removeItem('kirana_user');
  },
  getUser() {
    try {
      const u = localStorage.getItem('kirana_user');
      return u ? JSON.parse(u) : null;
    } catch (e) {
      return null;
    }
  },
  setUser(user) {
    localStorage.setItem('kirana_user', JSON.stringify(user));
  },

  // Base Request Method
  async request(endpoint, options = {}) {
    const url = `${API_BASE}${endpoint}`;
    const headers = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    const token = this.getToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    try {
      const response = await fetch(url, {
        ...options,
        headers,
      });

      const data = await response.json().catch(() => ({}));

      if (response.status === 401) {
        this.removeToken();
        if (!window.location.hash.includes('login')) {
          window.location.hash = '#/login';
        }
      }

      if (!response.ok) {
        throw new Error(data.message || `Request failed with status ${response.status}`);
      }

      return data;
    } catch (error) {
      console.error(`[API Error] ${endpoint}:`, error);
      throw error;
    }
  },

  // Audio Synth Beep Sound for Barcode Scanner and Billing
  playBeep(type = 'success') {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      const ctx = new AudioContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.connect(gain);
      gain.connect(ctx.destination);

      if (type === 'success') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(1400, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(1800, ctx.currentTime + 0.08);
        gain.gain.setValueAtTime(0.2, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.12);
        osc.start();
        osc.stop(ctx.currentTime + 0.12);
      } else if (type === 'bill') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(800, ctx.currentTime);
        osc.frequency.setValueAtTime(1200, ctx.currentTime + 0.1);
        gain.gain.setValueAtTime(0.25, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.25);
        osc.start();
        osc.stop(ctx.currentTime + 0.25);
      } else {
        // error beep
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(300, ctx.currentTime);
        gain.gain.setValueAtTime(0.3, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.2);
        osc.start();
        osc.stop(ctx.currentTime + 0.2);
      }
    } catch (e) {
      // Audio might be blocked by browser autoplay policy until user gesture
    }
  },

  // Auth Endpoints
  auth: {
    login(username, password) {
      return api.request('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      });
    },
    me() {
      return api.request('/auth/me');
    },
    changePassword(currentPassword, newPassword) {
      return api.request('/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ current_password: currentPassword, new_password: newPassword }),
      });
    },
  },

  // Dashboard Endpoints
  dashboard: {
    getStats() {
      return api.request('/dashboard/stats');
    },
    getCharts() {
      return api.request('/dashboard/charts');
    },
    getRecentBills() {
      return api.request('/dashboard/recent-bills');
    },
    getLowStock() {
      return api.request('/dashboard/low-stock');
    },
  },

  // Products Endpoints
  products: {
    list(params = {}) {
      const q = new URLSearchParams(params).toString();
      return api.request(`/products?${q}`);
    },
    getById(id) {
      return api.request(`/products/${id}`);
    },
    getByBarcode(barcode) {
      return api.request(`/products/barcode/${encodeURIComponent(barcode)}`);
    },
    generateBarcode() {
      return api.request('/products/generate-barcode');
    },
    create(data) {
      return api.request('/products', {
        method: 'POST',
        body: JSON.stringify(data),
      });
    },
    update(id, data) {
      return api.request(`/products/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      });
    },
    delete(id) {
      return api.request(`/products/${id}`, {
        method: 'DELETE',
      });
    },
    getCategories() {
      return api.request('/categories');
    },
    createCategory(data) {
      return api.request('/categories', {
        method: 'POST',
        body: JSON.stringify(data),
      });
    },
  },

  // POS Billing Endpoints
  billing: {
    checkout(data) {
      return api.request('/pos/checkout', {
        method: 'POST',
        body: JSON.stringify(data),
      });
    },
    listBills(params = {}) {
      const q = new URLSearchParams(params).toString();
      return api.request(`/bills?${q}`);
    },
    getBill(invoiceNumber) {
      return api.request(`/bills/${encodeURIComponent(invoiceNumber)}`);
    },
  },

  // Inventory Endpoints
  inventory: {
    getOverview() {
      return api.request('/inventory/overview');
    },
    adjustStock(data) {
      return api.request('/inventory/adjust', {
        method: 'POST',
        body: JSON.stringify(data),
      });
    },
    getHistory(params = {}) {
      const q = new URLSearchParams(params).toString();
      return api.request(`/inventory/history?${q}`);
    },
  },

  // Customer Endpoints
  customers: {
    list(params = {}) {
      const q = new URLSearchParams(params).toString();
      return api.request(`/customers?${q}`);
    },
    getById(id) {
      return api.request(`/customers/${id}`);
    },
    create(data) {
      return api.request('/customers', {
        method: 'POST',
        body: JSON.stringify(data),
      });
    },
    update(id, data) {
      return api.request(`/customers/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      });
    },
    getHistory(id) {
      return api.request(`/customers/${id}/history`);
    },
  },

  // Reports Endpoints
  reports: {
    getSales(params = {}) {
      const q = new URLSearchParams(params).toString();
      return api.request(`/reports/sales?${q}`);
    },
    getExportUrl(type = 'sales') {
      const token = api.getToken();
      return `/api/reports/export-csv?type=${type}&token=${encodeURIComponent(token)}`;
    },
  },

  // Settings Endpoints
  settings: {
    get() {
      return api.request('/settings');
    },
    update(data) {
      return api.request('/settings', {
        method: 'PUT',
        body: JSON.stringify(data),
      });
    },
    getDbStatus() {
      return api.request('/settings/db-status');
    },
    resetDemo() {
      return api.request('/settings/reset-demo', {
        method: 'POST',
      });
    },
  },
};

window.kiranaApi = api;
