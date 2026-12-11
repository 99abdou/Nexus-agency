from django.test import TestCase
from django.contrib.auth import get_user_model
from django.conf import settings

User = get_user_model()

class Step1InfrastructureTests(TestCase):
    def test_settings_configuration(self):
        """Vérifie la langue, le fuseau horaire et les apps de base."""
        self.assertEqual(settings.TIME_ZONE, 'Africa/Dakar')
        self.assertEqual(settings.LANGUAGE_CODE, 'fr-fr')
        self.assertIn('rest_framework', settings.INSTALLED_APPS)
        self.assertIn('corsheaders', settings.INSTALLED_APPS)
        self.assertEqual(settings.AUTH_USER_MODEL, 'users.User')

    def test_custom_user_creation_and_roles(self):
        """Vérifie la création des utilisateurs avec leurs 3 rôles (admin, editeur, commercial)."""
        admin_user = User.objects.create_superuser(
            email='admin@nexusagency.sn',
            password='SecurePassword123!',
            nom='Admin Test'
        )
        self.assertTrue(admin_user.is_admin)
        self.assertEqual(admin_user.role, User.Role.ADMIN)

        editeur_user = User.objects.create_user(
            email='editeur@nexusagency.sn',
            password='SecurePassword123!',
            nom='Éditeur Test',
            role=User.Role.EDITEUR
        )
        self.assertTrue(editeur_user.is_editeur)
        self.assertFalse(editeur_user.is_admin)
        self.assertEqual(editeur_user.role, User.Role.EDITEUR)

        comm_user = User.objects.create_user(
            email='commercial@nexusagency.sn',
            password='SecurePassword123!',
            nom='Commercial Test',
            role=User.Role.COMMERCIAL
        )
        self.assertTrue(comm_user.is_commercial)
        self.assertFalse(comm_user.is_editeur)
        self.assertEqual(comm_user.role, User.Role.COMMERCIAL)

    def test_database_connection(self):
        """Vérifie que la connexion PostgreSQL est active et opérationnelle."""
        from django.db import connection
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1;")
            row = cursor.fetchone()
        self.assertEqual(row[0], 1)
