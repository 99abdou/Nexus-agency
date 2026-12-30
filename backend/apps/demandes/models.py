from django.conf import settings
from django.db import models
from django.core.validators import MinValueValidator
from django.utils import timezone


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


class EchangeDemande(models.Model):
    """Échange commercial enregistré avec le client (appel, e-mail, WhatsApp, réunion)."""

    class Canal(models.TextChoices):
        APPEL = 'appel', 'Appel téléphonique'
        EMAIL = 'email', 'E-mail'
        WHATSAPP = 'whatsapp', 'WhatsApp'
        REUNION = 'reunion', 'Réunion'
        AUTRE = 'autre', 'Autre'

    demande = models.ForeignKey(
        Demande,
        verbose_name='Demande',
        on_delete=models.CASCADE,
        related_name='echanges',
    )
    auteur = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        verbose_name='Auteur',
        on_delete=models.SET_NULL,
        null=True,
        related_name='echanges_demandes',
    )
    canal = models.CharField('Canal', max_length=20, choices=Canal.choices, default=Canal.APPEL)
    resume = models.TextField("Résumé de l'échange", max_length=2000)
    date_echange = models.DateTimeField("Date de l'échange", default=timezone.now)
    created_at = models.DateTimeField('Enregistré le', auto_now_add=True)

    class Meta:
        verbose_name = 'Échange commercial'
        verbose_name_plural = 'Échanges commerciaux'
        ordering = ['-date_echange', '-created_at']

    def __str__(self):
        return f"{self.demande.reference} — {self.get_canal_display()}"


class PropositionDemande(models.Model):
    """Proposition commerciale / devis associé à une demande."""

    class Statut(models.TextChoices):
        BROUILLON = 'brouillon', 'Brouillon'
        ENVOYEE = 'envoyee', 'Envoyée'
        ACCEPTEE = 'acceptee', 'Acceptée'
        REFUSEE = 'refusee', 'Refusée'

    demande = models.ForeignKey(
        Demande,
        verbose_name='Demande',
        on_delete=models.CASCADE,
        related_name='propositions',
    )
    auteur = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        verbose_name='Auteur',
        on_delete=models.SET_NULL,
        null=True,
        related_name='propositions_demandes',
    )
    titre = models.CharField('Titre / Référence', max_length=160)
    montant_fcfa = models.PositiveBigIntegerField(
        'Montant proposé (FCFA)',
        null=True,
        blank=True,
        validators=[MinValueValidator(1)],
    )
    validite_jusqu_au = models.DateField("Valide jusqu'au", null=True, blank=True)
    details = models.TextField('Détails / Conditions', max_length=3000, blank=True)
    lien_document = models.URLField('Lien document / PDF', max_length=500, blank=True)
    fichier_document = models.FileField(
        'Document / PDF joint',
        upload_to='propositions/%Y/%m/',
        null=True,
        blank=True,
    )
    statut = models.CharField(
        'Statut',
        max_length=20,
        choices=Statut.choices,
        default=Statut.BROUILLON,
    )
    created_at = models.DateTimeField('Créée le', auto_now_add=True)
    updated_at = models.DateTimeField('Mise à jour le', auto_now=True)

    class Meta:
        verbose_name = 'Proposition commerciale'
        verbose_name_plural = 'Propositions commerciales'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.demande.reference} — {self.titre}"


class RappelDemande(models.Model):
    """Rappel programmé pour relancer un client ou suivre une demande."""

    demande = models.ForeignKey(
        Demande,
        verbose_name='Demande',
        on_delete=models.CASCADE,
        related_name='rappels',
    )
    responsable = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        verbose_name='Responsable',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='rappels_demandes',
    )
    cree_par = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        verbose_name='Créé par',
        on_delete=models.SET_NULL,
        null=True,
        related_name='rappels_crees',
    )
    date_rappel = models.DateTimeField('Date et heure du rappel', db_index=True)
    motif = models.CharField('Motif / Action prévue', max_length=255)
    effectue = models.BooleanField('Effectué', default=False, db_index=True)
    effectue_at = models.DateTimeField('Effectué le', null=True, blank=True)
    created_at = models.DateTimeField('Créé le', auto_now_add=True)

    class Meta:
        verbose_name = 'Rappel commercial'
        verbose_name_plural = 'Rappels commerciaux'
        ordering = ['effectue', 'date_rappel']

    def __str__(self):
        return f"{self.demande.reference} — {self.motif}"
