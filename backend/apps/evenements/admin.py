from django.contrib import admin
from django.utils.html import format_html
from apps.users.admin_mixins import StatistiquesAdminMixin
from .models import Evenement


@admin.register(Evenement)
class EvenementAdmin(StatistiquesAdminMixin, admin.ModelAdmin):
    list_display = ('created_at', 'type', 'cible_type', 'cible_slug', 'expertise', 'realisation')
    list_filter = ('type', 'cible_type', 'created_at')
    search_fields = ('cible_slug',)
    readonly_fields = ('type', 'cible_type', 'cible_slug', 'expertise', 'realisation', 'created_at')
    date_hierarchy = 'created_at'
