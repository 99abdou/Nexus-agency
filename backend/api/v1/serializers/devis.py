import hashlib
import json
import re
from rest_framework import serializers
from apps.demandes.models import Demande

RE_DIGITS = re.compile(r'\d')
RE_PHONE_ALLOWED = re.compile(r'^[+\d\s().-]+$')


class StrictFieldsMixin:
    """Refuse explicitement tout champ inconnu envoyé dans le payload JSON."""

    def to_internal_value(self, data):
        if isinstance(data, dict):
            unknown_keys = set(data.keys()) - set(self.fields.keys())
            if unknown_keys:
                errors = {
                    key: "Champ non reconnu par le serveur."
                    for key in sorted(unknown_keys)
                }
                raise serializers.ValidationError(errors)
        return super().to_internal_value(data)


def _normaliser_entier_optionnel(value, label_champ: str):
    if value is None or value == '':
        return None
    if isinstance(value, bool):
        raise serializers.ValidationError(f"Le champ {label_champ} doit être un entier positif.")
    try:
        ival = int(value)
    except (TypeError, ValueError):
        raise serializers.ValidationError(f"Le champ {label_champ} doit être un entier positif.")
    if ival < 1 or ival > 1_000_000_000:
        raise serializers.ValidationError(f"Le champ {label_champ} doit être supérieur à 0.")
    return ival


class ImpressionSerializer(StrictFieldsMixin, serializers.Serializer):
    support = serializers.CharField(max_length=150, required=False, allow_blank=True, default='')
    format = serializers.CharField(max_length=120, required=False, allow_blank=True, default='')
    quantite = serializers.CharField(max_length=20, required=False, allow_blank=True, allow_null=True, default=None)
    finition = serializers.CharField(max_length=150, required=False, allow_blank=True, default='')

    def validate_quantite(self, value):
        return _normaliser_entier_optionnel(value, 'quantité')


class ObjetsTextileSerializer(StrictFieldsMixin, serializers.Serializer):
    article = serializers.CharField(max_length=150, required=False, allow_blank=True, default='')
    quantite = serializers.CharField(max_length=20, required=False, allow_blank=True, allow_null=True, default=None)
    marquage = serializers.CharField(max_length=150, required=False, allow_blank=True, default='')

    def validate_quantite(self, value):
        return _normaliser_entier_optionnel(value, 'quantité')


class EvenementCampagneSerializer(StrictFieldsMixin, serializers.Serializer):
    date = serializers.CharField(max_length=120, required=False, allow_blank=True, default='')
    lieux = serializers.CharField(max_length=255, required=False, allow_blank=True, default='')
    nombreSites = serializers.CharField(max_length=20, required=False, allow_blank=True, allow_null=True, default=None)

    def validate_nombreSites(self, value):
        return _normaliser_entier_optionnel(value, 'nombre de sites')


