
from django.contrib import admin
from .models import Task


@admin.register(Task)
class TaskAdmin(admin.ModelAdmin):

    list_display = (
        'title',
        'project',
        'assigned_to',
        'priority',
        'status',
        'deadline',
        'created_by',
    )

    list_filter = (
        'priority',
        'status',
        'project',
    )

    search_fields = (
        'title',
        'description',
        'assigned_to__email',
        'project__name',
    )

    ordering = ('-created_at',)
