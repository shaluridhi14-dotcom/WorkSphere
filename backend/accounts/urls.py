from django.urls import path

from .views import (
    RegisterAPIView,
    LoginAPIView,
    LogoutAPIView,
    UserProfileAPIView,
    UserManagementAPIView,
    csrf_token,
    ProfileUpdateAPIView,
    PasswordResetRequestAPIView,
    PasswordResetConfirmAPIView,
)

urlpatterns = [
    path('csrf/', csrf_token, name='csrf-token'),
    path('register/', RegisterAPIView.as_view(), name='register'),
    path('login/', LoginAPIView.as_view(), name='login'),
    path('logout/', LogoutAPIView.as_view(), name='logout'),
    path('profile/', UserProfileAPIView.as_view(), name='profile'),
    path('users/', UserManagementAPIView.as_view(), name='user-management'),
    path('profile/update/', ProfileUpdateAPIView.as_view(), name='profile-update'),
    path(
    'password-reset/',
    PasswordResetRequestAPIView.as_view(),
    name='password-reset'
),
path(
    'password-reset/confirm/',
    PasswordResetConfirmAPIView.as_view(),
    name='password-reset-confirm'
),
]