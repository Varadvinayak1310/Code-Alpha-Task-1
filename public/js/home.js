const Home = {
  currentCategory: '',
  currentSort: 'newest',
  currentSearch: '',

  init() {
    this.parseURLParams();
    this.setupEventListeners();
    this.fetchAndRenderProducts();
  },

  // Read search query or categories from query parameters
  parseURLParams() {
    const params = new URLSearchParams(window.location.search);
    this.currentSearch = params.get('search') || '';
    this.currentCategory = params.get('category') || '';
    
    // Highlight correct category pill
    const pills = document.querySelectorAll('.category-pill');
    pills.forEach(pill => {
      if (pill.dataset.category === this.currentCategory) {
        pill.classList.add('active');
      } else {
        pill.classList.remove('active');
      }
    });

    // Sync sort dropdown if set
    const sortDropdown = document.getElementById('storefront-sort');
    if (sortDropdown && params.has('sort')) {
      this.currentSort = params.get('sort');
      sortDropdown.value = this.currentSort;
    }
  },

  setupEventListeners() {
    // Category pills click handler
    const categoryContainer = document.getElementById('category-pills');
    if (categoryContainer) {
      categoryContainer.addEventListener('click', (e) => {
        const pill = e.target.closest('.category-pill');
        if (!pill) return;

        // Toggle Active
        document.querySelectorAll('.category-pill').forEach(p => p.classList.remove('active'));
        pill.classList.add('active');

        this.currentCategory = pill.dataset.category;
        this.updateURL();
        this.fetchAndRenderProducts();
      });
    }

    // Sort select change handler
    const sortSelect = document.getElementById('storefront-sort');
    if (sortSelect) {
      sortSelect.addEventListener('change', (e) => {
        this.currentSort = e.target.value;
        this.updateURL();
        this.fetchAndRenderProducts();
      });
    }

    // Reset search button (in empty state)
    const resetBtn = document.getElementById('reset-search-btn');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        const searchInput = document.getElementById('global-search-input');
        if (searchInput) searchInput.value = '';
        this.currentSearch = '';
        this.currentCategory = '';
        this.updateURL();
        
        // Reset pills to "All"
        document.querySelectorAll('.category-pill').forEach(p => {
          if (p.dataset.category === '') p.classList.add('active');
          else p.classList.remove('active');
        });

        this.fetchAndRenderProducts();
      });
    }
  },

  // Update address bar query parameters for shareable search states
  updateURL() {
    const params = new URLSearchParams();
    if (this.currentSearch) params.set('search', this.currentSearch);
    if (this.currentCategory) params.set('category', this.currentCategory);
    if (this.currentSort !== 'newest') params.set('sort', this.currentSort);

    const newQuery = params.toString();
    const newPath = newQuery ? `/?${newQuery}` : '/';
    window.history.pushState({}, '', newPath);
  },

  async fetchAndRenderProducts() {
    const loader = document.getElementById('products-loading-state');
    const grid = document.getElementById('products-list-grid');
    const emptyState = document.getElementById('products-empty-state');
    const storefrontTitle = document.getElementById('storefront-title');

    loader.style.display = 'block';
    grid.style.display = 'none';
    emptyState.style.display = 'none';

    // Update section title based on actions
    if (this.currentSearch) {
      storefrontTitle.textContent = `Search Results for "${this.currentSearch}"`;
    } else if (this.currentCategory) {
      storefrontTitle.textContent = `${this.currentCategory}`;
    } else {
      storefrontTitle.textContent = 'Popular Products';
    }

    try {
      // Build API query endpoint
      let endpoint = `/products?sort=${this.currentSort}`;
      if (this.currentCategory) endpoint += `&category=${encodeURIComponent(this.currentCategory)}`;
      if (this.currentSearch) endpoint += `&search=${encodeURIComponent(this.currentSearch)}`;

      const data = await API.get(endpoint);
      const products = data.products;

      loader.style.display = 'none';

      if (!products || products.length === 0) {
        emptyState.style.display = 'block';
        return;
      }

      // Generate HTML list
      grid.innerHTML = '';
      products.forEach(p => {
        // Calculate dynamic reviews stars based on views popularity
        const starsCount = Math.min(5, Math.max(3, Math.round(3.8 + (p.popularity / 180))));
        let starsHtml = '';
        for (let i = 1; i <= 5; i++) {
          if (i <= starsCount) {
            starsHtml += '<i class="fa-solid fa-star"></i>';
          } else {
            starsHtml += '<i class="fa-regular fa-star"></i>';
          }
        }

        const card = document.createElement('div');
        card.className = 'product-card';
        card.innerHTML = `
          <div class="product-image-container">
            <span class="product-category-tag">${p.category}</span>
            <a href="/product?id=${p.id}">
              <img src="${p.image_url}" alt="${p.name}" loading="lazy">
            </a>
          </div>
          <div class="product-details">
            <a href="/product?id=${p.id}">
              <h3 class="product-title">${p.name}</h3>
            </a>
            <div class="product-rating">
              <span class="star-rating">${starsHtml}</span>
              <span class="rating-count">(${p.popularity + 12} reviews)</span>
            </div>
            <div class="product-price-row">
              <span class="price-tag">$${p.price.toFixed(2)}</span>
              <button class="add-to-cart-btn" data-id="${p.id}" title="Add to Cart">
                <i class="fa-solid fa-cart-plus"></i>
              </button>
            </div>
          </div>
        `;

        // Wire Add to Cart Click
        card.querySelector('.add-to-cart-btn').addEventListener('click', (e) => {
          e.preventDefault();
          this.quickAddToCart(p.id);
        });

        grid.appendChild(card);
      });

      grid.style.display = 'grid';

    } catch (err) {
      loader.style.display = 'none';
      API.showToast('Failed to load products. Please try again.', 'error');
    }
  },

  async quickAddToCart(productId) {
    if (!API.isAuthenticated()) {
      API.showToast('Please sign in to add items to your cart.', 'error');
      App.showAuthModal('login');
      return;
    }

    try {
      const res = await API.post('/cart/add', { product_id: productId, quantity: 1 });
      API.showToast('Product added to cart!');
      App.updateCartBadge();
    } catch (err) {
      API.showToast(err.message || 'Could not add to cart.', 'error');
    }
  }
};

// Initialize page when loaded
document.addEventListener('DOMContentLoaded', () => Home.init());
