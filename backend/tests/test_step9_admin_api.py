import uuid
from django.contrib.auth import get_user_model
from django.test import TestCase, override_settings
from rest_framework.test import APIClient

from apps.demandes.models import Demande
from apps.expertises.models import StatutPublication
from apps.realisations.models import Realisation
from scripts.seed import seed_all

User = get_user_model()


@override_settings(
    EMAIL_ASYNC_ENABLED=False,
    EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend',
)
class Step9AdminApiTests(TestCase):
    def setUp(self):
        seed_all()
        self.api = APIClient()
        self.admin = User.objects.create_superuser(
            email='admin9@test.local', password='Password123!', nom='Admin 9'
        )
        self.editeur = User.objects.create_user(
            email='editeur9@test.local', password='Password123!', nom='Éditeur 9', role=User.Role.EDITEUR
        )
        self.commercial = User.objects.create_user(
            email='comm9@test.local', password='Password123!', nom='Commercial 9', role=User.Role.COMMERCIAL
        )
        self.client_user = User.objects.create_user(
            email='client9@test.local', password='Password123!', nom='Client 9', role=User.Role.CLIENT
        )
        self.demande = Demande.objects.create(
            reference='NX-2026-ADM001',
            idempotency_key=uuid.uuid4(),
            payload_hash='h',
            nom='Client Test',
            prestation='impression-edition',
            description='Test',
            telephone='770001122',
            etat_notification=Demande.EtatNotification.ECHEC,
            derniere_erreur='Erreur test',
        )
        self.draft = Realisation.objects.create(
            titre='Brouillon 9', slug='brouillon-9', status=StatutPublication.BROUILLON
        )

    def test_client_and_anonymous_blocked_on_all_admin_endpoints(self):
        for url in (
            '/api/v1/admin/demandes/',
            '/api/v1/admin/notifications/',
            '/api/v1/admin/realisations/',
            '/api/v1/admin/expertises/',
            '/api/v1/admin/medias/',
            '/api/v1/admin/users/',
            '/api/v1/admin/reglages/',
        ):
            self.assertEqual(self.api.get(url).status_code, 401)
            self.api.force_authenticate(user=self.client_user)
            self.assertEqual(self.api.get(url).status_code, 403)
            self.api.force_authenticate(user=None)

    def test_editeur_rbac_on_admin_endpoints(self):
        self.api.force_authenticate(user=self.editeur)
        # Autorisé sur contenus & brouillons
        self.assertEqual(self.api.get('/api/v1/admin/realisations/').status_code, 200)
        self.assertEqual(self.api.get('/api/v1/admin/expertises/').status_code, 200)
        self.assertEqual(self.api.get('/api/v1/admin/medias/').status_code, 200)

        # Règle publication client bloquée via API admin aussi
        bad_pub = self.api.patch(
            f'/api/v1/admin/realisations/{self.draft.pk}/',
            {'client': 'Client Privé', 'autorisation_citation': False, 'status': 'publie'},
            format='json',
        )
        self.assertEqual(bad_pub.status_code, 400)

        # Interdit sur demandes, notifications, users et réglage site
        self.assertEqual(self.api.get('/api/v1/admin/demandes/').status_code, 403)
        self.assertEqual(self.api.get('/api/v1/admin/notifications/').status_code, 403)
        self.assertEqual(self.api.get('/api/v1/admin/users/').status_code, 403)
        self.assertEqual(
            self.api.patch('/api/v1/admin/reglages/', {'site': {'mesure_activee': True}}, format='json').status_code,
            403,
        )

    def test_commercial_rbac_on_admin_endpoints(self):
        self.api.force_authenticate(user=self.commercial)
        # Lecture demandes & notifications OK, suppression & relance 403
        d_resp = self.api.get('/api/v1/admin/demandes/')
        self.assertEqual(d_resp.status_code, 200)
        self.assertEqual(d_resp.json()['alertes']['nb_echecs'], 1)
        n_resp = self.api.get('/api/v1/admin/notifications/')
        self.assertEqual(n_resp.status_code, 200)
        self.assertEqual(n_resp.json()['total_nouvelles'], 1)
        self.assertEqual(n_resp.json()['notifications'][0]['reference'], self.demande.reference)
        self.assertTrue(n_resp.json()['notifications'][0]['est_nouvelle'])
        self.assertEqual(self.api.delete(f'/api/v1/admin/demandes/{self.demande.pk}/').status_code, 403)
        self.assertEqual(self.api.post(f'/api/v1/admin/demandes/{self.demande.pk}/relancer/').status_code, 403)

        # Lecture réalisations : ne voit PAS les brouillons
        r_resp = self.api.get('/api/v1/admin/realisations/')
        self.assertEqual(r_resp.status_code, 200)
        slugs = [r['slug'] for r in r_resp.json()]
        self.assertNotIn('brouillon-9', slugs)
        self.assertEqual(self.api.post('/api/v1/admin/realisations/', {'titre': 'X'}, format='json').status_code, 403)
        self.assertEqual(self.api.get('/api/v1/admin/users/').status_code, 403)

    def test_admin_can_retry_delete_manage_users_and_site_settings(self):
        self.api.force_authenticate(user=self.admin)

        # Relancer notification
        relance = self.api.post(f'/api/v1/admin/demandes/{self.demande.pk}/relancer/')
        self.assertEqual(relance.status_code, 200)
        self.assertTrue(relance.json()['succes'])
        self.assertEqual(relance.json()['demande']['etat_notification'], 'envoyee')

        # Modifier ReglageSite
        patch_site = self.api.patch(
            '/api/v1/admin/reglages/',
            {'site': {'mesure_activee': True}},
            format='json',
        )
        self.assertEqual(patch_site.status_code, 200)
        self.assertTrue(patch_site.json()['site']['mesure_activee'])

        # Créer un utilisateur éditeur via API
        u_resp = self.api.post(
            '/api/v1/admin/users/',
            {
                'email': 'nouveau@test.local',
                'nom': 'Nouveau Editeur',
                'role': 'editeur',
                'password': 'StrongPassword123!',
            },
            format='json',
        )
        self.assertEqual(u_resp.status_code, 201)

        # Supprimer la demande
        self.assertEqual(self.api.delete(f'/api/v1/admin/demandes/{self.demande.pk}/').status_code, 204)

    def test_dashboard_notes_traitement_et_export_csv(self):
        # Éditeur sur dashboard ne reçoit pas les demandes
        self.api.force_authenticate(user=self.editeur)
        dash_ed = self.api.get('/api/v1/admin/dashboard/?periode=30')
        self.assertEqual(dash_ed.status_code, 200)
        self.assertNotIn('dernieres_demandes', dash_ed.json())
        self.assertIn('realisations_publiees', dash_ed.json())

        # Commercial : dashboard, traitement statut/assignation, note interne, export CSV
        self.api.force_authenticate(user=self.commercial)
        dash_comm = self.api.get('/api/v1/admin/dashboard/?periode=7')
        self.assertEqual(dash_comm.status_code, 200)
        self.assertEqual(dash_comm.json()['demandes_recues'], 1)
        self.assertEqual(dash_comm.json()['a_traiter'], 1)

        patch_resp = self.api.patch(
            f'/api/v1/admin/demandes/{self.demande.pk}/',
            {'statut_commercial': 'en_cours', 'assignee_a': self.commercial.pk},
            format='json',
        )
        self.assertEqual(patch_resp.status_code, 200)
        self.assertEqual(patch_resp.json()['statut_commercial'], 'en_cours')
        self.assertEqual(patch_resp.json()['assignee_a'], self.commercial.pk)

        note_resp = self.api.post(
            f'/api/v1/admin/demandes/{self.demande.pk}/notes/',
            {'contenu': 'Client rappelé à 10h.'},
            format='json',
        )
        self.assertEqual(note_resp.status_code, 201)
        self.assertEqual(len(note_resp.json()['notes_internes']), 1)
        self.assertTrue(len(note_resp.json()['historique']) >= 3)

        csv_resp = self.api.get('/api/v1/admin/demandes/export-csv/')
        self.assertEqual(csv_resp.status_code, 200)
        self.assertIn('NX-2026-ADM001', csv_resp.content.decode('utf-8'))

        # Liste équipe accessible pour assignation
        eq_resp = self.api.get('/api/v1/admin/equipe/')
        self.assertEqual(eq_resp.status_code, 200)
        self.assertTrue(len(eq_resp.json()) >= 2)

        # Filtre assignee_a=me
        mine_resp = self.api.get('/api/v1/admin/demandes/?assignee_a=me')
        self.assertEqual(mine_resp.status_code, 200)
        self.assertEqual(len(mine_resp.json()['results']), 1)

        # Échange commercial
        ech_resp = self.api.post(
            f'/api/v1/admin/demandes/{self.demande.pk}/echanges/',
            {'canal': 'whatsapp', 'resume': 'Client intéressé par 500 exemplaires.'},
            format='json',
        )
        self.assertEqual(ech_resp.status_code, 201)
        self.assertEqual(len(ech_resp.json()['echanges']), 1)

        # Proposition commerciale : création + changement statut + suppression
        prop_resp = self.api.post(
            f'/api/v1/admin/demandes/{self.demande.pk}/propositions/',
            {'titre': 'Devis v1', 'montant_fcfa': 450000, 'statut': 'brouillon'},
            format='json',
        )
        self.assertEqual(prop_resp.status_code, 201)
        prop_id = prop_resp.json()['propositions'][0]['id']
        prop_patch = self.api.patch(
            f'/api/v1/admin/demandes/{self.demande.pk}/propositions/{prop_id}/',
            {'statut': 'envoyee'},
            format='json',
        )
        self.assertEqual(prop_patch.status_code, 200)
        self.assertEqual(prop_patch.json()['propositions'][0]['statut'], 'envoyee')

        # Rappel commercial : création + marquer effectué + suppression
        rap_resp = self.api.post(
            f'/api/v1/admin/demandes/{self.demande.pk}/rappels/',
            {'date_rappel': '2026-12-30T10:00:00Z', 'motif': 'Relancer pour signature'},
            format='json',
        )
        self.assertEqual(rap_resp.status_code, 201)
        rap_id = rap_resp.json()['rappels'][0]['id']
        rap_patch = self.api.patch(
            f'/api/v1/admin/demandes/{self.demande.pk}/rappels/{rap_id}/',
            {'effectue': True},
            format='json',
        )
        self.assertEqual(rap_patch.status_code, 200)
        self.assertTrue(rap_patch.json()['rappels'][0]['effectue'])
        self.assertEqual(
            self.api.delete(f'/api/v1/admin/demandes/{self.demande.pk}/rappels/{rap_id}/').status_code,
            200,
        )
        self.assertEqual(
            self.api.delete(f'/api/v1/admin/demandes/{self.demande.pk}/propositions/{prop_id}/').status_code,
            200,
        )
