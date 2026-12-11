import uuid
from concurrent.futures import ThreadPoolExecutor
from unittest.mock import patch

from django.db import connections
from django.test import TestCase, TransactionTestCase, override_settings
from rest_framework.test import APIClient

from apps.demandes.models import Demande
from apps.evenements.models import Evenement
from apps.site_settings.models import ReglageSite
from scripts.seed import seed_all


@override_settings(EMAIL_ASYNC_ENABLED=False, EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend')
class Step4DevisAPITests(TestCase):
    def setUp(self):
        seed_all()
        self.client = APIClient()

    def test_brochures_a5_thies_telephone_seul(self):
        """Test obligatoire : 500 brochures A5 à livrer à Thiès, téléphone seul."""
        key = str(uuid.uuid4())
        payload = {
            'nom': 'Moussa Diop',
            'prestation': 'impression-edition',
            'description': 'Impression de 500 brochures A5 quadri recto-verso à livrer à Thiès.',
            'telephone': '+221 77 000 00 00',
            'ville': 'Thiès',
            'impression': {
                'support': 'Papier couché 135g',
                'format': 'A5',
                'quantite': 500,
                'finition': 'Pliage 2 volets',
            },
            'idempotencyKey': key,
        }
        resp = self.client.post('/api/v1/devis/', payload, format='json')
        self.assertEqual(resp.status_code, 201)
        data = resp.json()
        self.assertIn('reference', data)
        self.assertRegex(data['reference'], r'^NX-\d{4}-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{6}$')

        demande = Demande.objects.get(reference=data['reference'])
        self.assertEqual(demande.ville, 'Thiès')
        self.assertEqual(demande.telephone, '+221 77 000 00 00')
        self.assertEqual(demande.impression['quantite'], 500)
        self.assertEqual(demande.impression['format'], 'A5')

    def test_campagne_sans_quantites_acceptee(self):
        """Test obligatoire : un brief de campagne sans quantités est accepté."""
        payload = {
            'nom': 'Awa Ndiaye',
            'prestation': 'conseil-campagnes-360',
            'description': 'Lancement de campagne annuelle sans quantités figées pour le moment.',
            'email': 'awa.ndiaye@example.test',
            'echeance': 'Urgent - mois prochain',
            'evenementCampagne': {
                'date': 'Juin 2026',
                'lieux': 'Dakar et Saint-Louis',
                'nombreSites': '',
            },
            'idempotencyKey': str(uuid.uuid4()),
        }
        resp = self.client.post('/api/v1/devis/', payload, format='json')
        self.assertEqual(resp.status_code, 201)
        demande = Demande.objects.get(reference=resp.json()['reference'])
        self.assertIsNone(demande.evenement_campagne['nombreSites'])

    def test_sans_email_ni_telephone_refuse_422(self):
        """Test obligatoire : une demande sans e-mail ni téléphone est refusée (422)."""
        payload = {
            'nom': 'Ibrahima Fall',
            'prestation': 'audiovisuel',
            'description': 'Spot publicitaire 30 secondes.',
            'idempotencyKey': str(uuid.uuid4()),
        }
        resp = self.client.post('/api/v1/devis/', payload, format='json')
        self.assertEqual(resp.status_code, 422)
        body = resp.json()
        self.assertIn('erreurs', body)
        self.assertIn('email', body['erreurs'])
        self.assertIn('telephone', body['erreurs'])
        self.assertEqual(Demande.objects.count(), 0)

    def test_champs_inconnus_et_formats_invalides_422(self):
        resp = self.client.post(
            '/api/v1/devis/',
            {
                'nom': 'Test',
                'prestation': 'audiovisuel',
                'description': 'Desc',
                'email': 'invalide',
                'budgetFcfa': -500,
                'champPirate': 'xyz',
                'idempotencyKey': str(uuid.uuid4()),
            },
            format='json',
        )
        self.assertEqual(resp.status_code, 422)
        erreurs = resp.json()['erreurs']
        self.assertIn('champPirate', erreurs)

    def test_idempotence_200_et_conflit_409(self):
        """Clics répétés avec même clé : 200 même référence, 409 si contenu différent."""
        site = ReglageSite.charger()
        site.mesure_activee = True
        site.save()

        key = str(uuid.uuid4())
        payload = {
            'nom': 'Cheikh Sarr',
            'prestation': 'objets-publicitaires-textile',
            'description': 'Polos personnalisés pour équipe commerciale.',
            'email': 'cheikh@example.test',
            'idempotencyKey': key,
        }
        r1 = self.client.post('/api/v1/devis/', payload, format='json')
        self.assertEqual(r1.status_code, 201)
        ref = r1.json()['reference']

        r2 = self.client.post('/api/v1/devis/', payload, format='json')
        self.assertEqual(r2.status_code, 200)
        self.assertEqual(r2.json()['reference'], ref)
        self.assertEqual(Demande.objects.count(), 1)
        self.assertEqual(Evenement.objects.filter(type=Evenement.TypeEvenement.DEMANDE_ENVOYEE).count(), 1)

        # Même clé mais contenu différent -> 409
        payload_modifie = {**payload, 'description': 'Description modifiée'}
        r3 = self.client.post('/api/v1/devis/', payload_modifie, format='json')
        self.assertEqual(r3.status_code, 409)
        self.assertEqual(Demande.objects.count(), 1)

    def test_echec_enregistrement_retourne_500_sans_reference(self):
        payload = {
            'nom': 'Fatou Bâ',
            'prestation': 'audiovisuel',
            'description': 'Captation conférence.',
            'telephone': '771234567',
            'idempotencyKey': str(uuid.uuid4()),
        }
        with patch('apps.demandes.models.Demande.objects.create', side_effect=RuntimeError('DB down')):
            resp = self.client.post('/api/v1/devis/', payload, format='json')
        self.assertEqual(resp.status_code, 500)
        self.assertNotIn('reference', resp.json())

    def test_visiteur_ne_peut_pas_lire_les_demandes_par_api(self):
        resp = self.client.get('/api/v1/devis/')
        self.assertEqual(resp.status_code, 405)


@override_settings(
    EMAIL_ASYNC_ENABLED=False,
    EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend',
    RATE_LIMIT_DEVIS_REQUESTS=20,
)
class Step4DevisConcurrencyTests(TransactionTestCase):
    def setUp(self):
        seed_all()

    def test_requetes_simultanees_creent_une_seule_demande(self):
        """Test obligatoire : requêtes simultanées avec même idempotencyKey -> 1 seule demande."""
        key = str(uuid.uuid4())
        payload = {
            'nom': 'Ousmane Kane',
            'prestation': 'creation-graphique-identite',
            'description': 'Charte graphique complète.',
            'email': 'ousmane@example.test',
            'idempotencyKey': key,
        }

        def send_request(_):
            client = APIClient()
            try:
                return client.post('/api/v1/devis/', payload, format='json')
            finally:
                connections.close_all()

        with ThreadPoolExecutor(max_workers=4) as pool:
            responses = list(pool.map(send_request, range(4)))

        statuses = [r.status_code for r in responses]
        self.assertTrue(all(s in (200, 201) for s in statuses), f"Statuts inattendus: {statuses}")
        refs = {r.json()['reference'] for r in responses}
        self.assertEqual(len(refs), 1)
        self.assertEqual(Demande.objects.filter(idempotency_key=key).count(), 1)
