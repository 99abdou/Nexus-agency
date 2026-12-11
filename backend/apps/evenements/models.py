from django.db import models


class Evenement(models.Model):
    """Événement statistique anonyme (aucune donnée personnelle)."""

    class TypeEvenement(models.TextChoices):
        FICHE_VUE = 'fiche_vue', 'Fiche vue'
        DEMANDE_ENVOYEE = 'demande_envoyee', 'Demande envoyée'
        CLIC_WHATSAPP = 'clic_whatsapp', 'Clic WhatsApp'

    class TypeCible(models.TextChoices):
        EXPERTISE = 'expertise', 'Expertise'
        REALISATION = 'realisation', 'Réalisation'
        SITE = 'site', 'Site / Général'

    type = models.CharField('Type', max_length=32, choices=TypeEvenement.choices, db_index=True)
    cible_type = models.CharField(
        'Type de cible',
        max_length=32,
        choices=TypeCible.choices,
        default=TypeCible.SITE,
        db_index=True,
    )
    cible_slug = models.SlugField('Slug concerné', max_length=140, blank=True, db_index=True)
    expertise = models.ForeignKey(
        'expertises.Expertise',
        verbose_name='Expertise concernée',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='evenements',
    )
    realisation = models.ForeignKey(
        'realisations.Realisation',
        verbose_name='Réalisation concernée',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='evenements',
    )
    created_at = models.DateTimeField('Date', auto_now_add=True, db_index=True)

    class Meta:
        verbose_name = 'Événement de mesure'
        verbose_name_plural = 'Événements de mesure'
        ordering = ['-created_at']

    def __str__(self):
        cible = self.cible_slug or self.cible_type
        return f"{self.get_type_display()} ({cible})"


class RateLimitBucket(models.Model):
    """Compteur anti-spam partagé en base PostgreSQL (empreinte hachée, aucune IP en clair)."""

    cle_hachee = models.CharField('Empreinte SHA-256', max_length=64, unique=True, db_index=True)
    compteur = models.PositiveIntegerField('Tentatives dans la fenêtre', default=0)
    fenetre_debut = models.DateTimeField('Début de fenêtre')
    updated_at = models.DateTimeField('Mis à jour le', auto_now=True)

    class Meta:
        verbose_name = 'Seau de limitation anti-spam'
        verbose_name_plural = 'Seaux de limitation anti-spam'

    def __str__(self):
        return f"{self.cle_hachee[:12]}… ({self.compteur})"
