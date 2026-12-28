
from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated

from .models import Project
from .serializers import ProjectSerializer
from .permissions import ProjectPermission


class ProjectViewSet(viewsets.ModelViewSet):

    serializer_class = ProjectSerializer

    permission_classes = [
        IsAuthenticated,
        ProjectPermission,
    ]

    def get_queryset(self):

        user = self.request.user

        if user.role == 'admin':
            return Project.objects.all()

        if user.role == 'manager':
            return Project.objects.filter(
                manager=user
            )

        if user.role == 'employee':
            return Project.objects.filter(
                tasks__assigned_to=user
            ).distinct()

        return Project.objects.none()

    def perform_create(self, serializer):

        serializer.save(
            created_by=self.request.user
        )
