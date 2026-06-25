# ShopSphere | Full-Stack E-Commerce Web Application

ShopSphere is a modern, responsive, full-stack E-Commerce web application. It features a secure REST API backend built with **Django (Python)** and a premium, responsive **Vanilla HTML/CSS/JavaScript** storefront served directly by the backend.

---

## 🌟 Key Features

1. **User Authentication (JWT)**: Secure login, registration, and logout. Passwords are encrypted with PBKDF2/bcrypt hashing. JWT tokens are passed via headers and managed in the browser client.
2. **Product Catalog**: Display products in an interactive grid layout. Features search, category filtering, and sorting by newest, popularity, or price.
3. **Interactive Details Page**: Large high-quality product images, stock quantity indicators, quantity selection, and automated recommendation panels.
4. **Dynamic Cart Management**: Add, modify, or remove items. Subtotals, tax rates (10%), and shipping fees (free over $100) are updated in real-time. Cart states are stored persistently in the database.
5. **Checkout & Receipts**: Secure shipping address forms, checkout item summary review, inventory stock validation, and automated unique order generation.
6. **Admin Dashboard**: Manage catalog inventories (Create, Read, Update, Delete products), view registered customers, track order listings, and update shipment status states (Pending, Processing, Shipped, Delivered).

---

## 🛠️ Technology Stack

- **Backend Framework**: Django 5.0 (Python)
- **Database Engine**: Sequelize-equivalent Django ORM (SQLite by default; supports MySQL and PostgreSQL out of the box via `.env` configuration)
- **Security**: PyJWT (JSON Web Token), Django Password Hashing
- **CORS Management**: `django-cors-headers`
- **Frontend Layer**: HTML5, Vanilla CSS3 (custom CSS variables, glassmorphic layout, hover transitions), Vanilla JS ES6 (Fetch-based API client)

---

## 📁 Project Structure

```text
task1/
├── .env                       # Environment variables config
├── requirements.txt           # Python application dependencies
├── manage.py                  # Django CLI manager
│
├── ecommerce/                 # Django project core configuration
│   ├── __init__.py
│   ├── settings.py            # Global settings (CORS, DB config, Static routes)
│   ├── urls.py                # Main URL routing rules
│   └── wsgi.py / asgi.py
│
├── api/                       # API Application Module
│   ├── __init__.py
│   ├── models.py              # User, Product, CartItem, Order, OrderItem models
│   ├── middleware.py          # Custom JWT authorization parser middleware
│   ├── views.py               # REST Controller endpoints returning JsonResponse
│   ├── urls.py                # Subroutes mapper (/register, /products, etc.)
│   └── management/
│       └── commands/
│           └── seed_data.py   # Seeding script for sample catalogs and accounts
│
└── public/                    # Frontend Client (Statically served)
    ├── index.html             # Storefront Homepage
    ├── product.html           # Product Details inspector
    ├── cart.html              # Shopping Cart overview
    ├── checkout.html          # Secure Checkout form
    ├── profile.html           # Profile & Order History dashboard
    ├── admin.html             # Admin Dashboard CRUD backoffice
    │
    ├── css/
    │   └── styles.css         # Unified Premium Stylesheet
    │
    ├── images/
    │   └── placeholder.jpg    # Fallback image SVG asset
    │
    └── js/
        ├── api.js             # Fetch wrapper client, token & toast controls
        ├── app.js             # Globals: dynamic header, search, login modals
        ├── home.js            # Homepage view controller
        ├── product.js         # Product details controller
        ├── cart.js            # Cart calculations controller
        ├── checkout.js        # Checkout transaction controller
        ├── profile.js         # Profile updates & receipt modal controller
        └── admin.js           # Admin CRUD & status updates controller
```

---

## 🚀 Installation & Local Run

### Prerequisites
Make sure you have **Python 3.10+** and `pip` installed.

### 1. Install Dependencies
Navigate to the root directory and install packages:
```bash
pip install -r requirements.txt
```

### 2. Configure Environment Variables
A default `.env` file is pre-configured for **SQLite** (creates `db.sqlite3` in the root). If you want to use **PostgreSQL** or **MySQL**, edit the `.env` parameters:
```env
# Database Type: sqlite, postgres, or mysql
DB_TYPE=sqlite
DB_NAME=db.sqlite3

# If switching to postgres or mysql:
# DB_USER=your_username
# DB_PASSWORD=your_password
# DB_HOST=localhost
# DB_PORT=5432
```

### 3. Sync Database Migrations
Create the database tables:
```bash
python manage.py makemigrations
python manage.py migrate
```

### 4. Seed Mock Catalog and Accounts
Run the data seeder to create sample products and default credentials:
```bash
python manage.py seed_data
```

### 5. Launch the Server
Start the local development server:
```bash
python manage.py runserver
```
The application will boot up at **`http://127.0.0.1:8000/`**. Open it in your web browser.

---

## 🔑 Pre-seeded Test Accounts

The seeder command registers two active accounts for immediate validation:

### 👤 Standard Customer
- **Email**: `user@shop.com`
- **Password**: `user123`
- **Use**: Browse products, manage carts, checkout, view order logs.

### 🔑 Store Administrator
- **Email**: `admin@shop.com`
- **Password**: `admin123`
- **Use**: Access the **Admin Panel** in the user dropdown, add/edit/delete products, review system orders, and update shipment status codes.

---

## 📡 REST API Documentation

All requests should be submitted with header `Content-Type: application/json`. Authenticated routes require header `Authorization: Bearer <your_jwt_token>`.

### Authentication Endpoints
- `POST /api/register` - Create user. Request payload: `{ full_name, email, password, phone (opt), address (opt) }`
- `POST /api/login` - Validate user. Request payload: `{ email, password }`. Returns JWT token.
- `POST /api/logout` - Clear user context (stateless success message).
- `GET /api/profile` - Retrieve active profile.
- `PUT /api/profile` - Update profile data. Payload: `{ full_name, phone, address }`

### Products Catalog Endpoints
- `GET /api/products` - List products. Query params: `search` (keyword search), `category` (category filter), `sort` (`newest`, `popularity`, `price_asc`, `price_desc`).
- `GET /api/products/:id` - Inspect single product and load category recommendations.
- `POST /api/products` - **(Admin Only)** Create new product. Payload: `{ name, description, category, price, stock, image_url }`
- `PUT /api/products/:id` - **(Admin Only)** Edit product details. Payload: `{ name, description, category, price, stock, image_url }`
- `DELETE /api/products/:id` - **(Admin Only)** Delete product.

### Shopping Cart Endpoints
- `GET /api/cart` - List user cart items and calculate totals.
- `POST /api/cart/add` - Add item to cart. Payload: `{ product_id, quantity }`
- `PUT /api/cart/update` - Modify item quantity. Payload: `{ product_id, quantity }`
- `DELETE /api/cart/remove` - Remove item from cart. Query parameter: `?product_id=:id`

### Order Processing Endpoints
- `POST /api/orders` - Place order, deduct product stock quantities, clear cart. Payload: `{ shipping_address }`
- `GET /api/orders` - List all orders for the authenticated user.
- `GET /api/orders/:id` - Fetch order receipt details.

### Admin Dashboard Endpoints
- `GET /api/admin/orders` - **(Admin Only)** List all global orders.
- `PUT /api/admin/orders/:id/status` - **(Admin Only)** Edit order tracking status. Payload: `{ order_status }`
- `GET /api/admin/users` - **(Admin Only)** List all registered user profiles.
