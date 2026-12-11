import uuid
from datetime import timedelta
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.core import mail
from django.core.management import call_command
from django.test import Client, TestCase, override_settings
from django.utils import timezone
from rest_framework.test import APIClient

from apps.demandes.models import Demande
from scripts.seed import seed_all

User = get_user_model()


@override_settings(
    EMAIL_ASYNC_ENABLED=False,
    EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend',
    NOTIFICATION_EMAIL='test-nexus@example.invalid',
)
class Step5NotificationsTests(TestCase):
    def setUp(self):
        seed_all()
        self.api_client = APIClient()
        self.admin = User.objects.create_superuser(
            email='admin5@test.local', password='Password123!', nom='Admin 5'
        )

    def test_notification_contient_seulement_prestation_et_reference(self):
        payload = {
            'nom': 'Secret Person Name',
            'prestation': 'impression-edition',
            'description': 'Description très confidentielle avec 77 999 88 77.',
            'email': 'client-prive@example.test',
            'idempotencyKey': str(uuid.uuid4()),
        }
        with self.captureOnCommitCallbacks(execute=True):
            resp = self.api_client.post('/api/v1/devis/', payload, format='json')
        self.assertEqual(resp.status_code, 201)
        ref = resp.json()['reference']

        self.assertEqual(len(mail.outbox), 1)
        email_msg = mail.outbox[0]
        self.assertEqual(email_msg.to, ['test-nexus@example.invalid'])
        self.assertIn(ref, email_msg.body)
        self.assertIn('impression-edition', email_msg.body)
        # Aucune donnée personnelle dans l'e-mail
        self.assertNotIn('Secret Person Name', email_msg.body)
        self.assertNotIn('client-prive@example.test', email_msg.body)
        self.assertNotIn('confidentielle', email_msg.body)

        demande = Demande.objects.get(reference=ref)
        self.assertEqual(demande.etat_notification, Demande.EtatNotification.ENVOYEE)

    def test_echec_email_conserve_demande_alerte_admin_et_relance(self):
        """Test obligatoire : échec e-mail -> demande conservée, alerte admin, relance OK."""
        payload = {
            'nom': 'Client Résilience',
            'prestation': 'evenementiel-stands-signaletique',
            'description': 'Stand 24m² Dakar.',
            'email': 'resilience@example.test',
            'telephone': '+221771112233',
            'idempotencyKey': str(uuid.uuid4()),
        }

        erreur_avec_pii = RuntimeError("SMTP refused for resilience@example.test tel +221771112233")
        with patch('lib.email_service.DjangoEmailAdapter.envoyer', side_effect=erreur_avec_pii):
            with self.captureOnCommitCallbacks(execute=True):
                resp = self.api_client.post('/api/v1/devis/', payload, format='json')

        # Réponse au visiteur reste un succès
        self.assertEqual(resp.status_code, 201)
        ref = resp.json()['reference']
        demande = Demande.objects.get(reference=ref)
        self.assertEqual(demande.etat_notification, Demande.EtatNotification.ECHEC)
        self.assertNotIn('resilience@example.test', demande.derniere_erreur)
        self.assertNotIn('771112233', demande.derniere_erreur)
        self.assertIn('[EMAIL_MASQUE]', demande.derniere_erreur)

        # Alerte visible dans l'administration
        admin_client = Client()
        admin_client.force_login(self.admin)
        list_resp = admin_client.get('/admin/demandes/demande/')
        self.assertEqual(list_resp.status_code, 200)
        self.assertContains(list_resp, 'Alerte notification : 1 en échec')

        # Relance depuis l'administration réussit lorsque le service e-mail remarche
        relance_resp = admin_client.post(
            '/admin/demandes/demande/',
            {
                'action': 'relancer_notifications',
                '_selected_action': [str(demande.pk)],
            },
            follow=True,
        )
        self.assertEqual(relance_resp.status_code, 200)
        demande.refresh_from_db()
        self.assertEqual(demande.etat_notification, Demande.EtatNotification.ENVOYEE)
        self.assertEqual(demande.derniere_erreur, '')

    def test_alerte_attente_prolongee_et_commande_relance(self):
        demande = Demande.objects.create(
            reference='NX-2026-WAIT01',
            idempotency_key=uuid.uuid4(),
            payload_hash='hash',
            nom='Client Attente',
            prestation='audiovisuel',
            description='Test',
            telephone='770001122',
            etat_notification=Demande.EtatNotification.EN_ATTENTE,
        )
        Demande.objects.filter(pk=demande.pk).update(
            created_at=timezone.now() - timedelta(minutes=10)
        )

        admin_client = Client()
        admin_client.force_login(self.admin)
        resp = admin_client.get('/admin/demandes/demande/')
        self.assertContains(resp, '1 en attente depuis plus de 5 min')

        call_command('process_pending_notifications', '--min-age-seconds=60')
        demande.refresh_from_db()
        self.assertEqual(demande.etat_notification, Demande.EtatNotification.ENVOYEE)
