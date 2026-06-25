import json
import datetime
import jwt
from decimal import Decimal
from django.conf import settings
from django.contrib.auth import get_user_model
from django.contrib.auth.hashers import make_password, check_password
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods
from django.db.models import Q
from .models import Product, CartItem, Order, OrderItem

User = get_user_model()

# --- Helper Functions & Decorators ---

def get_json_data(request):
    """Helper to parse JSON requests"""
    try:
        return json.loads(request.body.decode('utf-8'))
    except Exception:
        return {}

def generate_jwt_token(user):
    """Generate JWT Token containing user_id and role"""
    payload = {
        'user_id': user.id,
        'email': user.email,
        'role': 'admin' if user.is_staff else 'user',
        'exp': datetime.datetime.utcnow() + datetime.timedelta(hours=int(getattr(settings, 'JWT_EXPIRY_HOURS', 24))),
        'iat': datetime.datetime.utcnow()
    }
    return jwt.encode(payload, settings.JWT_SECRET, algorithm='HS256')

def jwt_required(view_func):
    """Decorator to require JWT authentication"""
    def wrapped_view(request, *args, **kwargs):
        if not request.user or not request.user.is_authenticated:
            return JsonResponse({'error': 'Authentication required. Please login.'}, status=401)
        return view_func(request, *args, **kwargs)
    return wrapped_view

def admin_required(view_func):
    """Decorator to require Admin credentials"""
    def wrapped_view(request, *args, **kwargs):
        if not request.user or not request.user.is_authenticated:
            return JsonResponse({'error': 'Authentication required. Please login.'}, status=401)
        if not request.user.is_staff:
            return JsonResponse({'error': 'Access denied. Admin privileges required.'}, status=403)
        return view_func(request, *args, **kwargs)
    return wrapped_view


# --- Authentication API Endpoints ---

@csrf_exempt
@require_http_methods(["POST"])
def register(request):
    data = get_json_data(request)
    full_name = data.get('full_name', '').strip()
    email = data.get('email', '').strip().lower()
    password = data.get('password', '')
    phone = data.get('phone', '').strip()
    address = data.get('address', '').strip()

    if not full_name or not email or not password:
        return JsonResponse({'error': 'Full name, email, and password are required.'}, status=400)

    if User.objects.filter(email=email).exists():
        return JsonResponse({'error': 'An account with this email already exists.'}, status=400)

    try:
        user = User.objects.create(
            full_name=full_name,
            email=email,
            password=make_password(password),
            phone=phone,
            address=address,
            username=email # use email as username
        )
        token = generate_jwt_token(user)
        return JsonResponse({
            'message': 'Registration successful!',
            'token': token,
            'user': {
                'id': user.id,
                'full_name': user.full_name,
                'email': user.email,
                'phone': user.phone,
                'address': user.address,
                'role': 'admin' if user.is_staff else 'user'
            }
        }, status=201)
    except Exception as e:
        return JsonResponse({'error': f'Failed to create user: {str(e)}'}, status=500)


@csrf_exempt
@require_http_methods(["POST"])
def login(request):
    data = get_json_data(request)
    email = data.get('email', '').strip().lower()
    password = data.get('password', '')

    if not email or not password:
        return JsonResponse({'error': 'Email and password are required.'}, status=400)

    try:
        user = User.objects.get(email=email)
        if not check_password(password, user.password):
            return JsonResponse({'error': 'Invalid email or password.'}, status=401)
        
        if not user.is_active:
            return JsonResponse({'error': 'User account is deactivated.'}, status=400)

        token = generate_jwt_token(user)
        return JsonResponse({
            'message': 'Login successful!',
            'token': token,
            'user': {
                'id': user.id,
                'full_name': user.full_name,
                'email': user.email,
                'phone': user.phone,
                'address': user.address,
                'role': 'admin' if user.is_staff else 'user'
            }
        })
    except User.DoesNotExist:
        return JsonResponse({'error': 'Invalid email or password.'}, status=401)


