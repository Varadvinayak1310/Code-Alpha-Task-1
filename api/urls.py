from django.urls import path
from . import views

urlpatterns = [
    # Auth Endpoints
    path('register', views.register, name='register'),
    path('login', views.login, name='login'),
    path('logout', views.logout, name='logout'),
    path('profile', views.profile_view, name='profile'),

    # Product Endpoints
    path('products', views.products_list, name='products_list'),
    path('products/<int:pk>', views.product_detail, name='product_detail'),

    # Cart Endpoints
    path('cart', views.cart_view, name='cart_view'),
    path('cart/add', views.cart_add, name='cart_add'),
    path('cart/update', views.cart_update, name='cart_update'),
    path('cart/remove', views.cart_remove, name='cart_remove'),

    # Order Endpoints
    path('orders', views.orders_view, name='orders_view'),
    path('orders/<int:pk>', views.order_detail, name='order_detail'),

    # Admin Endpoints
    path('admin/orders', views.admin_orders, name='admin_orders'),
    path('admin/orders/<int:pk>/status', views.admin_update_order_status, name='admin_update_order_status'),
    path('admin/users', views.admin_users, name='admin_users'),
]
