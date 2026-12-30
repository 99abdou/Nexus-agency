from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import Client, RequestFactory, TestCase, override_settings
from rest_framework.test import APIClient

from api.v1.serializers.admin import AdminUserSerializer, PropositionDemandeSerializer
from apps.evenements.models import RateLimitBucket
from lib.antispam import extraire_ip_client

User = get_user_model()


@override_settings(
    EMAIL_ASYNC_ENABLED=False,
    EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend',
)
class SecurityHardeningTests(TestCase):
    def setUp(self):
        self.api = APIClient()
        self.factory = RequestFactory()
        RateLimitBucket.objects.all().delete()

    def test_security_headers_present(self):
        client = Client()
        resp = client.get('/robots.txt')
        self.assertEqual(resp.get('Permissions-Policy'), 'geolocation=(), microphone=(), camera=()')
        self.assertEqual(resp.get('X-Permitted-Cross-Domain-Policies'), 'none')
        self.assertEqual(resp.get('Referrer-Policy'), 'strict-origin-when-cross-origin')

    def test_x_forwarded_for_ignored_by_default(self):
        req = self.factory.get(
            '/',
            REMOTE_ADDR='192.0.2.10',
            HTTP_X_FORWARDED_FOR='203.0.113.99',
        )
        with override_settings(USE_X_FORWARDED_FOR=False):
            self.assertEqual(extraire_ip_client(req), '192.0.2.10')
        with override_settings(USE_X_FORWARDED_FOR=True):
            self.assertEqual(extraire_ip_client(req), '203.0.113.99')

    def test_admin_user_serializer_rejects_weak_password(self):
        serializer = AdminUserSerializer(
            data={
                'email': 'weak@example.test',
                'nom': 'Weak User',
                'role': User.Role.EDITEUR,
                'password': 'password',
            }
        )
        self.assertFalse(serializer.is_valid())
        self.assertIn('password', serializer.errors)

    def test_proposition_document_rejects_fake_pdf_and_executable(self):
        fake_pdf = SimpleUploadedFile('devis.pdf', b'not a real pdf', content_type='application/pdf')
        s1 = PropositionDemandeSerializer(
            data={'titre': 'Test', 'fichier_document': fake_pdf}
        )
        self.assertFalse(s1.is_valid())
        self.assertIn('fichier_document', s1.errors)

        disguised_exe = SimpleUploadedFile('devis.pdf', b'MZ\x90\x00fakeexe', content_type='application/pdf')
        s2 = PropositionDemandeSerializer(
            data={'titre': 'Test', 'fichier_document': disguised_exe}
        )
        self.assertFalse(s2.is_valid())
        self.assertIn('fichier_document', s2.errors)

        valid_pdf = SimpleUploadedFile('devis.pdf', b'%PDF-1.4\n%ok\n', content_type='application/pdf')
        s3 = PropositionDemandeSerializer(
            data={'titre': 'Test', 'fichier_document': valid_pdf}
        )
        self.assertTrue(s3.is_valid(), s3.errors)

    def test_refresh_endpoint_rate_limited(self):
        last_status = None
        for _ in range(31):
            resp = self.api.post(
                '/api/v1/auth/refresh/',
                {'refresh': 'invalid-token'},
                format='json',
            )
            last_status = resp.status_code
        self.assertEqual(last_status, 429)

    def test_admin_login_logs_warning_on_failure(self):
        with self.assertLogs('nexus.security', level='WARNING') as cm:
            resp = self.api.post(
                '/api/v1/auth/admin/login/',
                {'email': 'nobody@example.test', 'password': 'WrongPassword123!'},
                format='json',
            )
        self.assertEqual(resp.status_code, 401)
        joined = '\n'.join(cm.output)
        self.assertIn('Échec connexion admin', joined)
        self.assertNotIn('WrongPassword123!', joined)
        self.assertNotIn('nobody@example.test', joined)

    def test_change_password_flow_and_validations(self):
        # Non authentifié -> 401
        r_unauth = self.api.post(
            '/api/v1/auth/change-password/',
            {
                'current_password': 'OldPassword123!',
                'new_password': 'NewPassword456!',
                'confirm_password': 'NewPassword456!',
            },
            format='json',
        )
        self.assertEqual(r_unauth.status_code, 401)

        user = User.objects.create_user(
            email='member@test.local',
            password='OldPassword123!',
            nom='Membre Test',
            role=User.Role.EDITEUR,
        )
        self.api.force_authenticate(user=user)

        # Mauvais mot de passe actuel -> 400
        r_wrong = self.api.post(
            '/api/v1/auth/change-password/',
            {
                'current_password': 'WrongCurrent123!',
                'new_password': 'NewPassword456!',
                'confirm_password': 'NewPassword456!',
            },
            format='json',
        )
        self.assertEqual(r_wrong.status_code, 400)

        # Confirmation différente -> 422
        r_mismatch = self.api.post(
            '/api/v1/auth/change-password/',
            {
                'current_password': 'OldPassword123!',
                'new_password': 'NewPassword456!',
                'confirm_password': 'DifferentPassword789!',
            },
            format='json',
        )
        self.assertEqual(r_mismatch.status_code, 422)

        # Réutilisation du même mot de passe -> 422
        r_same = self.api.post(
            '/api/v1/auth/change-password/',
            {
                'current_password': 'OldPassword123!',
                'new_password': 'OldPassword123!',
                'confirm_password': 'OldPassword123!',
            },
            format='json',
        )
        self.assertEqual(r_same.status_code, 422)

        # Mot de passe trop faible -> 422
        r_weak = self.api.post(
            '/api/v1/auth/change-password/',
            {
                'current_password': 'OldPassword123!',
                'new_password': 'password',
                'confirm_password': 'password',
            },
            format='json',
        )
        self.assertEqual(r_weak.status_code, 422)

        # Changement valide -> 200
        with self.assertLogs('nexus.security', level='WARNING') as cm:
            r_ok = self.api.post(
                '/api/v1/auth/change-password/',
                {
                    'current_password': 'OldPassword123!',
                    'new_password': 'NewStrongPassword456!',
                    'confirm_password': 'NewStrongPassword456!',
                },
                format='json',
            )
        self.assertEqual(r_ok.status_code, 200)
        user.refresh_from_db()
        self.assertFalse(user.check_password('OldPassword123!'))
        self.assertTrue(user.check_password('NewStrongPassword456!'))
        joined = '\n'.join(cm.output)
        self.assertNotIn('OldPassword123!', joined)
        self.assertNotIn('NewStrongPassword456!', joined)