@csrf_exempt
@require_http_methods(["POST"])
def logout(request):
    # JWT is stateless, so we just return success. The frontend will delete the token.
    return JsonResponse({'message': 'Logged out successfully.'})


@csrf_exempt
@require_http_methods(["GET", "PUT"])
@jwt_required
def profile_view(request):
    user = request.user
    if request.method == "GET":
        return JsonResponse({
            'user': {
                'id': user.id,
                'full_name': user.full_name,
                'email': user.email,
                'phone': user.phone,
                'address': user.address,
                'role': 'admin' if user.is_staff else 'user'
            }
        })
    
    elif request.method == "PUT":
        data = get_json_data(request)
        user.full_name = data.get('full_name', user.full_name).strip()
        user.phone = data.get('phone', user.phone).strip()
        user.address = data.get('address', user.address).strip()
        
        if not user.full_name:
            return JsonResponse({'error': 'Full name cannot be empty.'}, status=400)
            
        user.save()
        return JsonResponse({
            'message': 'Profile updated successfully!',
            'user': {
                'id': user.id,
                'full_name': user.full_name,
                'email': user.email,
                'phone': user.phone,
                'address': user.address,
                'role': 'admin' if user.is_staff else 'user'
            }
        })


# --- Product Management API Endpoints ---

@csrf_exempt
@require_http_methods(["GET", "POST"])
def products_list(request):
    if request.method == "GET":
        search_query = request.GET.get('search', '').strip()
        category = request.GET.get('category', '').strip()
        sort_by = request.GET.get('sort', '').strip()

        queryset = Product.objects.all()

        if search_query:
            queryset = queryset.filter(Q(name__icontains=search_query) | Q(description__icontains=search_query))
        
        if category:
            queryset = queryset.filter(category__iexact=category)

        # Sorting logic
        if sort_by == 'price_asc':
            queryset = queryset.order_by('price')
        elif sort_by == 'price_desc':
            queryset = queryset.order_by('-price')
        elif sort_by == 'popularity':
            queryset = queryset.order_by('-popularity')
        else: # Default or 'newest'
            queryset = queryset.order_by('-created_at')

        products_data = []
        for p in queryset:
            products_data.append({
                'id': p.id,
                'name': p.name,
                'description': p.description,
                'category': p.category,
                'price': float(p.price),
                'stock': p.stock,
                'image_url': p.image_url or '/static/images/placeholder.jpg',
                'popularity': p.popularity,
                'created_at': p.created_at.isoformat()
            })

        return JsonResponse({'products': products_data})

    elif request.method == "POST":
        # Create product (Admin Only)
        @admin_required
        def create_prod(req):
            data = get_json_data(req)
            name = data.get('name', '').strip()
            description = data.get('description', '').strip()
            category = data.get('category', '').strip()
            price = data.get('price')
            stock = data.get('stock')
            image_url = data.get('image_url', '').strip()

            if not name or not description or not category or price is None or stock is None:
                return JsonResponse({'error': 'Name, description, category, price, and stock are required.'}, status=400)

            try:
                price_dec = Decimal(str(price))
                stock_int = int(stock)
                if price_dec <= 0 or stock_int < 0:
                    return JsonResponse({'error': 'Price must be positive and stock must be non-negative.'}, status=400)
            except ValueError:
                return JsonResponse({'error': 'Invalid numeric formatting for price or stock.'}, status=400)

            prod = Product.objects.create(
                name=name,
                description=description,
                category=category,
                price=price_dec,
                stock=stock_int,
                image_url=image_url
            )
            return JsonResponse({
                'message': 'Product created successfully!',
                'product': {
                    'id': prod.id,
                    'name': prod.name,
                    'description': prod.description,
                    'category': prod.category,
                    'price': float(prod.price),
                    'stock': prod.stock,
                    'image_url': prod.image_url
                }
            }, status=201)
        
        return create_prod(request)


