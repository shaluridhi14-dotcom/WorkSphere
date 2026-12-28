from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated
from rest_framework.exceptions import PermissionDenied, ValidationError

from .models import Team
from .serializers import TeamSerializer
from .permissions import TeamPermission


class TeamViewSet(viewsets.ModelViewSet):

    serializer_class = TeamSerializer

    permission_classes = [
        IsAuthenticated,
        TeamPermission,
    ]

    def get_queryset(self):

        user = self.request.user

        if user.role == 'admin':
            return Team.objects.all()

        if user.role == 'manager':
            return Team.objects.filter(manager=user)

        if user.role == 'employee':
            return Team.objects.filter(members=user)

        return Team.objects.none()

    def perform_create(self, serializer):

        user = self.request.user
        manager = serializer.validated_data.get('manager')
        members = serializer.validated_data.get('members', [])

        if user.role == 'manager':

            if manager and manager.id != user.id:
                raise PermissionDenied(
                    "Managers can create only their own teams."
                )

            manager = user

        elif user.role != 'admin':

            raise PermissionDenied(
                "You are not allowed to create teams."
            )

        if not manager or manager.role != 'manager':
            raise ValidationError({
                'manager': 'Team manager must have the Manager role.'
            })

        for member in members:
            if member.role != 'employee':
                raise ValidationError({
                    'members': 'Only employees can be added to a team.'
                })

        serializer.save(
            manager=manager,
            created_by=user
        )