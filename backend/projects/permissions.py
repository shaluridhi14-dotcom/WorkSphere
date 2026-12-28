
from rest_framework.permissions import BasePermission, SAFE_METHODS


class ProjectPermission(BasePermission):

    def has_permission(self, request, view):

        if not request.user or not request.user.is_authenticated:
            return False

        # Only Admin can create, update or delete projects
        if request.method not in SAFE_METHODS:
            return request.user.role == 'admin'

        return True

    def has_object_permission(self, request, view, obj):

        if request.user.role == 'admin':
            return True

        if request.method not in SAFE_METHODS:
            return False

        if request.user.role == 'manager':
            return obj.manager_id == request.user.id

        if request.user.role == 'employee':
            return obj.tasks.filter(
                assigned_to=request.user
            ).exists()

        return False