@csrf_exempt
@require_http_methods(["GET", "PUT", "DELETE"])
def product_detail(request, pk):
    try:
        product = Product.objects.get(pk=pk)
    except Product.DoesNotExist:
        return JsonResponse({'error': 'Product not found.'}, status=404)

    if request.method == "GET":
        # Increment popularity score (view count)
        product.popularity += 1
        product.save()

        # Fetch 4 related products in same category
        related = Product.objects.filter(category=product.category).exclude(pk=product.pk)[:4]
        related_data = [{
            'id': rp.id,
            'name': rp.name,
            'price': float(rp.price),
            'image_url': rp.image_url or '/static/images/placeholder.jpg',
            'category': rp.category
        } for rp in related]

        return JsonResponse({
            'product': {
                'id': product.id,
                'name': product.name,
                'description': product.description,
                'category': product.category,
                'price': float(product.price),
                'stock': product.stock,
                'image_url': product.image_url or '/static/images/placeholder.jpg',
                'popularity': product.popularity
            },
            'related_products': related_data
        })

    elif request.method == "PUT":
        @admin_required
        def update_prod(req):
            data = get_json_data(req)
            product.name = data.get('name', product.name).strip()
            product.description = data.get('description', product.description).strip()
            product.category = data.get('category', product.category).strip()
            product.image_url = data.get('image_url', product.image_url).strip()

            price = data.get('price')
            if price is not None:
                try:
                    price_dec = Decimal(str(price))
                    if price_dec <= 0:
                        return JsonResponse({'error': 'Price must be positive.'}, status=400)
                    product.price = price_dec
                except ValueError:
                    return JsonResponse({'error': 'Invalid format for price.'}, status=400)

            stock = data.get('stock')
            if stock is not None:
                try:
                    stock_int = int(stock)
                    if stock_int < 0:
                        return JsonResponse({'error': 'Stock must be non-negative.'}, status=400)
                    product.stock = stock_int
                except ValueError:
                    return JsonResponse({'error': 'Invalid format for stock.'}, status=400)

            if not product.name or not product.description or not product.category:
                return JsonResponse({'error': 'Fields cannot be empty.'}, status=400)

            product.save()
            return JsonResponse({'message': 'Product updated successfully!', 'product': {
                'id': product.id,
                'name': product.name,
                'description': product.description,
                'category': product.category,
                'price': float(product.price),
                'stock': product.stock,
                'image_url': product.image_url
            }})
        
        return update_prod(request)

    elif request.method == "DELETE":
        @admin_required
        def delete_prod(req):
            product.delete()
            return JsonResponse({'message': 'Product deleted successfully.'})
        
        return delete_prod(request)


# --- Shopping Cart API Endpoints ---

@csrf_exempt
@require_http_methods(["GET"])
@jwt_required
def cart_view(request):
    cart_items = CartItem.objects.filter(user=request.user)
    items_data = []
    subtotal = Decimal('0.00')

    for item in cart_items:
        cost = item.product.price * item.quantity
        subtotal += cost
        items_data.append({
            'id': item.id,
            'product_id': item.product.id,
            'name': item.product.name,
            'price': float(item.product.price),
            'image_url': item.product.image_url or '/static/images/placeholder.jpg',
            'stock': item.product.stock,
            'quantity': item.quantity,
            'total_price': float(cost)
        })

    tax_rate = Decimal('0.10') # 10% tax
    tax = subtotal * tax_rate
    shipping = Decimal('15.00') if subtotal > 0 and subtotal < 100 else Decimal('0.00') # Free shipping over $100
    total = subtotal + tax + shipping

    return JsonResponse({
        'cart_items': items_data,
        'subtotal': float(subtotal),
        'tax': float(tax),
        'shipping': float(shipping),
        'total': float(total)
    })


