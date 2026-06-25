const ProductDetail = {
  productId: null,
  currentQuantity: 1,
  maxStock: 0,

  init() {
    this.parseURLParams();
    if (!this.productId) {
      this.showError();
      return;
    }
    this.fetchProductDetails();
    this.setupEventListeners();
  },

  parseURLParams() {
    const params = new URLSearchParams(window.location.search);
    this.productId = params.get('id');
  },

  setupEventListeners() {
    // Quantity clickers
    const btnMinus = document.getElementById('qty-minus');
    const btnPlus = document.getElementById('qty-plus');
    const qtyDisplay = document.getElementById('qty-display-val');

    if (btnMinus && btnPlus && qtyDisplay) {
      btnMinus.addEventListener('click', () => {
        if (this.currentQuantity > 1) {
          this.currentQuantity--;
          qtyDisplay.textContent = this.currentQuantity;
        }
      });

      btnPlus.addEventListener('click', () => {
        if (this.currentQuantity < this.maxStock) {
          this.currentQuantity++;
          qtyDisplay.textContent = this.currentQuantity;
        } else {
          API.showToast(`Only ${this.maxStock} items available in stock.`, 'warning');
        }
      });
    }

    // Add to Cart Action
    const addToCartBtn = document.getElementById('add-cart-large-btn');
    if (addToCartBtn) {
      addToCartBtn.addEventListener('click', () => {
        this.handleAddToCart();
      });
    }
  },

  showError() {
    document.getElementById('product-details-loading').style.display = 'none';
    document.getElementById('product-details-content').style.display = 'none';
    document.getElementById('product-details-error').style.display = 'block';
  },

  async fetchProductDetails() {
    const loader = document.getElementById('product-details-loading');
    const content = document.getElementById('product-details-content');

    loader.style.display = 'block';
    content.style.display = 'none';

    try {
      const data = await API.get(`/products/${this.productId}`);
      const product = data.product;
      const related = data.related_products;

      this.maxStock = product.stock;
      
      // Populate fields
      document.getElementById('product-view-img').src = product.image_url || '/static/images/placeholder.jpg';
      document.getElementById('product-view-img').alt = product.name;
      document.getElementById('product-view-category-name').textContent = product.category;
      document.getElementById('product-view-title-text').textContent = product.name;
      document.getElementById('product-view-price-value').textContent = `$${product.price.toFixed(2)}`;
      document.getElementById('product-view-desc-text').textContent = product.description;

      // Stars
      const starsCount = Math.min(5, Math.max(3, Math.round(3.8 + (product.popularity / 180))));
      let starsHtml = '';
      for (let i = 1; i <= 5; i++) {
        starsHtml += i <= starsCount ? '<i class="fa-solid fa-star"></i>' : '<i class="fa-regular fa-star"></i>';
      }
      document.getElementById('product-view-stars').innerHTML = starsHtml;
      document.getElementById('product-view-reviews-text').textContent = `(${product.popularity + 12} customer reviews)`;

      // Stock levels
      const stockTag = document.getElementById('product-view-stock-tag');
      const addCartBtn = document.getElementById('add-cart-large-btn');
      const qtyRow = document.getElementById('product-qty-row');

      if (this.maxStock > 0) {
        stockTag.className = 'stock-tag stock-in';
        stockTag.textContent = `In Stock (${this.maxStock} left)`;
        addCartBtn.disabled = false;
        addCartBtn.innerHTML = '<i class="fa-solid fa-cart-shopping"></i> Add to Shopping Cart';
        qtyRow.style.visibility = 'visible';
      } else {
        stockTag.className = 'stock-tag stock-out';
        stockTag.textContent = 'Out of Stock';
        addCartBtn.disabled = true;
        addCartBtn.innerHTML = '<i class="fa-solid fa-triangle-exclamation"></i> Temporarily Out of Stock';
        qtyRow.style.visibility = 'hidden';
      }

      // Populate Related Products
      this.renderRelatedProducts(related);

      loader.style.display = 'none';
      content.style.display = 'block';

    } catch (err) {
      this.showError();
    }
  },

  renderRelatedProducts(products) {
    const grid = document.getElementById('related-products-grid');
    if (!grid) return;

    if (!products || products.length === 0) {
      grid.innerHTML = '<p style="color:var(--text-muted);">No similar products found.</p>';
      return;
    }

    grid.innerHTML = '';
    products.forEach(p => {
      const card = document.createElement('div');
      card.className = 'product-card';
      card.innerHTML = `
        <div class="product-image-container" style="aspect-ratio: 1.25;">
          <a href="/product?id=${p.id}">
            <img src="${p.image_url}" alt="${p.name}">
          </a>
        </div>
        <div class="product-details">
          <a href="/product?id=${p.id}">
            <h3 class="product-title" style="font-size:15px;height:38px;margin-bottom:4px;">${p.name}</h3>
          </a>
          <div class="product-price-row" style="padding-top:0;">
            <span class="price-tag" style="font-size:16px;">$${p.price.toFixed(2)}</span>
            <a href="/product?id=${p.id}" class="add-to-cart-btn" style="height:32px;width:32px;">
              <i class="fa-solid fa-arrow-right"></i>
            </a>
          </div>
        </div>
      `;
      grid.appendChild(card);
    });
  },

  async handleAddToCart() {
    if (!API.isAuthenticated()) {
      API.showToast('Please sign in to add items to your cart.', 'error');
      App.showAuthModal('login');
      return;
    }

    const addCartBtn = document.getElementById('add-cart-large-btn');
    addCartBtn.disabled = true;
    addCartBtn.textContent = 'Adding to Cart...';

    try {
      await API.post('/cart/add', {
        product_id: parseInt(this.productId),
        quantity: this.currentQuantity
      });
      
      API.showToast('Added to cart successfully!');
      App.updateCartBadge();
    } catch (err) {
      API.showToast(err.message || 'Could not add to cart.', 'error');
    } finally {
      addCartBtn.disabled = false;
      addCartBtn.innerHTML = '<i class="fa-solid fa-cart-shopping"></i> Add to Shopping Cart';
    }
  }
};

// Initialize page
document.addEventListener('DOMContentLoaded', () => ProductDetail.init());
