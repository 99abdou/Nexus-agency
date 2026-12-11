from django import forms
from django.contrib import admin
from apps.users.admin_mixins import ContenuEditorialAdminMixin, AdminOnlyMixin
from .models import ReglageAccueil, ReglageAgence, ReglageSite


class ReglageAccueilForm(forms.ModelForm):
    class Meta:
        model = ReglageAccueil
        fields = '__all__'

    def clean_realisations_choisies(self):
        realisations = self.cleaned_data.get('realisations_choisies')
        if realisations and realisations.count() > 3:
            raise forms.ValidationError("Vous ne pouvez sélectionner que 3 réalisations au maximum.")
        return realisations


class SingletonAdminBase(admin.ModelAdmin):
    def has_add_permission(self, request):
        if self.model.objects.exists():
            return False
        return super().has_add_permission(request)

    def has_delete_permission(self, request, obj=None):
        return False


@admin.register(ReglageAccueil)
class ReglageAccueilAdmin(ContenuEditorialAdminMixin, SingletonAdminBase):
    form = ReglageAccueilForm
    filter_horizontal = ('realisations_choisies',)


@admin.register(ReglageAgence)
class ReglageAgenceAdmin(ContenuEditorialAdminMixin, SingletonAdminBase):
    pass


@admin.register(ReglageSite)
class ReglageSiteAdmin(AdminOnlyMixin, SingletonAdminBase):
    fieldsets = (
        ('Coordonnées publiques', {
            'fields': ('numero_whatsapp', 'email_public', 'message_whatsapp'),
        }),
        ('Mentions légales et confidentialité', {
            'fields': ('texte_confidentialite', 'duree_conservation'),
        }),
        ('Mesure d’audience', {
            'fields': ('mesure_activee',),
            'description': "Désactivée par défaut. Aucun événement n'est enregistré tant que cette case est décochée.",
        }),
    )
