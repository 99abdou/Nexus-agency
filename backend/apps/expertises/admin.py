from django.contrib import admin
from apps.users.admin_mixins import ContenuEditorialAdminMixin
from .models import Expertise


@admin.register(Expertise)
class ExpertiseAdmin(ContenuEditorialAdminMixin, admin.ModelAdmin):
    list_display = ('ordre', 'titre', 'slug', 'est_nexus_one', 'status', 'realisation_associee', 'updated_at')
    list_display_links = ('titre',)
    list_filter = ('status', 'est_nexus_one')
    search_fields = ('titre', 'slug', 'resume')
    prepopulated_fields = {'slug': ('titre',)}
    ordering = ('ordre', 'titre')

    fieldsets = (
        ('Contenu principal', {
            'fields': ('titre', 'slug', 'ordre', 'est_nexus_one', 'status', 'resume', 'livrables', 'realisation_associee'),
        }),
        ('Référencement (SEO)', {
            'fields': ('seo_titre', 'seo_description'),
        }),
    )