@csrf_exempt
@require_http_methods(["POST"])
@jwt_required
def cart_add(request):
    data = get_json_data(request)
    product_id = data.get('product_id')
    quantity = data.get('quantity', 1)

    if not product_id:
        return JsonResponse({'error': 'Product ID is required.'}, status=400)

    try:
        product = Product.objects.get(pk=product_id)
        qty = int(quantity)
        if qty <= 0:
            return JsonResponse({'error': 'Quantity must be greater than zero.'}, status=400)
    except (Product.DoesNotExist, ValueError):
        return JsonResponse({'error': 'Invalid product selection or quantity.'}, status=400)

    if product.stock < qty:
        return JsonResponse({'error': f'Only {product.stock} items left in stock.'}, status=400)

    cart_item, created = CartItem.objects.get_or_create(
        user=request.user,
        product=product,
        defaults={'quantity': qty}
    )

    if not created:
        new_qty = cart_item.quantity + qty
        if product.stock < new_qty:
            return JsonResponse({'error': f'Cannot add. Only {product.stock} items in stock. Cart currently has {cart_item.quantity}.'}, status=400)
        cart_item.quantity = new_qty
        cart_item.save()

    return JsonResponse({'message': 'Product added to cart successfully!', 'quantity': cart_item.quantity})


@csrf_exempt
@require_http_methods(["PUT"])
@jwt_required
def cart_update(request):
    data = get_json_data(request)
    product_id = data.get('product_id')
    quantity = data.get('quantity')

    if not product_id or quantity is None:
        return JsonResponse({'error': 'Product ID and quantity are required.'}, status=400)

    try:
        product = Product.objects.get(pk=product_id)
        qty = int(quantity)
        if qty <= 0:
            return JsonResponse({'error': 'Quantity must be positive.'}, status=400)
    except (Product.DoesNotExist, ValueError):
        return JsonResponse({'error': 'Invalid product selection.'}, status=400)

    if product.stock < qty:
        return JsonResponse({'error': f'Cannot update quantity. Only {product.stock} items left in stock.'}, status=400)

    try:
        cart_item = CartItem.objects.get(user=request.user, product=product)
        cart_item.quantity = qty
        cart_item.save()
        return JsonResponse({'message': 'Cart updated successfully.', 'quantity': cart_item.quantity})
    except CartItem.DoesNotExist:
        return JsonResponse({'error': 'Product is not in cart.'}, status=404)


@csrf_exempt
@require_http_methods(["DELETE"])
@jwt_required
def cart_remove(request):
    product_id = request.GET.get('product_id')
    if not product_id:
        # Also check in request JSON if not in query params
        data = get_json_data(request)
        product_id = data.get('product_id')

    if not product_id:
        return JsonResponse({'error': 'Product ID is required.'}, status=400)

    try:
        cart_item = CartItem.objects.get(user=request.user, product_id=product_id)
        cart_item.delete()
        return JsonResponse({'message': 'Product removed from cart.'})
    except CartItem.DoesNotExist:
        return JsonResponse({'error': 'Product not found in cart.'}, status=404)


# --- Order Processing API Endpoints ---

@csrf_exempt
@require_http_methods(["GET", "POST"])
@jwt_required
def orders_view(request):
    if request.method == "GET":
        orders = Order.objects.filter(user=request.user).order_by('-created_at')
        orders_data = []
        for o in orders:
            items = []
            for item in o.items.all():
                items.append({
                    'product_id': item.product.id if item.product else None,
                    'name': item.product.name if item.product else 'Deleted Product',
                    'image_url': item.product.image_url if item.product else '/static/images/placeholder.jpg',
                    'quantity': item.quantity,
                    'price': float(item.price)
                })
            
            orders_data.append({
                'id': o.id,
                'total_amount': float(o.total_amount),
                'order_status': o.order_status,
                'shipping_address': o.shipping_address,
                'created_at': o.created_at.isoformat(),
                'items': items
            })
        return JsonResponse({'orders': orders_data})

    elif request.method == "POST":
        data = get_json_data(request)
        shipping_address = data.get('shipping_address', '').strip()

        if not shipping_address:
            return JsonResponse({'error': 'Shipping address is required.'}, status=400)

        cart_items = CartItem.objects.filter(user=request.user)
        if not cart_items.exists():
            return JsonResponse({'error': 'Your cart is empty.'}, status=400)

        # Pre-validate stock levels for all items
        for item in cart_items:
            if item.product.stock < item.quantity:
                return JsonResponse({'error': f'Product "{item.product.name}" has insufficient stock. Only {item.product.stock} available.'}, status=400)

        # Calculation
        subtotal = Decimal('0.00')
        for item in cart_items:
            subtotal += item.product.price * item.quantity

        tax = subtotal * Decimal('0.10')
        shipping = Decimal('15.00') if subtotal > 0 and subtotal < 100 else Decimal('0.00')
        total = subtotal + tax + shipping

        try:
            # Create Order
            order = Order.objects.create(
                user=request.user,
                total_amount=total,
                shipping_address=shipping_address,
                order_status='Pending'
            )

            # Create Order Items and deduct stock
            for item in cart_items:
                OrderItem.objects.create(
                    order=order,
                    product=item.product,
                    quantity=item.quantity,
                    price=item.product.price
                )
                # Deduct stock
                item.product.stock -= item.quantity
                item.product.popularity += item.quantity  # Popularity boost upon purchase
                item.product.save()

            # Clear cart
            cart_items.delete()

            return JsonResponse({
                'message': 'Order placed successfully!',
                'order_id': order.id,
                'total': float(order.total_amount)
            }, status=201)

        except Exception as e:
            return JsonResponse({'error': f'Failed to process order: {str(e)}'}, status=500)