class DemandeDevisSerializer(StrictFieldsMixin, serializers.Serializer):
    nom = serializers.CharField(
        max_length=150,
        required=True,
        allow_blank=False,
        error_messages={
            'required': 'Le nom est obligatoire.',
            'blank': 'Le nom est obligatoire.',
            'max_length': 'Le nom ne doit pas dépasser 150 caractères.',
        },
    )
    prestation = serializers.ChoiceField(
        choices=Demande.PrestationChoix.choices,
        required=True,
        error_messages={
            'required': 'Veuillez sélectionner une prestation.',
            'invalid_choice': 'La prestation choisie est invalide.',
        },
    )
    description = serializers.CharField(
        max_length=5000,
        required=True,
        allow_blank=False,
        error_messages={
            'required': 'La description du besoin est obligatoire.',
            'blank': 'La description du besoin est obligatoire.',
            'max_length': 'La description ne doit pas dépasser 5000 caractères.',
        },
    )
    email = serializers.EmailField(
        max_length=254,
        required=False,
        allow_blank=True,
        default='',
        error_messages={
            'invalid': "Le format de l'adresse e-mail est invalide.",
            'max_length': "L'adresse e-mail est trop longue.",
        },
    )
    telephone = serializers.CharField(
        max_length=40,
        required=False,
        allow_blank=True,
        default='',
        error_messages={'max_length': 'Le numéro de téléphone est trop long.'},
    )
    organisation = serializers.CharField(max_length=200, required=False, allow_blank=True, default='')
    ville = serializers.CharField(max_length=120, required=False, allow_blank=True, default='')
    echeance = serializers.CharField(max_length=200, required=False, allow_blank=True, default='')
    budgetFcfa = serializers.IntegerField(
        min_value=1,
        max_value=10_000_000_000,
        required=False,
        allow_null=True,
        default=None,
        error_messages={
            'invalid': 'Le budget en FCFA doit être un entier positif.',
            'min_value': 'Le budget en FCFA doit être un entier positif.',
            'max_value': 'Le budget saisi dépasse la limite autorisée.',
        },
    )
    impression = ImpressionSerializer(required=False, allow_null=True, default=None)
    objetsTextile = ObjetsTextileSerializer(required=False, allow_null=True, default=None)
    evenementCampagne = EvenementCampagneSerializer(required=False, allow_null=True, default=None)
    idempotencyKey = serializers.UUIDField(
        required=True,
        error_messages={
            'required': 'La clé technique anti-doublon (idempotencyKey) est obligatoire.',
            'invalid': 'La clé technique anti-doublon doit être un UUID valide.',
        },
    )
    # Champ piège anti-spam (honeypot) : doit rester vide
    website = serializers.CharField(max_length=200, required=False, allow_blank=True, default='')

    def validate_telephone(self, value):
        val = (value or '').strip()
        if not val:
            return ''
        if not RE_PHONE_ALLOWED.match(val):
            raise serializers.ValidationError("Le format du numéro de téléphone est invalide.")
        nb_chiffres = len(RE_DIGITS.findall(val))
        if nb_chiffres < 7 or nb_chiffres > 15:
            raise serializers.ValidationError(
                "Le numéro de téléphone doit contenir entre 7 et 15 chiffres."
            )
        return val

    def validate(self, attrs):
        email = (attrs.get('email') or '').strip()
        telephone = (attrs.get('telephone') or '').strip()
        if not email and not telephone:
            msg = "Veuillez renseigner au moins un e-mail ou un numéro de téléphone."
            raise serializers.ValidationError({'email': msg, 'telephone': msg})
        attrs['email'] = email
        attrs['telephone'] = telephone
        attrs['nom'] = attrs['nom'].strip()
        attrs['description'] = attrs['description'].strip()
        if not attrs['nom']:
            raise serializers.ValidationError({'nom': 'Le nom est obligatoire.'})
        if not attrs['description']:
            raise serializers.ValidationError({'description': 'La description du besoin est obligatoire.'})
        return attrs


def aplatir_erreurs_drf(detail_erreurs) -> dict[str, str]:
    """Transforme les erreurs DRF imbriquées en { "champ": "message en français" }."""
    resultat = {}

    def _walk(obj, prefix=''):
        if isinstance(obj, dict):
            for k, v in obj.items():
                cle = f"{prefix}.{k}" if prefix else str(k)
                _walk(v, cle)
        elif isinstance(obj, list):
            if obj and not isinstance(obj[0], (dict, list)):
                resultat[prefix or 'global'] = str(obj[0])
            else:
                for idx, item in enumerate(obj):
                    _walk(item, f"{prefix}[{idx}]")
        else:
            resultat[prefix or 'global'] = str(obj)

    _walk(detail_erreurs)
    return resultat


def calculer_payload_hash(validated_data: dict) -> str:
    """Empreinte canonique du contenu utile (hors idempotencyKey et honeypot)."""
    donnees_canoniques = {
        'nom': validated_data['nom'],
        'prestation': validated_data['prestation'],
        'description': validated_data['description'],
        'email': validated_data['email'],
        'telephone': validated_data['telephone'],
        'organisation': validated_data.get('organisation', ''),
        'ville': validated_data.get('ville', ''),
        'echeance': validated_data.get('echeance', ''),
        'budgetFcfa': validated_data.get('budgetFcfa'),
        'impression': validated_data.get('impression'),
        'objetsTextile': validated_data.get('objetsTextile'),
        'evenementCampagne': validated_data.get('evenementCampagne'),
    }
    raw = json.dumps(donnees_canoniques, sort_keys=True, ensure_ascii=False)
    return hashlib.sha256(raw.encode('utf-8')).hexdigest()
