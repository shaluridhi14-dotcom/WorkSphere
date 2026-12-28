from rest_framework import viewsets
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.permissions import IsAuthenticated

from .models import Task
from .serializers import TaskSerializer
from .permissions import TaskPermission


class TaskViewSet(viewsets.ModelViewSet):

    serializer_class = TaskSerializer

    permission_classes = [
        IsAuthenticated,
        TaskPermission,
    ]

    def get_queryset(self):

        user = self.request.user

        if user.role == 'admin':
            return Task.objects.all()

        if user.role == 'manager':
            return Task.objects.filter(
                project__manager=user
            )

        if user.role == 'employee':
            return Task.objects.filter(
                assigned_to=user
            )

        return Task.objects.none()

    def perform_create(self, serializer):

        user = self.request.user

        project = serializer.validated_data['project']

        assigned_to = serializer.validated_data.get('assigned_to')

        # Manager can create tasks only in their own projects
        if user.role == 'manager':

            if project.manager_id != user.id:
                raise PermissionDenied(
                    "You can create tasks only in your own projects."
                )

        # Only Admin and Manager can create tasks
        elif user.role != 'admin':

            raise PermissionDenied(
                "You are not allowed to create tasks."
            )

        # Tasks can only be assigned to employees
        if assigned_to and assigned_to.role != 'employee':

            raise ValidationError({
                'assigned_to': 'Tasks can only be assigned to employees.'
            })

        serializer.save(created_by=user)