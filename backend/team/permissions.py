from rest_framework.permissions import BasePermission, SAFE_METHODS


class TeamPermission(BasePermission):

    def has_permission(self, request, view):

        user = request.user

        if not user or not user.is_authenticated:
            return False

        if user.role in ['admin', 'manager']:
            return True

        if user.role == 'employee':
            return request.method in SAFE_METHODS

        return False

    def has_object_permission(self, request, view, obj):

        user = request.user

        if user.role == 'admin':
            return True

        if user.role == 'manager':
            return obj.manager_id == user.id

        if user.role == 'employee':
            return obj.members.filter(id=user.id).exists() and request.method in SAFE_METHODS

        return False