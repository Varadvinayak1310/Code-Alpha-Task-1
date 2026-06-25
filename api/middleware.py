import jwt
from django.conf import settings
from django.contrib.auth import get_user_model
from django.contrib.auth.models import AnonymousUser
from django.utils.deprecation import MiddlewareMixin

User = get_user_model()

class JWTAuthenticationMiddleware(MiddlewareMixin):
    def process_request(self, request):
        auth_header = request.headers.get('Authorization')
        # Default to AnonymousUser
        request.user = AnonymousUser()

        if auth_header and auth_header.startswith('Bearer '):
            token = auth_header.split(' ')[1]
            try:
                payload = jwt.decode(token, settings.JWT_SECRET, algorithms=['HS256'])
                user_id = payload.get('user_id')
                if user_id:
                    user = User.objects.get(id=user_id)
                    if user.is_active:
                        request.user = user
            except (jwt.ExpiredSignatureError, jwt.InvalidTokenError, User.DoesNotExist):
                # If token is invalid or expired, user remains AnonymousUser
                pass
