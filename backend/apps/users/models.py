from django.contrib.auth.models import AbstractUser, BaseUserManager
from django.db import models

class UserManager(BaseUserManager):
    def create_user(self, email, password=None, **extra_fields):
        if not email:
            raise ValueError("L'adresse e-mail est obligatoire.")
        role = extra_fields.get('role', User.Role.EDITEUR)
        if role == User.Role.CLIENT:
            extra_fields['is_staff'] = False
            extra_fields['is_superuser'] = False
        else:
            extra_fields.setdefault('is_staff', True)
        email = self.normalize_email(email)
        user = self.model(email=email, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email, password=None, **extra_fields):
        extra_fields.setdefault('is_staff', True)
        extra_fields.setdefault('is_superuser', True)
        extra_fields.setdefault('role', User.Role.ADMIN)

        if extra_fields.get('is_staff') is not True:
            raise ValueError('Le superutilisateur doit avoir is_staff=True.')
        if extra_fields.get('is_superuser') is not True:
            raise ValueError('Le superutilisateur doit avoir is_superuser=True.')

        return self.create_user(email, password, **extra_fields)

class User(AbstractUser):
    class Role(models.TextChoices):
        ADMIN = 'admin', 'Administrateur'
        EDITEUR = 'editeur', 'Éditeur'
        COMMERCIAL = 'commercial', 'Commercial'
        CLIENT = 'client', 'Client'

    username = None
    email = models.EmailField('Adresse e-mail', unique=True)
    nom = models.CharField('Nom complet', max_length=255, blank=True)
    role = models.CharField(
        'Rôle',
        max_length=20,
        choices=Role.choices,
        default=Role.EDITEUR,
        help_text="Détermine les permissions d'accès et d'administration."
    )

    objects = UserManager()

    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = ['nom']

    class Meta:
        verbose_name = 'Utilisateur'
        verbose_name_plural = 'Utilisateurs'
        ordering = ['nom', 'email']

    def __str__(self):
        return f"{self.nom or self.email} ({self.get_role_display()})"

    @property
    def is_admin(self):
        return self.role == self.Role.ADMIN or self.is_superuser

    @property
    def is_editeur(self):
        return self.role == self.Role.EDITEUR or self.is_admin

    @property
    def is_commercial(self):
        return self.role == self.Role.COMMERCIAL or self.is_admin

    @property
    def is_client(self):
        return self.role == self.Role.CLIENT and not self.is_superuser
