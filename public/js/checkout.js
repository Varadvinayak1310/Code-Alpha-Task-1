const Checkout = {
  init() {
    this.checkAuthentication();
  },

  checkAuthentication() {
    if (!API.isAuthenticated()) {
      API.showToast('Please sign in to access checkout.', 'error');
      window.location.href = '/';
      return;
    }

    this.loadCheckoutData();
  },

  async loadCheckoutData() {
    const loading = document.getElementById('checkout-loading');
    const content = document.getElementById('checkout-active-content');

    loading.style.display = 'block';
    content.style.display = 'none';

    try {
      // 1. Fetch Cart Data
      const cartData = await API.get('/cart');
      
      if (!cartData.cart_items || cartData.cart_items.length === 0) {
        API.showToast('Your shopping cart is empty.', 'warning');
        window.location.href = '/cart';
        return;
      }

      // 2. Fetch User Profile for pre-seeding info
      const user = API.getUser();
      
      // Populate fields
      document.getElementById('shipping-name').value = user.full_name || '';
      document.getElementById('shipping-email').value = user.email || '';
      document.getElementById('shipping-phone').value = user.phone || '';
      document.getElementById('shipping-address-text').value = user.address || '';

      // Populate Order Review List
      const previewList = document.getElementById('checkout-items-preview');
      previewList.innerHTML = '';
      cartData.cart_items.forEach(item => {
        const row = document.createElement('div');
        row.style.display = 'flex';
        row.style.justify = 'space-between';
        row.style.fontSize = '14px';
        row.innerHTML = `
          <span style="color:var(--text-main);font-weight:500;">
            ${item.name} <strong style="color:var(--text-muted);">x ${item.quantity}</strong>
          </span>
          <span style="font-weight:700;color:var(--secondary-color);">$${item.total_price.toFixed(2)}</span>
        `;
        previewList.appendChild(row);
      });

      // Populate Totals
      document.getElementById('checkout-subtotal').textContent = `$${cartData.subtotal.toFixed(2)}`;
      document.getElementById('checkout-tax').textContent = `$${cartData.tax.toFixed(2)}`;
      document.getElementById('checkout-shipping').textContent = cartData.shipping > 0 ? `$${cartData.shipping.toFixed(2)}` : 'FREE';
      document.getElementById('checkout-total').textContent = `$${cartData.total.toFixed(2)}`;

      // Wire Form Submit handler
      content.addEventListener('submit', (e) => this.handlePlaceOrder(e));

      loading.style.display = 'none';
      content.style.display = 'grid';

    } catch (err) {
      loading.style.display = 'none';
      API.showToast('Failed to load checkout information.', 'error');
      window.location.href = '/cart';
    }
  },

  async handlePlaceOrder(e) {
    e.preventDefault();

    const placeBtn = document.getElementById('place-order-btn');
    const errorMsg = document.getElementById('checkout-error-msg');
    
    placeBtn.disabled = true;
    placeBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Processing Order...';
    errorMsg.style.display = 'none';

    // Gather Form Details
    const name = document.getElementById('shipping-name').value.trim();
    const phone = document.getElementById('shipping-phone').value.trim();
    const address = document.getElementById('shipping-address-text').value.trim();
    const city = document.getElementById('shipping-city').value.trim();
    const zip = document.getElementById('shipping-zip').value.trim();

    // Create composite formatted address block
    const fullShippingAddress = `${name}\n${address}\n${city}, ${zip}\nPhone: ${phone}`;

    try {
      const res = await API.post('/orders', { shipping_address: fullShippingAddress });
      
      // Update cart count badge
      App.updateCartBadge();
      
      // Display Confirmation Modal
      document.getElementById('confirmed-order-id').textContent = `#${res.order_id}`;
      document.getElementById('order-success-modal').classList.add('show');
      
    } catch (err) {
      errorMsg.textContent = err.message || 'Order processing failed. Please check stock levels and try again.';
      errorMsg.style.display = 'block';
      placeBtn.disabled = false;
      placeBtn.innerHTML = '<i class="fa-solid fa-lock"></i> Place Secure Order';
    }
  }
};

// Initialize page
document.addEventListener('DOMContentLoaded', () => Checkout.init());