@csrf_exempt
@require_http_methods(["GET"])
@jwt_required
def order_detail(request, pk):
    try:
        order = Order.objects.get(pk=pk)
        # Check permissions: must be the order owner or staff
        if order.user != request.user and not request.user.is_staff:
            return JsonResponse({'error': 'Permission denied.'}, status=403)
    except Order.DoesNotExist:
        return JsonResponse({'error': 'Order not found.'}, status=404)

    items = []
    for item in order.items.all():
        items.append({
            'product_id': item.product.id if item.product else None,
            'name': item.product.name if item.product else 'Deleted Product',
            'image_url': item.product.image_url if item.product else '/static/images/placeholder.jpg',
            'quantity': item.quantity,
            'price': float(item.price)
        })

    return JsonResponse({
        'order': {
            'id': order.id,
            'total_amount': float(order.total_amount),
            'order_status': order.order_status,
            'shipping_address': order.shipping_address,
            'created_at': order.created_at.isoformat(),
            'items': items
        }
    })


# --- Admin Panel Endpoints ---

@csrf_exempt
@require_http_methods(["GET"])
@admin_required
def admin_orders(request):
    orders = Order.objects.all().order_by('-created_at')
    orders_data = []
    for o in orders:
        items = []
        for item in o.items.all():
            items.append({
                'name': item.product.name if item.product else 'Deleted Product',
                'quantity': item.quantity,
                'price': float(item.price)
            })
        orders_data.append({
            'id': o.id,
            'user_email': o.user.email,
            'total_amount': float(o.total_amount),
            'order_status': o.order_status,
            'shipping_address': o.shipping_address,
            'created_at': o.created_at.isoformat(),
            'items': items
        })
    return JsonResponse({'orders': orders_data})


@csrf_exempt
@require_http_methods(["PUT"])
@admin_required
def admin_update_order_status(request, pk):
    try:
        order = Order.objects.get(pk=pk)
    except Order.DoesNotExist:
        return JsonResponse({'error': 'Order not found.'}, status=404)

    data = get_json_data(request)
    status = data.get('order_status')

    valid_statuses = [choice[0] for choice in Order.STATUS_CHOICES]
    if status not in valid_statuses:
        return JsonResponse({'error': f'Invalid order status. Must be one of {valid_statuses}'}, status=400)

    order.order_status = status
    order.save()
    return JsonResponse({'message': 'Order status updated successfully!', 'order_status': order.order_status})


@csrf_exempt
@require_http_methods(["GET"])
@admin_required
def admin_users(request):
    users = User.objects.all().order_by('-date_joined')
    users_data = [{
        'id': u.id,
        'full_name': u.full_name,
        'email': u.email,
        'phone': u.phone or '',
        'address': u.address or '',
        'is_staff': u.is_staff,
        'date_joined': u.date_joined.isoformat()
    } for u in users]
    return JsonResponse({'users': users_data})
