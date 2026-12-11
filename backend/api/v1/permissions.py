from rest_framework.permissions import BasePermission, SAFE_METHODS


class PublicReadOnly(BasePermission):
    """Autorise uniquement la lecture (GET, HEAD, OPTIONS) aux visiteurs."""

    def has_permission(self, request, view):
        return request.method in SAFE_METHODS


class IsAdminUser(BasePermission):
    """Réservé strictement aux comptes avec le rôle admin."""

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and getattr(request.user, 'is_admin', False)
        )


class IsAdminOrEditeur(BasePermission):
    """Réservé aux administrateurs et éditeurs (ex. prévisualisation des brouillons)."""

    def has_permission(self, request, view):
        if not (request.user and request.user.is_authenticated):
            return False
        return getattr(request.user, 'is_admin', False) or getattr(request.user, 'role', None) == 'editeur'


class IsAdminOrCommercial(BasePermission):
    """Réservé aux administrateurs et commerciaux (lecture des demandes et stats)."""

    def has_permission(self, request, view):
        if not (request.user and request.user.is_authenticated):
            return False
        return getattr(request.user, 'is_admin', False) or getattr(request.user, 'role', None) == 'commercial'
