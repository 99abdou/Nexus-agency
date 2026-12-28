from django.core.exceptions import ValidationError
from django.db import models
from django.utils import timezone
from django.utils.text import slugify
from apps.expertises.models import StatutPublication


class Realisation(models.Model):
    """Projet / réalisation de NEXUS Agency."""

    titre = models.CharField('Titre', max_length=200)
    slug = models.SlugField('Slug (URL)', max_length=140, unique=True)
    expertises = models.ManyToManyField(
        'expertises.Expertise',
        verbose_name='Expertises',
        related_name='realisations',
        blank=True,
    )
    contexte = models.TextField('Contexte', blank=True)
    mission = models.TextField('Mission de NEXUS', blank=True)
    livrables = models.JSONField(
        'Livrables',
        default=list,
        blank=True,
        help_text="Liste des livrables (tableau JSON de chaînes de caractères).",
    )
    credits = models.TextField('Crédits', blank=True)
    est_maquette = models.BooleanField(
        'Indicateur maquette',
        default=False,
        help_text="Indique s'il s'agit d'une réalisation de démonstration / maquette.",
    )
    client = models.CharField('Client', max_length=200, blank=True)
    lieu = models.CharField(
        'Lieu',
        max_length=200,
        blank=True,
        help_text="Ville, région ou sites de déploiement (ex. Dakar & Thiès).",
    )
    autorisation_citation = models.BooleanField(
        'Autorisation de citer le client',
        default=False,
        help_text="Obligatoire si un nom de client est renseigné et que la réalisation est publiée.",
    )
    seo_titre = models.CharField('Titre SEO', max_length=160, blank=True)
    seo_description = models.CharField('Description SEO', max_length=320, blank=True)
    image_partage = models.ForeignKey(
        'media_library.Media',
        verbose_name='Image de partage (Open Graph)',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='realisations_partage',
    )
    status = models.CharField(
        'Statut',
        max_length=20,
        choices=StatutPublication.choices,
        default=StatutPublication.BROUILLON,
    )
    published_at = models.DateTimeField('Publié le', null=True, blank=True)
    created_at = models.DateTimeField('Créé le', auto_now_add=True)
    updated_at = models.DateTimeField('Modifié le', auto_now=True)

    class Meta:
        verbose_name = 'Réalisation'
        verbose_name_plural = 'Réalisations'
        ordering = ['-published_at', '-created_at']

    def __str__(self):
        return f"{self.titre} ({self.get_status_display()})"

    def clean(self):
        super().clean()
        if (
            self.status == StatutPublication.PUBLIE
            and self.client
            and self.client.strip()
            and not self.autorisation_citation
        ):
            raise ValidationError({
                'autorisation_citation': (
                    "Impossible de publier une réalisation qui cite un client sans "
                    "l'autorisation explicite de le citer."
                )
            })

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.titre)
        self.full_clean()
        if self.status == StatutPublication.PUBLIE and self.published_at is None:
            self.published_at = timezone.now()
        super().save(*args, **kwargs)


class RealisationVisuel(models.Model):
    """Visuel associé à une réalisation avec légende et ordre."""

    realisation = models.ForeignKey(
        Realisation,
        verbose_name='Réalisation',
        on_delete=models.CASCADE,
        related_name='visuels',
    )
    media = models.ForeignKey(
        'media_library.Media',
        verbose_name='Image',
        on_delete=models.PROTECT,
        related_name='visuels_realisations',
    )
    legende = models.CharField('Légende', max_length=300, blank=True)
    ordre = models.PositiveIntegerField('Ordre', default=0)

    class Meta:
        verbose_name = 'Visuel de réalisation'
        verbose_name_plural = 'Visuels de réalisation'
        ordering = ['ordre', 'id']

    def __str__(self):
        return self.legende or str(self.media)


class RealisationVideo(models.Model):
    """Vidéo externe associée à une réalisation avec image fixe obligatoire."""

    realisation = models.ForeignKey(
        Realisation,
        verbose_name='Réalisation',
        on_delete=models.CASCADE,
        related_name='videos',
    )
    url_video = models.URLField('URL de la vidéo (YouTube, Vimeo, etc.)', max_length=500)
    image_fixe = models.ForeignKey(
        'media_library.Media',
        verbose_name='Image fixe (poster obligatoire)',
        on_delete=models.PROTECT,
        related_name='videos_posters',
    )
    legende = models.CharField('Légende', max_length=300, blank=True)
    ordre = models.PositiveIntegerField('Ordre', default=0)

    class Meta:
        verbose_name = 'Vidéo de réalisation'
        verbose_name_plural = 'Vidéos de réalisation'
        ordering = ['ordre', 'id']

    def clean(self):
        super().clean()
        if not self.image_fixe_id:
            raise ValidationError({
                'image_fixe': "Une image fixe (poster) est obligatoire pour chaque vidéo."
            })

    def save(self, *args, **kwargs):
        self.full_clean()
        super().save(*args, **kwargs)

    def __str__(self):
        return self.legende or self.url_video
