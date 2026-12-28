from django.contrib import admin
from django.utils.html import format_html
from apps.users.admin_mixins import ContenuEditorialAdminMixin
from .models import Realisation, RealisationVisuel, RealisationVideo


class RealisationVisuelInline(admin.TabularInline):
    model = RealisationVisuel
    extra = 1
    fields = ('ordre', 'media', 'legende')


class RealisationVideoInline(admin.TabularInline):
    model = RealisationVideo
    extra = 0
    fields = ('ordre', 'url_video', 'image_fixe', 'legende')


@admin.register(Realisation)
class RealisationAdmin(ContenuEditorialAdminMixin, admin.ModelAdmin):
    list_display = (
        'titre',
        'slug',
        'status',
        'est_maquette',
        'client',
        'autorisation_citation',
        'lien_previsualisation',
        'published_at',
    )
    list_filter = ('status', 'est_maquette', 'autorisation_citation', 'expertises')
    search_fields = ('titre', 'slug', 'client', 'contexte', 'mission')
    prepopulated_fields = {'slug': ('titre',)}
    filter_horizontal = ('expertises',)
    inlines = [RealisationVisuelInline, RealisationVideoInline]
    readonly_fields = ('published_at', 'created_at', 'updated_at', 'lien_previsualisation')

    fieldsets = (
        ('Identification et publication', {
            'fields': ('titre', 'slug', 'status', 'est_maquette', 'expertises', 'lien_previsualisation'),
        }),
        ('Client & Autorisation', {
            'fields': ('client', 'lieu', 'autorisation_citation'),
            'description': "La publication est bloquée si un client est cité sans autorisation explicite.",
        }),
        ('Récit du projet', {
            'fields': ('contexte', 'mission', 'livrables', 'credits'),
        }),
        ('SEO et partage', {
            'fields': ('seo_titre', 'seo_description', 'image_partage'),
        }),
        ('Dates', {
            'fields': ('published_at', 'created_at', 'updated_at'),
            'classes': ('collapse',),
        }),
    )

    @admin.display(description='Prévisualisation brouillon')
    def lien_previsualisation(self, obj):
        if not obj or not obj.pk:
            return 'Enregistrez pour générer le lien'
        from lib.preview import generer_token_previsualisation
        token = generer_token_previsualisation('realisation', obj.slug)
        url = f"/api/v1/preview/realisations/{obj.slug}/?token={token}"
        return format_html('<a href="{}" target="_blank">Ouvrir la prévisualisation JSON</a>', url)
