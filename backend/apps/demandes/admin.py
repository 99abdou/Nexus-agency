from datetime import timedelta
from django.contrib import admin, messages
from django.utils import timezone
from django.utils.html import format_html
from apps.users.admin_mixins import DemandeAdminMixin
from .models import Demande

DELAI_ATTENTE_ALERTE_MINUTES = 5


@admin.register(Demande)
class DemandeAdmin(DemandeAdminMixin, admin.ModelAdmin):
    list_display = (
        'reference',
        'prestation',
        'nom',
        'ville',
        'etat_notification_badge',
        'notification_tentatives',
        'created_at',
    )
    list_filter = ('etat_notification', 'prestation', 'created_at')
    search_fields = ('reference', 'nom', 'organisation', 'ville', 'email', 'telephone')
    readonly_fields = (
        'reference',
        'idempotency_key',
        'payload_hash',
        'utilisateur',
        'nom',
        'prestation',
        'description',
        'email',
        'telephone',
        'organisation',
        'ville',
        'echeance',
        'budget_fcfa',
        'impression',
        'objets_textile',
        'evenement_campagne',
        'etat_notification',
        'derniere_erreur',
        'notification_tentatives',
        'notification_envoyee_at',
        'notification_maj_at',
        'created_at',
    )
    actions = ['relancer_notifications']

    def get_actions(self, request):
        actions = super().get_actions(request)
        if not getattr(request.user, 'is_admin', False):
            actions.pop('relancer_notifications', None)
            actions.pop('delete_selected', None)
        return actions

    def changelist_view(self, request, extra_context=None):
        seuil_attente = timezone.now() - timedelta(minutes=DELAI_ATTENTE_ALERTE_MINUTES)
        nb_echecs = Demande.objects.filter(etat_notification=Demande.EtatNotification.ECHEC).count()
        nb_bloquees = Demande.objects.filter(
            etat_notification=Demande.EtatNotification.EN_ATTENTE,
            created_at__lt=seuil_attente,
        ).count()
        if nb_echecs > 0 or nb_bloquees > 0:
            messages.warning(
                request,
                f"Alerte notification : {nb_echecs} en échec et {nb_bloquees} en attente depuis plus de {DELAI_ATTENTE_ALERTE_MINUTES} min.",
            )
        return super().changelist_view(request, extra_context=extra_context)

    @admin.display(description='Notification')
    def etat_notification_badge(self, obj):
        seuil_attente = timezone.now() - timedelta(minutes=DELAI_ATTENTE_ALERTE_MINUTES)
        if obj.etat_notification == Demande.EtatNotification.ENVOYEE:
            return format_html('<span style="color:#166534;font-weight:600;">Envoyée</span>')
        if obj.etat_notification == Demande.EtatNotification.ECHEC:
            return format_html('<span style="color:#b91c1c;font-weight:700;">⚠ Échec</span>')
        if obj.created_at < seuil_attente:
            return format_html('<span style="color:#b45309;font-weight:700;">⚠ En attente prolongée</span>')
        return format_html('<span style="color:#1d4ed8;">En attente</span>')

    @admin.action(description="Relancer l'envoi de notification e-mail")
    def relancer_notifications(self, request, queryset):
        if not getattr(request.user, 'is_admin', False):
            self.message_user(
                request,
                "Seul un administrateur peut relancer l'envoi des notifications.",
                level=messages.ERROR,
            )
            return
        from lib.email_service import envoyer_notification_demande_synchrone
        succes = 0
        echecs = 0
        for demande in queryset:
            if envoyer_notification_demande_synchrone(demande):
                succes += 1
            else:
                echecs += 1
        self.message_user(
            request,
            f"Relance terminée : {succes} envoyée(s), {echecs} échec(s).",
            level=messages.SUCCESS if echecs == 0 else messages.WARNING,
        )
