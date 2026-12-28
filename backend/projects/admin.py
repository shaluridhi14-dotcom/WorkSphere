from django.contrib import admin
from .models import Project


@admin.register(Project)
class ProjectAdmin(admin.ModelAdmin):

    list_display = (
        'name',
        'manager',
        'priority',
        'status',
        'progress',
        'deadline',
    )

    list_filter = (
        'priority',
        'status',
    )

    search_fields = (
        'name',
        'description',
        'manager__email',
    )

    ordering = ('-created_at',)