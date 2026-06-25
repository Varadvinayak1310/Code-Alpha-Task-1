const Cart = {
  init() {
    this.checkAuthentication();
  },

  checkAuthentication() {
    const loading = document.getElementById('cart-loading');
    const emptyState = document.getElementById('cart-empty-state');
    const activeContent = document.getElementById('cart-active-content');

    if (!API.isAuthenticated()) {
      loading.style.display = 'none';
      activeContent.style.display = 'none';
      emptyState.style.display = 'block';

      // Customize empty state for guests
      document.getElementById('empty-state-title').textContent = 'Sign In to View Your Cart';
      document.getElementById('empty-state-text').textContent = 'We store your shopping cart securely. Sign in to retrieve your items and proceed to checkout.';
      document.getElementById('empty-state-actions').innerHTML = `
        <button class="primary-btn" id="cart-login-btn">Sign In to Account</button>
        <a href="/" class="secondary-btn" style="margin-left:12px;">Browse Products</a>
      `;

      document.getElementById('cart-login-btn').addEventListener('click', () => {
        App.showAuthModal('login');
      });
      return;
    }

    this.fetchCart();
  },

  async fetchCart() {
    const loading = document.getElementById('cart-loading');
    const emptyState = document.getElementById('cart-empty-state');
    const activeContent = document.getElementById('cart-active-content');
    const itemsContainer = document.getElementById('cart-items-container');

    loading.style.display = 'block';
    activeContent.style.display = 'none';
    emptyState.style.display = 'none';

    try {
      const data = await API.get('/cart');
      loading.style.display = 'none';

      if (!data.cart_items || data.cart_items.length === 0) {
        // Reset empty state details for authenticated empty carts
        document.getElementById('empty-state-title').textContent = 'Your Cart is Empty';
        document.getElementById('empty-state-text').textContent = "You haven't added any products to your cart yet. Explore our top categories and start shopping!";
        document.getElementById('empty-state-actions').innerHTML = `<a href="/" class="primary-btn">Start Shopping</a>`;
        emptyState.style.display = 'block';
        return;
      }

      // Populate Cart Items
      itemsContainer.innerHTML = '';
      data.cart_items.forEach(item => {
        const row = document.createElement('div');
        row.className = 'cart-item-row';
        row.innerHTML = `
          <div class="cart-item-image">
            <img src="${item.image_url}" alt="${item.name}">
          </div>
          <div class="cart-item-info">
            <a href="/product?id=${item.product_id}" class="cart-item-name">${item.name}</a>
            <span class="cart-item-price">$${item.price.toFixed(2)} each</span>
          </div>
          <div class="cart-item-actions">
            <!-- Quantity controls -->
            <div class="qty-control">
              <button class="cart-qty-minus" data-id="${item.product_id}"><i class="fa-solid fa-minus"></i></button>
              <span class="cart-qty-val">${item.quantity}</span>
              <button class="cart-qty-plus" data-id="${item.product_id}"><i class="fa-solid fa-plus"></i></button>
            </div>
            <span style="font-weight:700;font-size:16px;min-width:80px;text-align:right;">$${item.total_price.toFixed(2)}</span>
            <button class="delete-item-btn" data-id="${item.product_id}" title="Remove Item">
              <i class="fa-solid fa-trash-can"></i>
            </button>
          </div>
        `;

        // Quantity Minus listener
        row.querySelector('.cart-qty-minus').addEventListener('click', () => {
          if (item.quantity > 1) {
            this.updateQuantity(item.product_id, item.quantity - 1);
          } else {
            this.removeItem(item.product_id);
          }
        });

        // Quantity Plus listener
        row.querySelector('.cart-qty-plus').addEventListener('click', () => {
          if (item.quantity < item.stock) {
            this.updateQuantity(item.product_id, item.quantity + 1);
          } else {
            API.showToast(`Only ${item.stock} items left in stock.`, 'warning');
          }
        });

        // Delete Row listener
        row.querySelector('.delete-item-btn').addEventListener('click', () => {
          this.removeItem(item.product_id);
        });

        itemsContainer.appendChild(row);
      });

      // Update Summary Info
      document.getElementById('summary-subtotal').textContent = `$${data.subtotal.toFixed(2)}`;
      document.getElementById('summary-tax').textContent = `$${data.tax.toFixed(2)}`;
      document.getElementById('summary-shipping').textContent = data.shipping > 0 ? `$${data.shipping.toFixed(2)}` : 'FREE';
      document.getElementById('summary-total').textContent = `$${data.total.toFixed(2)}`;

      activeContent.style.display = 'grid';

    } catch (err) {
      loading.style.display = 'none';
      API.showToast('Failed to load cart data.', 'error');
    }
  },

  async updateQuantity(productId, newQty) {
    try {
      await API.put('/cart/update', { product_id: productId, quantity: newQty });
      App.updateCartBadge();
      this.fetchCart(); // Refresh cart items and totals
    } catch (err) {
      API.showToast(err.message || 'Could not update cart quantity.', 'error');
    }
  },

  async removeItem(productId) {
    try {
      await API.delete(`/cart/remove?product_id=${productId}`);
      API.showToast('Item removed from cart.');
      App.updateCartBadge();
      this.fetchCart(); // Refresh cart
    } catch (err) {
      API.showToast('Could not remove item from cart.', 'error');
    }
  }
};

// Initialize page
document.addEventListener('DOMContentLoaded', () => Cart.init());
