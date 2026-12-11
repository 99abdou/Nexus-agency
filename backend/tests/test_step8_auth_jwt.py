import uuid
from django.contrib.auth import get_user_model
from django.test import Client, TestCase, override_settings
from rest_framework.test import APIClient

from apps.demandes.models import Demande
from scripts.seed import seed_all

User = get_user_model()


@override_settings(
    EMAIL_ASYNC_ENABLED=False,
    EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend',
)
class Step8AuthJwtTests(TestCase):
    def setUp(self):
        seed_all()
        self.api = APIClient()
        self.admin = User.objects.create_superuser(
            email='admin8@test.local', password='AdminPassword123!', nom='Admin 8'
        )
        self.editeur = User.objects.create_user(
            email='editeur8@test.local',
            password='EditorPassword123!',
            nom='Éditeur 8',
            role=User.Role.EDITEUR,
        )

    def test_register_client_creates_non_staff_client_and_blocks_role_escalation(self):
        # Tentative d'injection de champ 'role' refusée (422)
        bad_resp = self.api.post(
            '/api/v1/auth/register/',
            {
                'email': 'pirate@example.test',
                'nom': 'Pirate',
                'password': 'StrongPassword123!',
                'role': 'admin',
            },
            format='json',
        )
        self.assertEqual(bad_resp.status_code, 422)
        self.assertIn('role', bad_resp.json()['erreurs'])

        # Inscription client valide (201)
        resp = self.api.post(
            '/api/v1/auth/register/',
            {
                'email': 'client1@example.test',
                'nom': 'Aminata Diallo',
                'password': 'StrongPassword123!',
            },
            format='json',
        )
        self.assertEqual(resp.status_code, 201)
        body = resp.json()
        self.assertEqual(body['user']['role'], 'client')
        self.assertIn('access', body)
        self.assertIn('refresh', body)

        user = User.objects.get(email='client1@example.test')
        self.assertFalse(user.is_staff)
        self.assertFalse(user.is_superuser)
        self.assertTrue(user.is_client)

        # Le client ne peut pas accéder à /admin/
        web = Client()
        web.force_login(user)
        admin_resp = web.get('/admin/')
        self.assertEqual(admin_resp.status_code, 302)

    def test_strict_separation_client_login_vs_admin_login(self):
        client_user = User.objects.create_user(
            email='client2@example.test',
            password='ClientPassword123!',
            nom='Client 2',
            role=User.Role.CLIENT,
        )

        # Client sur /auth/login/ -> 200
        r_ok = self.api.post(
            '/api/v1/auth/login/',
            {'email': 'client2@example.test', 'password': 'ClientPassword123!'},
            format='json',
        )
        self.assertEqual(r_ok.status_code, 200)
        self.assertEqual(r_ok.json()['user']['role'], 'client')

        # Client sur /auth/admin/login/ -> 403
        r_forbidden = self.api.post(
            '/api/v1/auth/admin/login/',
            {'email': 'client2@example.test', 'password': 'ClientPassword123!'},
            format='json',
        )
        self.assertEqual(r_forbidden.status_code, 403)

        # Admin sur /auth/login/ -> 403
        r_admin_on_client = self.api.post(
            '/api/v1/auth/login/',
            {'email': 'admin8@test.local', 'password': 'AdminPassword123!'},
            format='json',
        )
        self.assertEqual(r_admin_on_client.status_code, 403)

        # Admin sur /auth/admin/login/ -> 200
        r_admin_ok = self.api.post(
            '/api/v1/auth/admin/login/',
            {'email': 'admin8@test.local', 'password': 'AdminPassword123!'},
            format='json',
        )
        self.assertEqual(r_admin_ok.status_code, 200)
        self.assertEqual(r_admin_ok.json()['user']['role'], 'admin')

        # Éditeur sur /auth/admin/login/ -> 200
        r_edit_ok = self.api.post(
            '/api/v1/auth/admin/login/',
            {'email': 'editeur8@test.local', 'password': 'EditorPassword123!'},
            format='json',
        )
        self.assertEqual(r_edit_ok.status_code, 200)
        self.assertEqual(r_edit_ok.json()['user']['role'], 'editeur')

    def test_jwt_me_refresh_devis_et_permissions_roles(self):
        reg = self.api.post(
            '/api/v1/auth/register/',
            {
                'email': 'client3@example.test',
                'nom': 'Mamadou Sow',
                'password': 'StrongPassword123!',
            },
            format='json',
        )
        tokens_client = reg.json()
        access_client = tokens_client['access']

        # Sans token -> 401 sur /auth/me/ et /auth/mes-demandes/
        self.assertEqual(self.api.get('/api/v1/auth/me/').status_code, 401)
        self.assertEqual(self.api.get('/api/v1/auth/mes-demandes/').status_code, 401)

        # Refresh token fonctionne
        ref_resp = self.api.post(
            '/api/v1/auth/refresh/',
            {'refresh': tokens_client['refresh']},
            format='json',
        )
        self.assertEqual(ref_resp.status_code, 200)
        self.assertIn('access', ref_resp.json())

        # Demande anonyme toujours autorisée (utilisateur=None)
        r_anon = self.api.post(
            '/api/v1/devis/',
            {
                'nom': 'Visiteur Anonyme',
                'prestation': 'audiovisuel',
                'description': 'Devis anonyme',
                'email': 'anon@example.test',
                'idempotencyKey': str(uuid.uuid4()),
            },
            format='json',
        )
        self.assertEqual(r_anon.status_code, 201)

        # Avec JWT client : /auth/me/ OK, /devis/ rattaché au compte, /mes-demandes/ isolé
        self.api.credentials(HTTP_AUTHORIZATION=f'Bearer {access_client}')
        me_resp = self.api.get('/api/v1/auth/me/')
        self.assertEqual(me_resp.status_code, 200)
        self.assertEqual(me_resp.json()['email'], 'client3@example.test')

        r_auth_devis = self.api.post(
            '/api/v1/devis/',
            {
                'nom': 'Mamadou Sow',
                'prestation': 'impression-edition',
                'description': 'Devis client connecté',
                'email': 'client3@example.test',
                'idempotencyKey': str(uuid.uuid4()),
            },
            format='json',
        )
        self.assertEqual(r_auth_devis.status_code, 201)
        ref_client = r_auth_devis.json()['reference']

        mes_demandes = self.api.get('/api/v1/auth/mes-demandes/')
        self.assertEqual(mes_demandes.status_code, 200)
        self.assertEqual(len(mes_demandes.json()), 1)
        self.assertEqual(mes_demandes.json()[0]['reference'], ref_client)

        # Un client ne peut pas appeler les endpoints admin (/statistiques/, /preview/token/)
        self.assertEqual(self.api.get('/api/v1/statistiques/').status_code, 403)
        self.assertEqual(
            self.api.post('/api/v1/preview/token/', {'type': 'realisation', 'slug': 'x'}, format='json').status_code,
            403,
        )

        # Avec JWT admin : /statistiques/ -> 200
        self.api.credentials()
        admin_login = self.api.post(
            '/api/v1/auth/admin/login/',
            {'email': 'admin8@test.local', 'password': 'AdminPassword123!'},
            format='json',
        ).json()
        self.api.credentials(HTTP_AUTHORIZATION=f"Bearer {admin_login['access']}")
        self.assertEqual(self.api.get('/api/v1/statistiques/').status_code, 200)

    def test_auth_login_rate_limit(self):
        for _ in range(5):
            r = self.api.post(
                '/api/v1/auth/login/',
                {'email': 'inconnu@example.test', 'password': 'wrong'},
                format='json',
                REMOTE_ADDR='192.0.2.55',
            )
            self.assertEqual(r.status_code, 401)

        r6 = self.api.post(
            '/api/v1/auth/login/',
            {'email': 'inconnu@example.test', 'password': 'wrong'},
            format='json',
            REMOTE_ADDR='192.0.2.55',
        )
        self.assertEqual(r6.status_code, 429)
