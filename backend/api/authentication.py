from django.conf import settings
from rest_framework import exceptions
from rest_framework.authentication import CSRFCheck
from rest_framework_simplejwt.authentication import JWTAuthentication
from rest_framework_simplejwt.exceptions import AuthenticationFailed, InvalidToken


def enforce_csrf(request):
    """Enforce Django CSRF validation on unsafe requests authenticated via cookies."""
    check = CSRFCheck(lambda req: None)
    check.process_request(request)
    reason = check.process_view(request, None, (), {})
    if reason:
        raise exceptions.PermissionDenied(f'CSRF Failed: {reason}')


class CookieJWTAuthentication(JWTAuthentication):
    def authenticate(self, request):
        header = self.get_header(request)
        used_cookie = False

        # If there's an Authorization header, use it (immune to browser CSRF)
        if header is not None:
            raw_token = self.get_raw_token(header)
        else:
            # Extract token from the HTTPOnly cookie for secure browser sessions
            used_cookie = True
            raw_token = (
                request.COOKIES.get(settings.SIMPLE_JWT['AUTH_COOKIE'])
                or request.COOKIES.get('access_token')
                or None
            )

        if raw_token is None:
            return None

        try:
            validated_token = self.get_validated_token(raw_token)
            user = self.get_user(validated_token)
        except (InvalidToken, AuthenticationFailed):
            # Expired or malformed token: treat request as unauthenticated so
            # public endpoints still work while protected endpoints return 401.
            return None

        if used_cookie and request.method not in ('GET', 'HEAD', 'OPTIONS', 'TRACE'):
            enforce_csrf(request)

        return user, validated_token

