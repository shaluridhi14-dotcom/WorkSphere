
from django.contrib import admin
from .models import Team


@admin.register(Team)
class TeamAdmin(admin.ModelAdmin):

    list_display = (
        'name',
        'manager',
        'created_by',
        'created_at',
    )

    list_filter = (
        'manager',
        'created_at',
    )

    search_fields = (
        'name',
        'description',
        'manager__email',
    )

    filter_horizontal = ('members',)

    ordering = ('-created_at',)
