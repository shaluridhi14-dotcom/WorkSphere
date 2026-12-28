from rest_framework import serializers
from .models import Team


class TeamSerializer(serializers.ModelSerializer):

    manager_name = serializers.CharField(
        source='manager.get_full_name',
        read_only=True
    )
    manager_email = serializers.EmailField(
    source='manager.email',
    read_only=True
)

    members_details = serializers.SerializerMethodField()

    created_by_name = serializers.CharField(
        source='created_by.get_full_name',
        read_only=True
    )

    class Meta:
        model = Team
        fields = [
            'id',
            'name',
            'description',
            'manager',
            'manager_name',
            'manager_email',
            'members',
            'members_details',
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

    def get_members_details(self, obj):

        return [
            {
                'id': member.id,
                'name': member.get_full_name(),
                'email': member.email,
                'role': member.role,
            }
            for member in obj.members.all()
        ]