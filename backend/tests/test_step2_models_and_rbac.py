from io import BytesIO
from django.contrib.auth import get_user_model
from django.core.exceptions import ValidationError
from django.core.files.base import ContentFile
from django.test import TestCase, Client
from PIL import Image

from apps.demandes.models import Demande
from apps.evenements.models import Evenement
from apps.expertises.models import Expertise, StatutPublication
from apps.media_library.models import Media
from apps.realisations.models import Realisation, RealisationVideo, RealisationVisuel
from apps.site_settings.models import ReglageAccueil, ReglageAgence, ReglageSite
from scripts.seed import seed_all

User = get_user_model()


def make_test_image(name='test.png', size=(200, 100), color=(10, 20, 30)):
    img = Image.new('RGB', size, color=color)
    buf = BytesIO()
    img.save(buf, format='PNG')
    return ContentFile(buf.getvalue(), name=name)


class Step2ModelsAndSeedTests(TestCase):
    def test_seed_creates_6_expertises_and_6_realisations(self):
        seed_all()
        expected_slugs = {
            'conseil-campagnes-360',
            'creation-graphique-identite',
            'impression-edition',
            'audiovisuel',
            'objets-publicitaires-textile',
            'evenementiel-stands-signaletique',
        }
        self.assertEqual(set(Expertise.objects.values_list('slug', flat=True)), expected_slugs)
        nexus_one = Expertise.objects.get(slug='impression-edition')
        self.assertTrue(nexus_one.est_nexus_one)
        self.assertEqual(Realisation.objects.count(), 6)

        site = ReglageSite.charger()
        self.assertFalse(site.mesure_activee)
        self.assertEqual(site.numero_whatsapp, 'À VALIDER PAR NEXUS')
        self.assertEqual(site.duree_conservation, 'À VALIDER PAR NEXUS')
        agence = ReglageAgence.charger()
        self.assertEqual(agence.signature, 'We create and connect.')

    def test_client_citation_requires_authorization_for_publication(self):
        r = Realisation(
            titre='Projet Test Client',
            slug='projet-test-client',
            client='Entreprise Fictive SA',
            autorisation_citation=False,
            status=StatutPublication.PUBLIE,
        )
        with self.assertRaises(ValidationError):
            r.save()

        # En brouillon, c'est autorisé
        r.status = StatutPublication.BROUILLON
        r.save()
        self.assertEqual(r.status, StatutPublication.BROUILLON)

        # Avec autorisation, la publication passe
        r.autorisation_citation = True
        r.status = StatutPublication.PUBLIE
        r.save()
        self.assertIsNotNone(r.published_at)

    def test_video_requires_fixed_image(self):
        r = Realisation.objects.create(titre='Projet Vidéo', slug='projet-video')
        video = RealisationVideo(realisation=r, url_video='https://example.com/video')
        with self.assertRaises(ValidationError):
            video.save()

    def test_media_crop_and_focal_point(self):
        m = Media(
            titre='Visuel recadré',
            alt='Description accessible',
            fichier=make_test_image('crop.png', size=(400, 300)),
            focal_x=0.25,
            focal_y=0.75,
            crop_x=10,
            crop_y=20,
            crop_width=100,
            crop_height=80,
        )
        m.save()
        self.assertEqual(m.largeur, 400)
        self.assertEqual(m.hauteur, 300)
        self.assertTrue(bool(m.fichier_recadre))
        with Image.open(m.fichier_recadre) as cropped_img:
            self.assertEqual(cropped_img.size, (100, 80))


