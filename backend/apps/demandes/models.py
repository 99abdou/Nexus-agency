from django.conf import settings
from django.db import models
from django.core.validators import MinValueValidator


class Demande(models.Model):
    """Demande de devis soumise par un visiteur."""

    class EtatNotification(models.TextChoices):
        EN_ATTENTE = 'en_attente', 'En attente'
        ENVOYEE = 'envoyee', 'Envoyée'
        ECHEC = 'echec', 'Échec'

    class StatutCommercial(models.TextChoices):
        NOUVELLE = 'nouvelle', 'Nouvelle'
        EN_COURS = 'en_cours', 'En cours'
        EN_ATTENTE = 'en_attente', 'En attente'
        A_REVISER = 'a_reviser', 'À réviser'
        DEVIS_ENVOYE = 'devis_envoye', 'Devis envoyé'
        ACCEPTEE = 'acceptee', 'Acceptée'
        REFUSEE = 'refusee', 'Refusée'
        CLOTUREE = 'cloturee', 'Clôturée'

    class PrestationChoix(models.TextChoices):
        CONSEIL_CAMPAGNES_360 = 'conseil-campagnes-360', 'Conseil & campagnes 360°'
        CREATION_GRAPHIQUE_IDENTITE = 'creation-graphique-identite', 'Création graphique & identité'
        IMPRESSION_EDITION = 'impression-edition', 'Impression & édition (Nexus One)'
        AUDIOVISUEL = 'audiovisuel', 'Audiovisuel'
        OBJETS_PUBLICITAIRES_TEXTILE = 'objets-publicitaires-textile', 'Objets publicitaires & textile'
        EVENEMENTIEL_STANDS_SIGNALETIQUE = 'evenementiel-stands-signaletique', 'Événementiel, stands & signalétique'
        PLUSIEURS = 'plusieurs', 'Plusieurs prestations'

    reference = models.CharField('Référence unique', max_length=32, unique=True, db_index=True)
    idempotency_key = models.UUIDField('Clé anti-doublon', unique=True, db_index=True)
    payload_hash = models.CharField('Empreinte de vérification', max_length=64, editable=False)
    utilisateur = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        verbose_name='Compte utilisateur',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='demandes',
    )

    # Champs du formulaire
    nom = models.CharField('Nom complet', max_length=150)
    prestation = models.CharField('Prestation souhaitée', max_length=64, choices=PrestationChoix.choices)
    description = models.TextField('Description du besoin', max_length=5000)
    email = models.EmailField('E-mail', max_length=254, blank=True)
    telephone = models.CharField('Téléphone', max_length=40, blank=True)
    organisation = models.CharField('Organisation / Entreprise', max_length=200, blank=True)
    ville = models.CharField('Ville', max_length=120, blank=True)
    echeance = models.CharField('Échéance / Urgence', max_length=200, blank=True)
    budget_fcfa = models.PositiveBigIntegerField(
        'Budget estimé (FCFA)',
        null=True,
        blank=True,
        validators=[MinValueValidator(1)],
    )

    # Précisions conditionnelles (JSON)
    impression = models.JSONField('Précisions impression', null=True, blank=True)
    objets_textile = models.JSONField('Précisions objets & textile', null=True, blank=True)
    evenement_campagne = models.JSONField('Précisions événement & campagne', null=True, blank=True)

    # Suivi commercial interne
    statut_commercial = models.CharField(
        'Statut commercial',
        max_length=20,
        choices=StatutCommercial.choices,
        default=StatutCommercial.NOUVELLE,
        db_index=True,
    )
    assignee_a = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        verbose_name='Assignée à',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='demandes_assignees',
    )

    # Suivi de notification
    etat_notification = models.CharField(
        'État de notification',
        max_length=20,
        choices=EtatNotification.choices,
        default=EtatNotification.EN_ATTENTE,
        db_index=True,
    )
    derniere_erreur = models.TextField(
        'Dernière erreur technique (sans donnée personnelle)',
        blank=True,
    )
    notification_tentatives = models.PositiveIntegerField('Nombre de tentatives', default=0)
    notification_envoyee_at = models.DateTimeField('Notification envoyée le', null=True, blank=True)
    notification_maj_at = models.DateTimeField('Dernière mise à jour notification', auto_now=True)

    created_at = models.DateTimeField('Reçue le', auto_now_add=True, db_index=True)

    class Meta:
        verbose_name = 'Demande de devis'
        verbose_name_plural = 'Demandes de devis'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.reference} — {self.get_prestation_display()}"


class NoteDemande(models.Model):
    """Note interne de suivi commercial sur une demande de devis."""

    demande = models.ForeignKey(
        Demande,
        verbose_name='Demande',
        on_delete=models.CASCADE,
        related_name='notes_internes',
    )
    auteur = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        verbose_name='Auteur',
        on_delete=models.SET_NULL,
        null=True,
        related_name='notes_demandes',
    )
    contenu = models.TextField('Contenu', max_length=2000)
    created_at = models.DateTimeField('Créée le', auto_now_add=True)

    class Meta:
        verbose_name = 'Note interne'
        verbose_name_plural = 'Notes internes'
        ordering = ['created_at']

    def __str__(self):
        return f"Note sur {self.demande.reference}"


class HistoriqueDemande(models.Model):
    """Journal chronologique des actions sur une demande (sans IP ni secret)."""

    demande = models.ForeignKey(
        Demande,
        verbose_name='Demande',
        on_delete=models.CASCADE,
        related_name='historique',
    )
    auteur = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        verbose_name='Auteur',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    action = models.CharField('Action', max_length=255)
    created_at = models.DateTimeField('Date', auto_now_add=True)

    class Meta:
        verbose_name = 'Historique de demande'
        verbose_name_plural = 'Historiques de demandes'
        ordering = ['created_at']

    def __str__(self):
        return f"{self.demande.reference} — {self.action}"
