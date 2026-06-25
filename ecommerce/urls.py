"""
URL configuration for ecommerce project.
"""
from django.contrib import admin
from django.urls import path, include
from django.views.generic import TemplateView
from django.conf import settings
from django.conf.urls.static import static

urlpatterns = [
    # REST API endpoints
    path('api/', include('api.urls')),
    
    # Django Admin Backoffice
    path('django-admin/', admin.site.urls),
    
    # Frontend Pages (support clean URLs and direct .html files)
    path('', TemplateView.as_view(template_name='index.html'), name='home'),
    
    path('product', TemplateView.as_view(template_name='product.html'), name='product'),
    path('product.html', TemplateView.as_view(template_name='product.html')),
    
    path('cart', TemplateView.as_view(template_name='cart.html'), name='cart'),
    path('cart.html', TemplateView.as_view(template_name='cart.html')),
    
    path('checkout', TemplateView.as_view(template_name='checkout.html'), name='checkout'),
    path('checkout.html', TemplateView.as_view(template_name='checkout.html')),
    
    path('profile', TemplateView.as_view(template_name='profile.html'), name='profile_page'),
    path('profile.html', TemplateView.as_view(template_name='profile.html')),
    
    path('admin-panel', TemplateView.as_view(template_name='admin.html'), name='admin_page'),
    path('admin.html', TemplateView.as_view(template_name='admin.html')),
]

# Serve static files in debug mode
if settings.DEBUG:
    urlpatterns += static(settings.STATIC_URL, document_root=settings.STATICFILES_DIRS[0])

