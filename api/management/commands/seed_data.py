from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model
from api.models import Product, Order, OrderItem, CartItem

User = get_user_model()

class Command(BaseCommand):
    help = 'Seeds the database with test users and sample products'

    def handle(self, *args, **kwargs):
        self.stdout.write('Clearing existing data...')
        CartItem.objects.all().delete()
        OrderItem.objects.all().delete()
        Order.objects.all().delete()
        Product.objects.all().delete()
        User.objects.exclude(is_superuser=True).delete() # Keep superusers if they exist, but clear others

        self.stdout.write('Creating users...')
        # Create standard admin user
        admin_email = 'admin@shop.com'
        if not User.objects.filter(email=admin_email).exists():
            User.objects.create_superuser(
                email=admin_email,
                username=admin_email,
                password='admin123',
                full_name='Shop Administrator',
                phone='1-800-555-ADMIN',
                address='Ecommerce HQ, 100 Tech Blvd, Silicon Valley, CA'
            )
            self.stdout.write('Created admin user: admin@shop.com / admin123')
        
        # Create regular user
        user_email = 'user@shop.com'
        if not User.objects.filter(email=user_email).exists():
            User.objects.create_user(
                email=user_email,
                username=user_email,
                password='user123',
                full_name='John Doe',
                phone='+1 (555) 019-2834',
                address='123 Maple Street, Apt 4B, Brooklyn, NY 11201'
            )
            self.stdout.write('Created standard user: user@shop.com / user123')

        self.stdout.write('Seeding products...')
        products_to_create = [
            # Electronics
            {
                'name': 'Aura Sound Pro Wireless Headphones',
                'description': 'Experience pure acoustic bliss with premium active noise cancellation, 40-hour battery life, spatial audio support, and ergonomic ultra-soft ear cushions.',
                'category': 'Electronics',
                'price': 199.99,
                'stock': 45,
                'image_url': 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&auto=format&fit=crop&q=80',
                'popularity': 120
            },
            {
                'name': 'Chronos Active Smartwatch Series X',
                'description': 'Stay connected with a vibrant always-on AMOLED display, multi-sport tracking, built-in GPS, blood oxygen monitor, and dynamic sleep analytics.',
                'category': 'Electronics',
                'price': 249.50,
                'stock': 30,
                'image_url': 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&auto=format&fit=crop&q=80',
                'popularity': 85
            },
            {
                'name': 'Titan Slim 14" Core Laptop',
                'description': 'High-performance laptop featuring a sleek aluminum chassis, 16GB RAM, 512GB NVMe SSD, and Intel Core i7 processor. Perfect for productive professionals and creators.',
                'category': 'Electronics',
                'price': 899.99,
                'stock': 15,
                'image_url': 'https://images.unsplash.com/photo-1496181130204-755241524eab?w=600&auto=format&fit=crop&q=80',
                'popularity': 60
            },
            # Fashion
            {
                'name': 'Classic Crimson Athletic Sneakers',
                'description': 'Engineered for responsiveness and comfort. Features a breathable knit upper, lightweight energy-returning midsole cushioning, and a high-traction rubber outsole.',
                'category': 'Fashion',
                'price': 85.00,
                'stock': 60,
                'image_url': 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600&auto=format&fit=crop&q=80',
                'popularity': 150
            },
            {
                'name': 'Nomad Canvas Travel Backpack',
                'description': 'Durable water-resistant canvas backpack with dedicated padded laptop sleeve, multiple utility pockets, magnetic strap closures, and genuine leather accents.',
                'category': 'Fashion',
                'price': 59.99,
                'stock': 50,
                'image_url': 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=600&auto=format&fit=crop&q=80',
                'popularity': 75
            },
            {
                'name': 'Urban Vintage Polarized Sunglasses',
                'description': 'Timeless unisex design with polarized UV400 lenses, lightweight acetate frames, and reinforced metal hinges. Perfect for sunny days and outdoor excursions.',
                'category': 'Fashion',
                'price': 34.50,
                'stock': 100,
                'image_url': 'https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=600&auto=format&fit=crop&q=80',
                'popularity': 95
            },
            # Home & Kitchen
            {
                'name': 'AromaBrew Precision Coffee Maker',
                'description': 'Brew barista-quality coffee at home. Programmable auto-brew settings, precision temperature control, and a thermal carafe that keeps your brew hot for hours.',
                'category': 'Home & Kitchen',
                'price': 129.99,
                'stock': 25,
                'image_url': 'https://images.unsplash.com/photo-1517256064527-09c53b2d0bc6?w=600&auto=format&fit=crop&q=80',
                'popularity': 40
            },
            {
                'name': 'Gourmet Cast Iron Skillet Set',
                'description': 'Pre-seasoned 3-piece heavy-duty cast iron skillet set (8", 10", 12"). Excellent heat retention and even heat distribution for stove, oven, or campfire cooking.',
                'category': 'Home & Kitchen',
                'price': 49.99,
                'stock': 40,
                'image_url': 'https://images.unsplash.com/photo-1590794056226-79ef3a814c6e?w=600&auto=format&fit=crop&q=80',
                'popularity': 30
            },
            # Books & Stationaries
            {
                'name': 'Creative Thinking & Innovation Guide',
                'description': 'An inspiring best-selling guide detailing actionable strategies, mental models, and structured exercises to unlock creativity, solve complex problems, and foster innovation.',
                'category': 'Books',
                'price': 18.99,
                'stock': 80,
                'image_url': 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=600&auto=format&fit=crop&q=80',
                'popularity': 110
            },
            {
                'name': 'Premium Leather Dotted Journal',
                'description': 'A5 hardcover notebook with 160 pages of ink-proof dotted paper, expandable storage pocket, elastic closure band, and dual bookmark ribbons. Ideal for bullet journaling.',
                'category': 'Books',
                'price': 15.99,
                'stock': 120,
                'image_url': 'https://images.unsplash.com/photo-1531346878377-a5be20888e57?w=600&auto=format&fit=crop&q=80',
                'popularity': 55
            }
        ]

        for prod_data in products_to_create:
            Product.objects.create(**prod_data)
            self.stdout.write(f"Added product: {prod_data['name']}")

        self.stdout.write(self.style.SUCCESS('Successfully seeded database with products and users.'))