class Step2AdminRBACTests(TestCase):
    def setUp(self):
        self.password = 'TestPass123!'
        self.admin_user = User.objects.create_superuser(
            email='admin@test.local', password=self.password, nom='Admin'
        )
        self.editeur_user = User.objects.create_user(
            email='editeur@test.local', password=self.password, nom='Éditeur', role=User.Role.EDITEUR
        )
        self.commercial_user = User.objects.create_user(
            email='commercial@test.local', password=self.password, nom='Commercial', role=User.Role.COMMERCIAL
        )
        self.real_publiee = Realisation.objects.create(
            titre='Réalisation Publiée', slug='real-publiee', status=StatutPublication.PUBLIE
        )
        self.real_brouillon = Realisation.objects.create(
            titre='Réalisation Brouillon', slug='real-brouillon', status=StatutPublication.BROUILLON
        )
        self.demande = Demande.objects.create(
            reference='NX-2026-TEST01',
            idempotency_key='11111111-1111-4111-8111-111111111111',
            payload_hash='abc',
            nom='Client Test',
            prestation='impression-edition',
            description='Test',
            telephone='+221770000000',
        )
        self.evenement = Evenement.objects.create(
            type=Evenement.TypeEvenement.FICHE_VUE,
            cible_type=Evenement.TypeCible.SITE,
        )

    def test_visitor_cannot_access_admin(self):
        client = Client()
        resp = client.get('/admin/demandes/demande/')
        self.assertEqual(resp.status_code, 302)
        self.assertIn('/admin/login/', resp.url)

    def test_editeur_permissions_in_admin(self):
        client = Client()
        client.force_login(self.editeur_user)

        # Accès aux contenus et brouillons autorisé
        self.assertEqual(client.get('/admin/realisations/realisation/').status_code, 200)
        self.assertEqual(client.get(f'/admin/realisations/realisation/{self.real_brouillon.pk}/change/').status_code, 200)
        self.assertEqual(client.get('/admin/expertises/expertise/').status_code, 200)
        self.assertEqual(client.get('/admin/media_library/media/').status_code, 200)

        # Interdit sur demandes, stats, comptes, réglage site
        self.assertEqual(client.get('/admin/demandes/demande/').status_code, 403)
        self.assertEqual(client.get('/admin/evenements/evenement/').status_code, 403)
        self.assertEqual(client.get('/admin/users/user/').status_code, 403)
        self.assertEqual(client.get('/admin/site_settings/reglagesite/').status_code, 403)

    def test_commercial_permissions_in_admin(self):
        client = Client()
        client.force_login(self.commercial_user)

        # Lecture demandes et stats autorisée, suppression refusée
        self.assertEqual(client.get('/admin/demandes/demande/').status_code, 200)
        self.assertEqual(client.get(f'/admin/demandes/demande/{self.demande.pk}/change/').status_code, 200)
        self.assertEqual(client.get(f'/admin/demandes/demande/{self.demande.pk}/delete/').status_code, 403)
        self.assertEqual(client.get('/admin/evenements/evenement/').status_code, 200)

        # Lecture contenus publiés autorisée, mais PAS les brouillons !
        list_resp = client.get('/admin/realisations/realisation/')
        self.assertEqual(list_resp.status_code, 200)
        self.assertContains(list_resp, 'Réalisation Publiée')
        self.assertNotContains(list_resp, 'Réalisation Brouillon')
        # Ne peut ni voir le brouillon directement ni ajouter de réalisation
        brouillon_resp = client.get(f'/admin/realisations/realisation/{self.real_brouillon.pk}/change/', follow=True)
        self.assertNotContains(brouillon_resp, 'Réalisation Brouillon')
        self.assertEqual(client.get('/admin/realisations/realisation/add/').status_code, 403)

        # Interdit sur comptes et réglage site
        self.assertEqual(client.get('/admin/users/user/').status_code, 403)
        self.assertEqual(client.get('/admin/site_settings/reglagesite/').status_code, 403)

    def test_admin_permissions_in_admin(self):
        client = Client()
        client.force_login(self.admin_user)

        self.assertEqual(client.get('/admin/users/user/').status_code, 200)
        self.assertEqual(client.get('/admin/site_settings/reglagesite/').status_code, 200)
        self.assertEqual(client.get('/admin/demandes/demande/').status_code, 200)
        self.assertEqual(client.get(f'/admin/demandes/demande/{self.demande.pk}/delete/').status_code, 200)
        self.assertEqual(client.get('/admin/evenements/evenement/').status_code, 200)
        self.assertEqual(client.get(f'/admin/realisations/realisation/{self.real_brouillon.pk}/change/').status_code, 200)
