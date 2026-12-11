from django.db import models
from django.utils.text import slugify


class StatutPublication(models.TextChoices):
    BROUILLON = 'brouillon', 'Brouillon'
    PUBLIE = 'publie', 'Publié'


class Expertise(models.Model):
    """Expertise de NEXUS Agency (6 expertises initiales dont Nexus One)."""

    titre = models.CharField('Titre', max_length=200)
    slug = models.SlugField('Slug (URL)', max_length=120, unique=True)
    resume = models.TextField('Résumé')
    livrables = models.JSONField(
        'Livrables',
        default=list,
        blank=True,
        help_text="Liste des livrables (tableau JSON de chaînes de caractères).",
    )
    realisation_associee = models.ForeignKey(
        'realisations.Realisation',
        verbose_name='Réalisation associée',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='expertises_mises_en_avant',
    )
    est_nexus_one = models.BooleanField(
        'Indicateur Nexus One',
        default=False,
        help_text="Cochez si cette expertise correspond à l'offre Nexus One (impression & édition).",
    )
    ordre = models.PositiveIntegerField("Ordre d'affichage", default=0)
    seo_titre = models.CharField('Titre SEO', max_length=160, blank=True)
    seo_description = models.CharField('Description SEO', max_length=320, blank=True)
    status = models.CharField(
        'Statut',
        max_length=20,
        choices=StatutPublication.choices,
        default=StatutPublication.BROUILLON,
    )
    created_at = models.DateTimeField('Créé le', auto_now_add=True)
    updated_at = models.DateTimeField('Modifié le', auto_now=True)

    class Meta:
        verbose_name = 'Expertise'
        verbose_name_plural = 'Expertises'
        ordering = ['ordre', 'titre']

    def __str__(self):
        suffix = ' [Nexus One]' if self.est_nexus_one else ''
        return f"{self.titre}{suffix}"

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.titre)
        super().save(*args, **kwargs)
