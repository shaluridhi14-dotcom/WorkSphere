from rest_framework.permissions import BasePermission, SAFE_METHODS


class TaskPermission(BasePermission):

    def has_permission(self, request, view):

        user = request.user

        if not user or not user.is_authenticated:
            return False

        if user.role == 'admin':
            return True

        if user.role == 'manager':
            return True

        if user.role == 'employee':

            if request.method in SAFE_METHODS:
                return True

            return request.method == 'PATCH'

        return False

    def has_object_permission(self, request, view, obj):

        user = request.user

        if user.role == 'admin':
            return True

        if user.role == 'manager':
            return obj.project.manager_id == user.id

        if user.role == 'employee':

            if obj.assigned_to_id != user.id:
                return False

            if request.method in SAFE_METHODS:
                return True

            return request.method == 'PATCH'

        return False