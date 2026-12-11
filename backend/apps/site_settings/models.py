from django.core.exceptions import ValidationError
from django.db import models


class SingletonModel(models.Model):
    """Modèle de base garantissant un seul enregistrement global."""

    class Meta:
        abstract = True

    def save(self, *args, **kwargs):
        self.pk = 1
        super().save(*args, **kwargs)

    @classmethod
    def charger(cls):
        obj, _ = cls.objects.get_or_create(pk=1)
        return obj


class ReglageAccueil(SingletonModel):
    """Réglage de la page d'accueil."""

    projet_mis_en_image = models.ForeignKey(
        'realisations.Realisation',
        verbose_name='Projet mis en image',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='+',
    )
    presentation = models.TextField('Présentation', blank=True)
    realisations_choisies = models.ManyToManyField(
        'realisations.Realisation',
        verbose_name='3 réalisations choisies',
        blank=True,
        related_name='+',
    )
    updated_at = models.DateTimeField('Modifié le', auto_now=True)

    class Meta:
        verbose_name = 'Réglage accueil'
        verbose_name_plural = 'Réglage accueil'

    def __str__(self):
        return "Réglage de la page d'accueil"


class ReglageAgence(SingletonModel):
    """Réglage de la présentation de l'agence."""

    presentation = models.TextField('Présentation de l’agence', blank=True)
    ancrage_senegal = models.TextField('Ancrage au Sénégal', blank=True)
    etapes_brief_livraison = models.JSONField(
        'Étapes du brief à la livraison',
        default=list,
        blank=True,
        help_text="Liste ordonnée d'objets {titre, description}.",
    )
    signature = models.CharField(
        'Signature',
        max_length=150,
        default='We create and connect.',
    )
    updated_at = models.DateTimeField('Modifié le', auto_now=True)

    class Meta:
        verbose_name = 'Réglage agence'
        verbose_name_plural = 'Réglage agence'

    def __str__(self):
        return "Réglage Agence"


class ReglageSite(SingletonModel):
    """Réglages généraux du site (coordonnées, confidentialité, mesure)."""

    numero_whatsapp = models.CharField(
        'Numéro WhatsApp',
        max_length=120,
        default='À VALIDER PAR NEXUS',
    )
    email_public = models.CharField(
        'E-mail public',
        max_length=255,
        default='À VALIDER PAR NEXUS',
    )
    message_whatsapp = models.TextField(
        'Message WhatsApp pré-rempli',
        default='Bonjour NEXUS Agency, je souhaite échanger au sujet d’un projet.',
        blank=True,
    )
    texte_confidentialite = models.TextField(
        'Texte de confidentialité (avant envoi de devis)',
        default='À VALIDER PAR NEXUS',
    )
    duree_conservation = models.CharField(
        'Durée de conservation des demandes',
        max_length=255,
        default='À VALIDER PAR NEXUS',
        help_text="Aucune purge automatique tant que NEXUS n'a pas validé cette durée.",
    )
    mesure_activee = models.BooleanField(
        'Activation de la mesure (statistiques)',
        default=False,
        help_text="Désactivée par défaut. Aucun événement n'est enregistré lorsqu'elle est décochée.",
    )
    updated_at = models.DateTimeField('Modifié le', auto_now=True)

    class Meta:
        verbose_name = 'Réglage site'
        verbose_name_plural = 'Réglage site'

    def __str__(self):
        return "Réglage Site"
