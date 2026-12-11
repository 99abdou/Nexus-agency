from django.contrib import admin
from apps.expertises.models import StatutPublication


class RoleAdminMixin:
    """Mixin RBAC strict côté serveur pour Django Admin."""

    def _is_admin(self, request):
        return request.user.is_authenticated and getattr(request.user, 'is_admin', False)

    def _is_editeur_only(self, request):
        return (
            request.user.is_authenticated
            and not self._is_admin(request)
            and getattr(request.user, 'role', None) == 'editeur'
        )

    def _is_commercial_only(self, request):
        return (
            request.user.is_authenticated
            and not self._is_admin(request)
            and getattr(request.user, 'role', None) == 'commercial'
        )


class ContenuEditorialAdminMixin(RoleAdminMixin):
    """
    Pour Expertise, Realisation, Media, ReglageAccueil, ReglageAgence :
    - Admin & Éditeur : Gérer (publiés et brouillons)
    - Commercial : Lire uniquement (et uniquement les contenus publiés si le modèle a `status`)
    """

    def has_module_permission(self, request):
        return self._is_admin(request) or self._is_editeur_only(request) or self._is_commercial_only(request)

    def has_view_permission(self, request, obj=None):
        if self._is_admin(request) or self._is_editeur_only(request):
            return True
        if self._is_commercial_only(request):
            if obj is not None and hasattr(obj, 'status'):
                return obj.status == StatutPublication.PUBLIE
            return True
        return False

    def has_add_permission(self, request):
        return self._is_admin(request) or self._is_editeur_only(request)

    def has_change_permission(self, request, obj=None):
        return self._is_admin(request) or self._is_editeur_only(request)

    def has_delete_permission(self, request, obj=None):
        return self._is_admin(request) or self._is_editeur_only(request)

    def get_queryset(self, request):
        qs = super().get_queryset(request)
        if self._is_commercial_only(request) and hasattr(self.model, 'status'):
            return qs.filter(status=StatutPublication.PUBLIE)
        return qs


class DemandeAdminMixin(RoleAdminMixin):
    """
    Pour Demande :
    - Éditeur : Aucun accès
    - Commercial : Lire uniquement
    - Admin : Lire et supprimer (+ relance notification)
    """

    def has_module_permission(self, request):
        return self._is_admin(request) or self._is_commercial_only(request)

    def has_view_permission(self, request, obj=None):
        return self._is_admin(request) or self._is_commercial_only(request)

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return self._is_admin(request)


class StatistiquesAdminMixin(RoleAdminMixin):
    """
    Pour Evenement / Statistiques :
    - Éditeur : Aucun accès
    - Commercial & Admin : Lire uniquement
    """

    def has_module_permission(self, request):
        return self._is_admin(request) or self._is_commercial_only(request)

    def has_view_permission(self, request, obj=None):
        return self._is_admin(request) or self._is_commercial_only(request)

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False


class AdminOnlyMixin(RoleAdminMixin):
    """
    Pour User et ReglageSite :
    - Admin uniquement
    """

    def has_module_permission(self, request):
        return self._is_admin(request)

    def has_view_permission(self, request, obj=None):
        return self._is_admin(request)

    def has_add_permission(self, request):
        return self._is_admin(request)

    def has_change_permission(self, request, obj=None):
        return self._is_admin(request)

    def has_delete_permission(self, request, obj=None):
        return self._is_admin(request)
