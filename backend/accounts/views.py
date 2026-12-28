from django.contrib.auth import login, logout
from django.http import JsonResponse
from django.middleware.csrf import get_token
from django.views.decorators.csrf import ensure_csrf_cookie
from django.views.decorators.http import require_GET
from django.contrib.auth.tokens import default_token_generator
from django.core.mail import send_mail
from django.conf import settings
from django.utils.http import urlsafe_base64_encode, urlsafe_base64_decode
from django.utils.encoding import force_bytes
from django.views.decorators.csrf import csrf_protect
from django.utils.decorators import method_decorator
from rest_framework import generics, status
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import User
from .serializers import (
    RegisterSerializer,
    LoginSerializer,
    UserManagementSerializer,
    ProfileUpdateSerializer,
)

# USER REGISTRATION
class RegisterAPIView(generics.CreateAPIView):

    queryset = User.objects.all()
    serializer_class = RegisterSerializer
    permission_classes = [AllowAny]


# USER LOGIN
class LoginAPIView(APIView):

    permission_classes = [AllowAny]

    def post(self, request):

        serializer = LoginSerializer(
            data=request.data,
            context={'request': request}
        )

        serializer.is_valid(raise_exception=True)

        user = serializer.validated_data['user']

        login(request, user)

        return Response({
            'message': 'Login successful.',
            'user': {
                'id': user.id,
                'email': user.email,
                'first_name': user.first_name,
                'last_name': user.last_name,
                'role': user.role,
            }
        }, status=status.HTTP_200_OK)


# USER LOGOUT
class LogoutAPIView(APIView):

    permission_classes = [IsAuthenticated]

    def post(self, request):

        logout(request)

        return Response({
            'message': 'Logout successful.'
        }, status=status.HTTP_200_OK)


# USER PROFILE
class UserProfileAPIView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request):

        user = request.user

        return Response({
            'id': user.id,
            'first_name': user.first_name,
            'last_name': user.last_name,
            'email': user.email,
            'role': user.role,
        }, status=status.HTTP_200_OK)


# ADMIN USER MANAGEMENT
class UserManagementAPIView(generics.ListAPIView):

    serializer_class = UserManagementSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):

        if self.request.user.role != 'admin':
            raise PermissionDenied(
                "Only administrators can view all users."
            )

        return User.objects.all().order_by('id')


# CSRF TOKEN
@require_GET
@ensure_csrf_cookie
def csrf_token(request):

    return JsonResponse({
        "csrfToken": get_token(request)
    })
class ProfileUpdateAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def patch(self, request):
        serializer = ProfileUpdateSerializer(
            request.user,
            data=request.data,
            partial=True
        )

        serializer.is_valid(raise_exception=True)
        serializer.save()

        return Response({
            'message': 'Profile updated successfully.',
            'user': serializer.data
        }, status=status.HTTP_200_OK)

class PasswordResetRequestAPIView(APIView):

    permission_classes = [AllowAny]

    def post(self, request):

        email = request.data.get('email', '').strip()

        if email:
            users = User.objects.filter(
                email__iexact=email,
                is_active=True
            )

            for user in users:
                uid = urlsafe_base64_encode(force_bytes(user.pk))

                token = default_token_generator.make_token(user)

                reset_link = (
    f"https://worksphere-frontend-beta.vercel.app/reset-password.html"
    f"?uid={uid}&token={token}"
)

                send_mail(
                    subject="WorkSphere Password Reset",
                    message=(
                        f"Hello {user.first_name or 'User'},\n\n"
                        f"Use this link to reset your WorkSphere password:\n"
                        f"{reset_link}\n\n"
                        "If you did not request this, ignore this email."
                    ),
                    from_email=settings.DEFAULT_FROM_EMAIL,
                    recipient_list=[user.email],
                    fail_silently=False,
                )

        return Response({
            "message": (
                "If an account exists with this email, "
                "a password reset link will be sent."
            )
        }, status=status.HTTP_200_OK)

class PasswordResetConfirmAPIView(APIView):

    permission_classes = [AllowAny]

    def post(self, request):

        uid = request.data.get('uid')
        token = request.data.get('token')
        new_password = request.data.get('new_password')

        if not uid or not token or not new_password:
            return Response({
                "message": "All fields are required."
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            user_id = urlsafe_base64_decode(uid).decode()
            user = User.objects.get(pk=user_id, is_active=True)

        except (ValueError, TypeError, OverflowError, User.DoesNotExist):
            return Response({
                "message": "Invalid or expired reset link."
            }, status=status.HTTP_400_BAD_REQUEST)

        if not default_token_generator.check_token(user, token):
            return Response({
                "message": "Invalid or expired reset link."
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            from django.contrib.auth.password_validation import validate_password
            validate_password(new_password, user=user)

        except Exception as error:
            from django.core.exceptions import ValidationError

            if isinstance(error, ValidationError):
                return Response({
                    "message": list(error.messages)
                }, status=status.HTTP_400_BAD_REQUEST)
            raise

        user.set_password(new_password)
        user.save()

        return Response({
            "message": "Password reset successful. Please log in."
        }, status=status.HTTP_200_OK)
