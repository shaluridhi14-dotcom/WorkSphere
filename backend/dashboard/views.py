from django.contrib.auth import get_user_model
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated

from projects.models import Project
from tasks.models import Task
from team.models import Team


User = get_user_model()


class DashboardStatsAPIView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request):

        user = request.user

        if user.role == 'admin':

            projects = Project.objects.all()
            tasks = Task.objects.all()

            total_employees = User.objects.filter(
                role='employee',
                is_active=True
            ).count()

            total_teams = Team.objects.count()

        elif user.role == 'manager':

            projects = Project.objects.filter(manager=user)

            tasks = Task.objects.filter(
                project__manager=user
            )

            total_employees = User.objects.filter(
                teams__manager=user,
                role='employee',
                is_active=True
            ).distinct().count()

            total_teams = Team.objects.filter(
                manager=user
            ).count()

        elif user.role == 'employee':

            tasks = Task.objects.filter(assigned_to=user)

            projects = Project.objects.filter(
                tasks__assigned_to=user
            ).distinct()

            total_employees = 0

            total_teams = Team.objects.filter(
                members=user
            ).count()

        else:
            return Response(
                {'error': 'Invalid user role.'},
                status=403
            )

        return Response({

            'role': user.role,

            'total_projects': projects.count(),

            'active_projects': projects.filter(
                status='in_progress'
            ).count(),

            'completed_projects': projects.filter(
                status='completed'
            ).count(),

            'total_tasks': tasks.count(),

            'pending_tasks': tasks.filter(
                status='pending'
            ).count(),

            'in_progress_tasks': tasks.filter(
                status='in_progress'
            ).count(),

            'completed_tasks': tasks.filter(
                status='completed'
            ).count(),

            'total_employees': total_employees,

            'total_teams': total_teams,

        })