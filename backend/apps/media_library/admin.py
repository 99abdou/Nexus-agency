from django.contrib import admin
from django.utils.html import format_html
from apps.users.admin_mixins import ContenuEditorialAdminMixin
from .models import Media


@admin.register(Media)
class MediaAdmin(ContenuEditorialAdminMixin, admin.ModelAdmin):
    list_display = ('apercu', '__str__', 'alt', 'dimensions', 'point_focal', 'recadrage_actif', 'created_at')
    search_fields = ('titre', 'alt', 'fichier')
    readonly_fields = ('apercu_detail', 'largeur', 'hauteur', 'taille_octets', 'mime_type', 'fichier_recadre', 'created_at', 'updated_at')

    fieldsets = (
        ('Fichier et accessibilité', {
            'fields': ('titre', 'fichier', 'alt', 'apercu_detail'),
        }),
        ('Point focal et recadrage', {
            'fields': (('focal_x', 'focal_y'), ('crop_x', 'crop_y', 'crop_width', 'crop_height'), 'fichier_recadre'),
            'description': "Définissez le point focal (0.0 à 1.0) et éventuellement une zone de recadrage exacte en pixels.",
        }),
        ('Métadonnées techniques', {
            'fields': ('largeur', 'hauteur', 'taille_octets', 'mime_type', 'created_at', 'updated_at'),
            'classes': ('collapse',),
        }),
    )

    @admin.display(description='Aperçu')
    def apercu(self, obj):
        if obj.fichier:
            url = obj.url_publique
            return format_html(
                '<img src="{}" style="width:48px;height:48px;object-fit:cover;border-radius:4px;" />',
                url,
            )
        return '—'

    @admin.display(description='Aperçu actuel')
    def apercu_detail(self, obj):
        if obj.fichier:
            url = obj.url_publique
            return format_html(
                '<img src="{}" style="max-width:320px;max-height:200px;object-fit:contain;border:1px solid #ddd;border-radius:6px;" />',
                url,
            )
        return 'Aucun fichier'

    @admin.display(description='Dimensions')
    def dimensions(self, obj):
        if obj.largeur and obj.hauteur:
            return f"{obj.largeur} × {obj.hauteur} px"
        return '—'

    @admin.display(description='Point focal')
    def point_focal(self, obj):
        return f"({obj.focal_x:.2f}, {obj.focal_y:.2f})"

    @admin.display(description='Recadré', boolean=True)
    def recadrage_actif(self, obj):
        return bool(obj.fichier_recadre)
