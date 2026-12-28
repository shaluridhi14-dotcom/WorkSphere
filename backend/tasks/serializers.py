
from rest_framework import serializers
from .models import Task


class TaskSerializer(serializers.ModelSerializer):

    assigned_to_name = serializers.CharField(
        source='assigned_to.get_full_name',
        read_only=True
    )

    project_name = serializers.CharField(
        source='project.name',
        read_only=True
    )

    created_by_name = serializers.CharField(
        source='created_by.get_full_name',
        read_only=True
    )

    class Meta:
        model = Task

        fields = [
            'id',
            'title',
            'description',
            'project',
            'project_name',
            'assigned_to',
            'assigned_to_name',
            'created_by',
            'created_by_name',
            'priority',
            'status',
            'deadline',
            'created_at',
            'updated_at',
        ]

        read_only_fields = [
            'id',
            'created_by',
            'created_at',
            'updated_at',
        ]
    def validate(self, attrs):

        request = self.context.get('request')

        if (
            request
            and request.user.is_authenticated
            and request.user.role == 'employee'
        ):

            if request.method != 'PATCH':
                raise serializers.ValidationError(
                    "Employees can only update task status using PATCH."
                )

            allowed_fields = {'status'}

            submitted_fields = set(self.initial_data.keys())

            if not submitted_fields.issubset(allowed_fields):
                raise serializers.ValidationError(
                    "Employees can only update task status."
                )

        return attrs