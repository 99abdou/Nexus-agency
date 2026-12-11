from datetime import timedelta
from django.core.management.base import BaseCommand
from django.utils import timezone
from apps.demandes.models import Demande
from lib.email_service import envoyer_notification_demande_synchrone


class Command(BaseCommand):
    help = "Relance les notifications e-mail en attente ou en échec (hors processus HTTP)."

    def add_arguments(self, parser):
        parser.add_argument(
            '--include-echecs',
            action='store_true',
            help="Inclut également les demandes marquées en échec.",
        )
        parser.add_argument(
            '--min-age-seconds',
            type=int,
            default=30,
            help="Âge minimal en secondes pour traiter une demande en_attente.",
        )

    def handle(self, *args, **options):
        seuil = timezone.now() - timedelta(seconds=options['min_age_seconds'])
        etats = [Demande.EtatNotification.EN_ATTENTE]
        if options['include_echecs']:
            etats.append(Demande.EtatNotification.ECHEC)

        demandes = Demande.objects.filter(
            etat_notification__in=etats,
            created_at__lte=seuil,
        ).order_by('created_at')

        succes = 0
        echecs = 0
        for d in demandes:
            if envoyer_notification_demande_synchrone(d):
                succes += 1
            else:
                echecs += 1

        self.stdout.write(
            self.style.SUCCESS(f"Traitement terminé : {succes} envoyée(s), {echecs} échec(s).")
        )
