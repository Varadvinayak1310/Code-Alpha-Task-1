const Profile = {
  init() {
    this.checkAuthentication();
  },

  checkAuthentication() {
    if (!API.isAuthenticated()) {
      API.showToast('Please sign in to view your profile settings.', 'error');
      window.location.href = '/';
      return;
    }

    this.setupTabs();
    this.loadProfileData();
    this.loadOrders();
    this.setupEventListeners();
  },

  setupTabs() {
    const tabs = document.querySelectorAll('.sidebar-tab');
    tabs.forEach(tab => {
      tab.addEventListener('click', () => {
        // Toggle Active Tab class
        tabs.forEach(t => t.classList.remove('active'));
        tab.classList.add('active');

        // Toggle Active Pane class
        const target = tab.dataset.target;
        document.querySelectorAll('.tab-pane').forEach(pane => {
          if (pane.id === target) pane.classList.add('active');
          else pane.classList.remove('active');
        });
      });
    });
  },

  setupEventListeners() {
    // Form Submit update profile
    const form = document.getElementById('profile-update-form');
    if (form) {
      form.addEventListener('submit', (e) => this.handleProfileUpdate(e));
    }

    // Modal close actions
    const modal = document.getElementById('order-details-modal');
    const closeBtn = document.getElementById('order-modal-close');
    const okBtn = document.getElementById('order-modal-ok');

    if (modal && closeBtn && okBtn) {
      const closeModal = () => modal.classList.remove('show');
      closeBtn.addEventListener('click', closeModal);
      okBtn.addEventListener('click', closeModal);
      modal.addEventListener('click', (e) => {
        if (e.target === modal) closeModal();
      });
    }
  },

  loadProfileData() {
    const user = API.getUser();
    if (!user) return;

    document.getElementById('profile-name').value = user.full_name || '';
    document.getElementById('profile-email').value = user.email || '';
    document.getElementById('profile-phone').value = user.phone || '';
    document.getElementById('profile-address').value = user.address || '';
  },

  async handleProfileUpdate(e) {
    e.preventDefault();
    const saveBtn = document.getElementById('update-profile-btn');
    saveBtn.disabled = true;
    saveBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Saving...';

    const full_name = document.getElementById('profile-name').value.trim();
    const phone = document.getElementById('profile-phone').value.trim();
    const address = document.getElementById('profile-address').value.trim();

    try {
      await API.updateProfile({ full_name, phone, address });
      API.showToast('Profile settings updated successfully!');
      App.renderHeaderState(); // Refresh top right corner avatar initials if needed
    } catch (err) {
      API.showToast(err.message || 'Could not update profile details.', 'error');
    } finally {
      saveBtn.disabled = false;
      saveBtn.innerHTML = '<i class="fa-solid fa-circle-check"></i> Save Profile Details';
    }
  },

  async loadOrders() {
    const tableBody = document.getElementById('orders-table-body');
    const emptyState = document.getElementById('orders-empty-state');
    const tableContainer = document.querySelector('.table-responsive');

    if (!tableBody) return;

    try {
      const data = await API.get('/orders');
      const orders = data.orders;

      if (!orders || orders.length === 0) {
        tableContainer.style.display = 'none';
        emptyState.style.display = 'block';
        return;
      }

      tableContainer.style.display = 'block';
      emptyState.style.display = 'none';

      tableBody.innerHTML = '';
      orders.forEach(o => {
        const row = document.createElement('tr');
        
        // Date parsing helper
        const orderDate = new Date(o.created_at).toLocaleDateString(undefined, {
          year: 'numeric', month: 'short', day: 'numeric',
          hour: '2-digit', minute: '2-digit'
        });

        // Status Badge Style selector
        let badgeClass = 'status-badge status-pending';
        if (o.order_status === 'Processing') badgeClass = 'status-badge status-processing';
        else if (o.order_status === 'Shipped') badgeClass = 'status-badge status-shipped';
        else if (o.order_status === 'Delivered') badgeClass = 'status-badge status-delivered';

        row.innerHTML = `
          <td style="font-weight:700;color:var(--primary-color);">#${o.id}</td>
          <td>${orderDate}</td>
          <td style="font-weight:700;">$${o.total_amount.toFixed(2)}</td>
          <td><span class="${badgeClass}">${o.order_status}</span></td>
          <td>
            <button class="secondary-btn view-order-details-btn" data-id="${o.id}" style="padding:4px 10px;font-size:12px;border-radius:6px;">
              <i class="fa-solid fa-eye"></i> View Details
            </button>
          </td>
        `;

        row.querySelector('.view-order-details-btn').addEventListener('click', () => {
          this.viewOrderDetails(o.id);
        });

        tableBody.appendChild(row);
      });

    } catch (err) {
      API.showToast('Could not load order history records.', 'error');
    }
  },

  async viewOrderDetails(orderId) {
    const modal = document.getElementById('order-details-modal');
    const modalBody = document.getElementById('order-modal-body');
    const modalTitle = document.getElementById('order-modal-title');

    if (!modal || !modalBody) return;

    modalTitle.textContent = `Order Details #${orderId}`;
    modalBody.innerHTML = '<div class="loader-spinner"></div>';
    modal.classList.add('show');

    try {
      const data = await API.get(`/orders/${orderId}`);
      const order = data.order;

      const orderDate = new Date(order.created_at).toLocaleString();

      // Render Modal HTML
      let itemsListHtml = '';
      order.items.forEach(item => {
        itemsListHtml += `
          <div style="display:grid;grid-template-columns:50px 1fr auto;gap:16px;align-items:center;padding:10px 0;border-bottom:1px solid var(--border-color);">
            <div style="width:50px;height:50px;border-radius:6px;overflow:hidden;background:#f1f5f9;">
              <img src="${item.image_url}" alt="${item.name}" style="width:100%;height:100%;object-fit:cover;">
            </div>
            <div>
              <span style="font-weight:600;display:block;font-size:14px;">${item.name}</span>
              <span style="color:var(--text-muted);font-size:12px;">$${item.price.toFixed(2)} x ${item.quantity}</span>
            </div>
            <strong style="font-size:14px;color:var(--text-main);">$${(item.price * item.quantity).toFixed(2)}</strong>
          </div>
        `;
      });

      modalBody.innerHTML = `
        <div style="margin-bottom:20px;font-size:14px;display:flex;justify-content:space-between;border-bottom:1px solid var(--border-color);padding-bottom:12px;">
          <div>
            <span style="color:var(--text-muted);display:block;">Ordered On:</span>
            <strong>${orderDate}</strong>
          </div>
          <div>
            <span style="color:var(--text-muted);display:block;text-align:right;">Status:</span>
            <span class="status-badge ${order.order_status === 'Pending' ? 'status-pending' : order.order_status === 'Processing' ? 'status-processing' : order.order_status === 'Shipped' ? 'status-shipped' : 'status-delivered'}">${order.order_status}</span>
          </div>
        </div>

        <div style="margin-bottom:24px;">
          <h4 style="font-size:14px;margin-bottom:6px;">Shipping Address</h4>
          <pre style="background:var(--bg-color);padding:12px;border-radius:6px;font-family:inherit;font-size:13px;border:1px solid var(--border-color);">${order.shipping_address}</pre>
        </div>

        <div style="margin-bottom:20px;">
          <h4 style="font-size:14px;margin-bottom:10px;border-bottom:1px solid var(--border-color);padding-bottom:6px;">Order Items</h4>
          ${itemsListHtml}
        </div>

        <div style="display:flex;justify-content:flex-end;font-size:16px;">
          <span>Grand Total: <strong style="font-size:18px;color:var(--secondary-color);margin-left:8px;">$${order.total_amount.toFixed(2)}</strong></span>
        </div>
      `;

    } catch (err) {
      modalBody.innerHTML = `<p style="color:var(--danger-color);text-align:center;padding:24px;">${err.message || 'Could not fetch order data.'}</p>`;
    }
  }
};

// Initialize page
document.addEventListener('DOMContentLoaded', () => Profile.init());
