const Admin = {
  selectedOrderId: null,

  init() {
    this.checkAdminPrivileges();
  },

  checkAdminPrivileges() {
    if (!API.isAuthenticated() || !API.isAdmin()) {
      API.showToast('Access denied. Administrator credentials required.', 'error');
      window.location.href = '/';
      return;
    }

    this.setupTabs();
    this.loadProducts();
    this.loadOrders();
    this.loadUsers();
    this.setupEventListeners();
  },

  setupTabs() {
    const tabs = document.querySelectorAll('.sidebar-tab');
    tabs.forEach(tab => {
      tab.addEventListener('click', () => {
        tabs.forEach(t => t.classList.remove('active'));
        tab.classList.add('active');

        const target = tab.dataset.target;
        document.querySelectorAll('.tab-pane').forEach(pane => {
          if (pane.id === target) pane.classList.add('active');
          else pane.classList.remove('active');
        });
      });
    });
  },

  setupEventListeners() {
    // Add product trigger
    const addBtn = document.getElementById('add-product-modal-trigger');
    if (addBtn) {
      addBtn.addEventListener('click', () => this.openProductModal());
    }

    // Modal closers
    const modalProduct = document.getElementById('product-form-modal');
    const modalOrder = document.getElementById('admin-order-modal');

    document.getElementById('product-modal-close').addEventListener('click', () => modalProduct.classList.remove('show'));
    document.getElementById('product-modal-cancel').addEventListener('click', () => modalProduct.classList.remove('show'));
    
    document.getElementById('admin-order-close').addEventListener('click', () => modalOrder.classList.remove('show'));
    document.getElementById('admin-order-cancel').addEventListener('click', () => modalOrder.classList.remove('show'));

    // Form Submit product CRUD
    const productForm = document.getElementById('product-crud-form');
    if (productForm) {
      productForm.addEventListener('submit', (e) => this.handleProductSubmit(e));
    }

    // Order status save
    const orderSaveBtn = document.getElementById('admin-order-save');
    if (orderSaveBtn) {
      orderSaveBtn.addEventListener('click', () => this.handleOrderStatusSave());
    }
  },

  // --- Product CRUD Operations ---

  async loadProducts() {
    const tableBody = document.getElementById('admin-products-table-body');
    if (!tableBody) return;

    try {
      const data = await API.get('/products');
      tableBody.innerHTML = '';

      data.products.forEach(p => {
        const row = document.createElement('tr');
        row.innerHTML = `
          <td>${p.id}</td>
          <td>
            <div style="width:40px;height:40px;border-radius:6px;overflow:hidden;background:#f1f5f9;">
              <img src="${p.image_url}" alt="${p.name}" style="width:100%;height:100%;object-fit:cover;">
            </div>
          </td>
          <td style="font-weight:600;max-width:200px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${p.name}</td>
          <td>${p.category}</td>
          <td style="font-weight:700;">$${p.price.toFixed(2)}</td>
          <td>${p.stock}</td>
          <td>
            <div style="display:flex;gap:8px;">
              <button class="secondary-btn edit-product-btn" data-id="${p.id}" style="padding:4px 8px;font-size:12px;border-radius:6px;">
                <i class="fa-solid fa-pen-to-square"></i> Edit
              </button>
              <button class="danger-btn delete-product-btn" data-id="${p.id}" style="padding:4px 8px;font-size:12px;border-radius:6px;">
                <i class="fa-solid fa-trash"></i> Delete
              </button>
            </div>
          </td>
        `;

        // Wire edit
        row.querySelector('.edit-product-btn').addEventListener('click', () => {
          this.openProductModal(p);
        });

        // Wire delete
        row.querySelector('.delete-product-btn').addEventListener('click', () => {
          this.handleProductDelete(p.id, p.name);
        });

        tableBody.appendChild(row);
      });
    } catch (err) {
      API.showToast('Could not load products database.', 'error');
    }
  },

  openProductModal(product = null) {
    const modal = document.getElementById('product-form-modal');
    const title = document.getElementById('product-modal-title');
    const form = document.getElementById('product-crud-form');
    
    form.reset();
    document.getElementById('crud-product-id').value = '';

    if (product) {
      // Edit Mode
      title.textContent = 'Edit Product';
      document.getElementById('crud-product-id').value = product.id;
      document.getElementById('crud-name').value = product.name;
      document.getElementById('crud-category').value = product.category;
      document.getElementById('crud-price').value = product.price;
      document.getElementById('crud-stock').value = product.stock;
      document.getElementById('crud-image').value = product.image_url === '/static/images/placeholder.jpg' ? '' : product.image_url;
      document.getElementById('crud-description').value = product.description;
    } else {
      // Add Mode
      title.textContent = 'Add New Product';
    }

    modal.classList.add('show');
  },

  async handleProductSubmit(e) {
    e.preventDefault();
    const modal = document.getElementById('product-form-modal');
    const submitBtn = document.getElementById('product-submit-btn');

    const productId = document.getElementById('crud-product-id').value;
    const name = document.getElementById('crud-name').value.trim();
    const category = document.getElementById('crud-category').value;
    const price = parseFloat(document.getElementById('crud-price').value);
    const stock = parseInt(document.getElementById('crud-stock').value);
    const image_url = document.getElementById('crud-image').value.trim();
    const description = document.getElementById('crud-description').value.trim();

    const productPayload = { name, category, price, stock, image_url, description };

    submitBtn.disabled = true;
    submitBtn.textContent = 'Saving Product...';

    try {
      if (productId) {
        // Update Product
        await API.put(`/products/${productId}`, productPayload);
        API.showToast('Product updated successfully!');
      } else {
        // Create Product
        await API.post('/products', productPayload);
        API.showToast('New product added successfully!');
      }
      
      modal.classList.remove('show');
      this.loadProducts(); // Reload Catalog
    } catch (err) {
      API.showToast(err.message || 'Product action failed.', 'error');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Save Product';
    }
  },

  async handleProductDelete(productId, productName) {
    if (!confirm(`Are you sure you want to delete "${productName}"? This action cannot be undone.`)) return;

    try {
      await API.delete(`/products/${productId}`);
      API.showToast('Product removed from database.');
      this.loadProducts();
    } catch (err) {
      API.showToast('Failed to delete product.', 'error');
    }
  },

  // --- Orders Manager ---

  async loadOrders() {
    const tableBody = document.getElementById('admin-orders-table-body');
    if (!tableBody) return;

    try {
      const data = await API.get('/admin/orders');
      tableBody.innerHTML = '';

      data.orders.forEach(o => {
        const row = document.createElement('tr');
        const orderDate = new Date(o.created_at).toLocaleDateString(undefined, {
          year: 'numeric', month: 'short', day: 'numeric',
          hour: '2-digit', minute: '2-digit'
        });

        let badgeClass = 'status-badge status-pending';
        if (o.order_status === 'Processing') badgeClass = 'status-badge status-processing';
        else if (o.order_status === 'Shipped') badgeClass = 'status-badge status-shipped';
        else if (o.order_status === 'Delivered') badgeClass = 'status-badge status-delivered';

        row.innerHTML = `
          <td style="font-weight:700;color:var(--primary-color);">#${o.id}</td>
          <td>${o.user_email}</td>
          <td style="font-weight:700;">$${o.total_amount.toFixed(2)}</td>
          <td><span class="${badgeClass}">${o.order_status}</span></td>
          <td>${orderDate}</td>
          <td>
            <button class="secondary-btn manage-order-btn" data-id="${o.id}" style="padding:4px 8px;font-size:12px;border-radius:6px;">
              <i class="fa-solid fa-list-check"></i> Manage
            </button>
          </td>
        `;

        row.querySelector('.manage-order-btn').addEventListener('click', () => {
          this.openOrderManageModal(o.id);
        });

        tableBody.appendChild(row);
      });
    } catch (err) {
      API.showToast('Could not load customer orders.', 'error');
    }
  },

  async openOrderManageModal(orderId) {
    this.selectedOrderId = orderId;
    const modal = document.getElementById('admin-order-modal');
    const modalBody = document.getElementById('admin-order-body');
    const modalTitle = document.getElementById('admin-order-title');

    modalTitle.textContent = `Manage Order #${orderId}`;
    modalBody.innerHTML = '<div class="loader-spinner"></div>';
    modal.classList.add('show');

    try {
      const data = await API.get(`/orders/${orderId}`);
      const order = data.order;

      let itemsHtml = '';
      order.items.forEach(item => {
        itemsHtml += `
          <div style="display:flex;justify-content:space-between;padding:6px 0;font-size:13px;border-bottom:1px solid var(--border-color);">
            <span>${item.name} x ${item.quantity}</span>
            <strong>$${(item.price * item.quantity).toFixed(2)}</strong>
          </div>
        `;
      });

      modalBody.innerHTML = `
        <div style="margin-bottom:16px;">
          <h4 style="font-size:13px;color:var(--text-muted);margin-bottom:4px;">Shipping Recipient</h4>
          <pre style="background:var(--bg-color);padding:10px;border-radius:6px;font-family:inherit;font-size:13px;border:1px solid var(--border-color);">${order.shipping_address}</pre>
        </div>

        <div style="margin-bottom:20px;">
          <h4 style="font-size:13px;color:var(--text-muted);margin-bottom:4px;">Items List</h4>
          ${itemsHtml}
          <div style="text-align:right;margin-top:10px;">
            <span>Grand Total: <strong>$${order.total_amount.toFixed(2)}</strong></span>
          </div>
        </div>

        <div class="form-group" style="margin-bottom:0;">
          <label for="admin-status-select" style="font-size:13px;color:var(--text-muted);">Change Shipping Status</label>
          <select id="admin-status-select" class="form-control" style="background:var(--bg-color);">
            <option value="Pending" ${order.order_status === 'Pending' ? 'selected' : ''}>Pending</option>
            <option value="Processing" ${order.order_status === 'Processing' ? 'selected' : ''}>Processing</option>
            <option value="Shipped" ${order.order_status === 'Shipped' ? 'selected' : ''}>Shipped</option>
            <option value="Delivered" ${order.order_status === 'Delivered' ? 'selected' : ''}>Delivered</option>
          </select>
        </div>
      `;

    } catch (err) {
      modalBody.innerHTML = `<p style="color:var(--danger-color);text-align:center;padding:16px;">Failed to fetch order information.</p>`;
    }
  },

  async handleOrderStatusSave() {
    const statusSelect = document.getElementById('admin-status-select');
    if (!statusSelect || !this.selectedOrderId) return;

    const modal = document.getElementById('admin-order-modal');
    const saveBtn = document.getElementById('admin-order-save');
    
    saveBtn.disabled = true;
    saveBtn.textContent = 'Updating...';

    const selectedStatus = statusSelect.value;

    try {
      await API.put(`/admin/orders/${this.selectedOrderId}/status`, { order_status: selectedStatus });
      API.showToast(`Order #${this.selectedOrderId} status updated to ${selectedStatus}`);
      modal.classList.remove('show');
      this.loadOrders(); // Refresh table
    } catch (err) {
      API.showToast(err.message || 'Status update failed.', 'error');
    } finally {
      saveBtn.disabled = false;
      saveBtn.textContent = 'Save Order Status';
    }
  },

  // --- Users Directory ---

  async loadUsers() {
    const tableBody = document.getElementById('admin-users-table-body');
    if (!tableBody) return;

    try {
      const data = await API.get('/admin/users');
      tableBody.innerHTML = '';

      data.users.forEach(u => {
        const row = document.createElement('tr');
        const joinDate = new Date(u.date_joined).toLocaleDateString();

        row.innerHTML = `
          <td>${u.id}</td>
          <td style="font-weight:600;">${u.full_name}</td>
          <td>${u.email}</td>
          <td>${u.phone || '<span style="color:var(--text-muted);">Not Provided</span>'}</td>
          <td>
            <span class="status-badge" style="font-weight:700;background:${u.is_staff ? '#fee2e2' : '#f1f5f9'};color:${u.is_staff ? '#b91c1c' : '#334155'};">
              ${u.is_staff ? 'Administrator' : 'Customer'}
            </span>
          </td>
          <td>${joinDate}</td>
        `;
        tableBody.appendChild(row);
      });
    } catch (err) {
      API.showToast('Could not load user records directory.', 'error');
    }
  }
};

// Initialize page
document.addEventListener('DOMContentLoaded', () => Admin.init());
