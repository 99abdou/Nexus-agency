from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from django.contrib.auth.models import Group
from .models import User
from .admin_mixins import AdminOnlyMixin

# Désactiver la gestion brute des Groupes dans l'admin (les rôles sont gérés via User.role)
try:
    admin.site.unregister(Group)
except admin.sites.NotRegistered:
    pass


@admin.register(User)
class UserAdmin(AdminOnlyMixin, BaseUserAdmin):
    list_display = ('email', 'nom', 'role', 'is_active', 'date_joined')
    list_filter = ('role', 'is_active')
    search_fields = ('email', 'nom')
    ordering = ('email',)

    fieldsets = (
        (None, {'fields': ('email', 'password')}),
        ('Informations personnelles', {'fields': ('nom',)}),
        ('Rôle et statut', {'fields': ('role', 'is_active')}),
        ('Dates importantes', {'fields': ('last_login', 'date_joined')}),
    )
    add_fieldsets = (
        (None, {
            'classes': ('wide',),
            'fields': ('email', 'nom', 'role', 'password1', 'password2', 'is_active'),
        }),
    )

    def save_model(self, request, obj, form, change):
        # Les comptes client n'accèdent jamais à /admin/ ; les comptes staff
        # (admin, editeur, commercial) ont leurs permissions filtrées par leur rôle.
        obj.is_staff = obj.role != User.Role.CLIENT
        obj.is_superuser = obj.role == User.Role.ADMIN
        super().save_model(request, obj, form, change)
