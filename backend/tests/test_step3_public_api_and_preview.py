from django.contrib.auth import get_user_model
from django.test import TestCase, override_settings
from rest_framework.test import APIClient

from apps.expertises.models import Expertise, StatutPublication
from apps.realisations.models import Realisation
from scripts.seed import seed_all

User = get_user_model()


class Step3PublicApiAndPreviewTests(TestCase):
    def setUp(self):
        seed_all()
        self.client = APIClient()
        self.admin = User.objects.create_superuser(
            email='admin3@test.local', password='Password123!', nom='Admin 3'
        )
        self.editeur = User.objects.create_user(
            email='editeur3@test.local', password='Password123!', nom='Éditeur 3', role=User.Role.EDITEUR
        )
        self.commercial = User.objects.create_user(
            email='comm3@test.local', password='Password123!', nom='Commercial 3', role=User.Role.COMMERCIAL
        )
        self.exp_brouillon = Expertise.objects.create(
            titre='Expertise Brouillon',
            slug='expertise-brouillon',
            resume='Brouillon',
            status=StatutPublication.BROUILLON,
        )
        self.real_brouillon = Realisation.objects.create(
            titre='Réalisation Brouillon API',
            slug='realisation-brouillon-api',
            contexte='Contexte confidentiel brouillon',
            status=StatutPublication.BROUILLON,
        )
        self.real_brouillon.expertises.add(Expertise.objects.get(slug='audiovisuel'))

    def test_public_expertises_and_realisations_exclude_drafts(self):
        resp_exp = self.client.get('/api/v1/expertises/')
        self.assertEqual(resp_exp.status_code, 200)
        slugs_exp = [e['slug'] for e in resp_exp.json()]
        self.assertEqual(len(slugs_exp), 6)
        self.assertNotIn('expertise-brouillon', slugs_exp)

        self.assertEqual(self.client.get('/api/v1/expertises/expertise-brouillon/').status_code, 404)

        resp_real = self.client.get('/api/v1/realisations/')
        self.assertEqual(resp_real.status_code, 200)
        slugs_real = [r['slug'] for r in resp_real.json()]
        self.assertEqual(len(slugs_real), 6)
        self.assertNotIn('realisation-brouillon-api', slugs_real)

        self.assertEqual(self.client.get('/api/v1/realisations/realisation-brouillon-api/').status_code, 404)

        # Filtrage par expertise
        resp_filtre = self.client.get('/api/v1/realisations/?expertise=audiovisuel')
        self.assertEqual(resp_filtre.status_code, 200)
        self.assertEqual(len(resp_filtre.json()), 1)
        self.assertEqual(resp_filtre.json()[0]['slug'], 'film-institutionnel-port-ndar')

    def test_public_reglages_only_exposes_public_fields(self):
        resp = self.client.get('/api/v1/reglages/')
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertEqual(data['agence']['signature'], 'We create and connect.')
        self.assertFalse(data['site']['mesure_activee'])
        self.assertEqual(data['site']['numero_whatsapp'], 'À VALIDER PAR NEXUS')
        self.assertNotIn('duree_conservation', data['site'])

    def test_preview_security_for_roles_and_tokens(self):
        # Visiteur refusé sans token
        self.assertEqual(
            self.client.get('/api/v1/preview/realisations/realisation-brouillon-api/').status_code, 403
        )
        # Visiteur refusé avec mauvais token
        self.assertEqual(
            self.client.get('/api/v1/preview/realisations/realisation-brouillon-api/?token=invalide').status_code, 403
        )

        # Commercial refusé pour générer un token ou prévisualiser un brouillon
        self.client.force_authenticate(user=self.commercial)
        self.assertEqual(
            self.client.post('/api/v1/preview/token/', {'type': 'realisation', 'slug': 'realisation-brouillon-api'}).status_code,
            403,
        )
        self.assertEqual(
            self.client.get('/api/v1/preview/realisations/realisation-brouillon-api/').status_code, 403
        )

        # Éditeur génère un token et prévisualise
        self.client.force_authenticate(user=self.editeur)
        tok_resp = self.client.post(
            '/api/v1/preview/token/',
            {'type': 'realisation', 'slug': 'realisation-brouillon-api'},
            format='json',
        )
        self.assertEqual(tok_resp.status_code, 200)
        token = tok_resp.json()['token']

        # Visiteur avec token valide peut prévisualiser (lien partagé sécurisé)
        self.client.force_authenticate(user=None)
        prev_resp = self.client.get(f'/api/v1/preview/realisations/realisation-brouillon-api/?token={token}')
        self.assertEqual(prev_resp.status_code, 200)
        self.assertTrue(prev_resp.json()['est_previsualisation'])
        self.assertEqual(prev_resp.json()['status'], 'brouillon')
        self.assertEqual(prev_resp['X-Robots-Tag'], 'noindex, nofollow')

        # Token d'un autre slug refusé
        self.assertEqual(
            self.client.get(f'/api/v1/preview/realisations/film-institutionnel-port-ndar/?token={token}').status_code,
            403,
        )

    def test_robots_txt_and_noindex_header(self):
        resp = self.client.get('/robots.txt')
        self.assertEqual(resp.status_code, 200)
        self.assertIn('Disallow: /', resp.content.decode())
        self.assertEqual(resp['X-Robots-Tag'], 'noindex, nofollow')

        with override_settings(ROBOTS_INDEXING_ENABLED=True):
            resp_prod = self.client.get('/robots.txt')
            self.assertEqual(resp_prod.status_code, 200)
            self.assertIn('Allow: /', resp_prod.content.decode())
            self.assertNotIn('X-Robots-Tag', resp_prod)
