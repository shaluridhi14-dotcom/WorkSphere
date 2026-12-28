
from rest_framework import serializers
from .models import Project


class ProjectSerializer(serializers.ModelSerializer):

    manager_name = serializers.CharField(
        source='manager.get_full_name',
        read_only=True
    )

    created_by_name = serializers.CharField(
        source='created_by.get_full_name',
        read_only=True
    )

    class Meta:
        model = Project

        fields = [
            'id',
            'name',
            'description',
            'manager',
            'manager_name',
            'deadline',
            'priority',
            'status',
            'progress',
            'created_by',
            'created_by_name',
            'created_at',
            'updated_at',
        ]

        read_only_fields = [
            'id',
            'created_by',
            'created_at',
            'updated_at',
        ]

    def validate_progress(self, value):

        if value < 0 or value > 100:
            raise serializers.ValidationError(
                "Progress must be between 0 and 100."
            )

        return value
