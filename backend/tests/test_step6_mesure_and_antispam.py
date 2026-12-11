import uuid
from django.contrib.auth import get_user_model
from django.test import Client, TestCase, override_settings
from rest_framework.test import APIClient

from apps.demandes.models import Demande
from apps.evenements.models import Evenement, RateLimitBucket
from apps.site_settings.models import ReglageSite
from scripts.seed import seed_all

User = get_user_model()


@override_settings(
    EMAIL_ASYNC_ENABLED=False,
    EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend',
)
class Step6MesureAndAntiSpamTests(TestCase):
    def setUp(self):
        seed_all()
        self.api_client = APIClient()
        self.admin = User.objects.create_superuser(
            email='admin6@test.local', password='Password123!', nom='Admin 6'
        )
        self.commercial = User.objects.create_user(
            email='comm6@test.local', password='Password123!', nom='Comm 6', role=User.Role.COMMERCIAL
        )
        self.editeur = User.objects.create_user(
            email='edit6@test.local', password='Password123!', nom='Edit 6', role=User.Role.EDITEUR
        )

    def test_mesure_desactivee_par_defaut_n_enregistre_aucun_evenement(self):
        reglage = ReglageSite.charger()
        self.assertFalse(reglage.mesure_activee)

        # Appel /api/v1/mesure/ -> non enregistré
        r_vue = self.api_client.post(
            '/api/v1/mesure/',
            {'type': 'fiche_vue', 'cible_type': 'expertise', 'cible_slug': 'audiovisuel'},
            format='json',
        )
        self.assertEqual(r_vue.status_code, 200)
        self.assertFalse(r_vue.json()['enregistre'])

        # Appel /api/v1/devis/ -> demande sauvée, mais aucun événement demande_envoyee
        r_devis = self.api_client.post(
            '/api/v1/devis/',
            {
                'nom': 'Visiteur Mesure Off',
                'prestation': 'audiovisuel',
                'description': 'Test mesure off',
                'email': 'off@example.test',
                'idempotencyKey': str(uuid.uuid4()),
            },
            format='json',
        )
        self.assertEqual(r_devis.status_code, 201)
        self.assertEqual(Demande.objects.count(), 1)
        self.assertEqual(Evenement.objects.count(), 0)

    def test_visites_whatsapp_et_demandes_comptes_separement(self):
        """Test obligatoire : visites, clics WhatsApp et demandes comptés séparément."""
        reglage = ReglageSite.charger()
        reglage.mesure_activee = True
        reglage.save()

        # Rejet demande_envoyee sur /api/v1/mesure/
        r_forged = self.api_client.post(
            '/api/v1/mesure/',
            {'type': 'demande_envoyee', 'cible_type': 'site'},
            format='json',
        )
        self.assertEqual(r_forged.status_code, 422)

        # 2 vues expertise, 1 vue réalisation, 3 clics WhatsApp, 1 demande réelle
        for _ in range(2):
            self.assertEqual(
                self.api_client.post(
                    '/api/v1/mesure/',
                    {'type': 'fiche_vue', 'cible_type': 'expertise', 'cible_slug': 'impression-edition'},
                    format='json',
                ).status_code,
                201,
            )
        self.assertEqual(
            self.api_client.post(
                '/api/v1/mesure/',
                {'type': 'fiche_vue', 'cible_type': 'realisation', 'cible_slug': 'film-institutionnel-port-ndar'},
                format='json',
            ).status_code,
            201,
        )
        for _ in range(4):
            self.assertEqual(
                self.api_client.post(
                    '/api/v1/mesure/',
                    {'type': 'fiche_vue', 'cible_type': 'site'},
                    format='json',
                ).status_code,
                201,
            )
        for _ in range(3):
            self.assertEqual(
                self.api_client.post(
                    '/api/v1/mesure/',
                    {'type': 'clic_whatsapp', 'cible_type': 'site'},
                    format='json',
                ).status_code,
                201,
            )
        self.assertEqual(
            self.api_client.post(
                '/api/v1/devis/',
                {
                    'nom': 'Client Stats',
                    'prestation': 'impression-edition',
                    'description': 'Devis stats',
                    'telephone': '+221772223344',
                    'idempotencyKey': str(uuid.uuid4()),
                },
                format='json',
            ).status_code,
            201,
        )

        # Visiteur (401/403) et éditeur (403) refusés sur /api/v1/statistiques/ et /admin/statistiques/
        self.assertIn(self.api_client.get('/api/v1/statistiques/').status_code, (401, 403))
        self.api_client.force_authenticate(user=self.editeur)
        self.assertEqual(self.api_client.get('/api/v1/statistiques/').status_code, 403)

        # Commercial autorisé
        self.api_client.force_authenticate(user=self.commercial)
        stats_resp = self.api_client.get('/api/v1/statistiques/')
        self.assertEqual(stats_resp.status_code, 200)
        stats = stats_resp.json()
        self.assertEqual(stats['fuseau_horaire'], 'Africa/Dakar')
        self.assertIn("ne prouve pas qu'une conversation a commencé", stats['avertissement_whatsapp'])
        ligne = stats['lignes_mensuelles'][0]
        self.assertEqual(ligne['vues_expertises'], 2)
        self.assertEqual(ligne['vues_realisations'], 1)
        self.assertEqual(ligne['vues_site'], 4)
        self.assertEqual(ligne['clics_whatsapp'], 3)
        self.assertEqual(ligne['demandes_confirmees'], 1)

        # Vue HTML Admin Statistiques
        web_client = Client()
        web_client.force_login(self.editeur)
        self.assertEqual(web_client.get('/admin/statistiques/').status_code, 403)
        web_client.force_login(self.commercial)
        html_resp = web_client.get('/admin/statistiques/')
        self.assertEqual(html_resp.status_code, 200)
        self.assertContains(html_resp, "Vues site (général)")
        self.assertContains(html_resp, "ne prouve pas qu&#x27;une conversation a commencé")

    def test_antispam_honeypot_et_rate_limit_sans_ip_en_clair(self):
        # Honeypot rempli -> refusé
        r_bot = self.api_client.post(
            '/api/v1/devis/',
            {
                'nom': 'Bot',
                'prestation': 'audiovisuel',
                'description': 'Spam',
                'email': 'bot@example.test',
                'website': 'http://spam.invalid',
                'idempotencyKey': str(uuid.uuid4()),
            },
            format='json',
            REMOTE_ADDR='198.51.100.42',
        )
        self.assertEqual(r_bot.status_code, 422)
        self.assertEqual(Demande.objects.count(), 0)

        # Vérifier qu'aucune IP en clair n'est stockée dans RateLimitBucket
        buckets = list(RateLimitBucket.objects.values_list('cle_hachee', flat=True))
        self.assertTrue(len(buckets) >= 1)
        for cle in buckets:
            self.assertNotIn('198.51.100.42', cle)
            self.assertEqual(len(cle), 64)

        # Dépasser la limite (5 tentatives max -> 1 déjà faite ci-dessus, donc 4 OK puis 429)
        for i in range(4):
            r = self.api_client.post(
                '/api/v1/devis/',
                {
                    'nom': f'User {i}',
                    'prestation': 'audiovisuel',
                    'description': 'Test limite',
                    'email': f'u{i}@example.test',
                    'idempotencyKey': str(uuid.uuid4()),
                },
                format='json',
                REMOTE_ADDR='198.51.100.42',
            )
            self.assertEqual(r.status_code, 201)

        r_blocked = self.api_client.post(
            '/api/v1/devis/',
            {
                'nom': 'Trop rapide',
                'prestation': 'audiovisuel',
                'description': 'Test 429',
                'email': 'blocked@example.test',
                'idempotencyKey': str(uuid.uuid4()),
            },
            format='json',
            REMOTE_ADDR='198.51.100.42',
        )
        self.assertEqual(r_blocked.status_code, 429)

    def test_admin_login_rate_limit(self):
        web = Client()
        for _ in range(5):
            r = web.post('/admin/login/', {'username': 'x@test.local', 'password': 'bad'}, REMOTE_ADDR='203.0.113.9')
            self.assertIn(r.status_code, (200, 302, 403))
        r6 = web.post('/admin/login/', {'username': 'x@test.local', 'password': 'bad'}, REMOTE_ADDR='203.0.113.9')
        self.assertEqual(r6.status_code, 429)
