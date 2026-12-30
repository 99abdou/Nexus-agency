from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import serializers

from api.v1.serializers.devis import StrictFieldsMixin
from apps.demandes.models import Demande

User = get_user_model()


class UserPublicSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ('id', 'email', 'nom', 'role')


class RegisterClientSerializer(StrictFieldsMixin, serializers.Serializer):
    email = serializers.EmailField(
        max_length=254,
        required=True,
        error_messages={
            'required': "L'adresse e-mail est obligatoire.",
            'invalid': "Le format de l'adresse e-mail est invalide.",
        },
    )
    nom = serializers.CharField(
        max_length=255,
        required=True,
        allow_blank=False,
        error_messages={
            'required': 'Le nom est obligatoire.',
            'blank': 'Le nom est obligatoire.',
        },
    )
    password = serializers.CharField(
        write_only=True,
        min_length=8,
        max_length=128,
        required=True,
        error_messages={
            'required': 'Le mot de passe est obligatoire.',
            'min_length': 'Le mot de passe doit contenir au moins 8 caractères.',
        },
    )

    def validate_email(self, value):
        email = User.objects.normalize_email(value.strip())
        if User.objects.filter(email__iexact=email).exists():
            raise serializers.ValidationError("Un compte existe déjà avec cette adresse e-mail.")
        return email

    def validate_password(self, value):
        try:
            validate_password(value)
        except DjangoValidationError as exc:
            raise serializers.ValidationError(list(exc.messages))
        return value

    def create(self, validated_data):
        return User.objects.create_user(
            email=validated_data['email'],
            password=validated_data['password'],
            nom=validated_data['nom'].strip(),
            role=User.Role.CLIENT,
            is_staff=False,
            is_superuser=False,
        )


class LoginSerializer(StrictFieldsMixin, serializers.Serializer):
    email = serializers.EmailField(
        required=True,
        error_messages={
            'required': "L'adresse e-mail est obligatoire.",
            'invalid': "Le format de l'adresse e-mail est invalide.",
        },
    )
    password = serializers.CharField(
        write_only=True,
        required=True,
        allow_blank=False,
        error_messages={
            'required': 'Le mot de passe est obligatoire.',
            'blank': 'Le mot de passe est obligatoire.',
        },
    )


class ChangePasswordSerializer(StrictFieldsMixin, serializers.Serializer):
    current_password = serializers.CharField(
        write_only=True,
        required=True,
        allow_blank=False,
        error_messages={
            'required': 'Le mot de passe actuel est obligatoire.',
            'blank': 'Le mot de passe actuel est obligatoire.',
        },
    )
    new_password = serializers.CharField(
        write_only=True,
        min_length=8,
        max_length=128,
        required=True,
        error_messages={
            'required': 'Le nouveau mot de passe est obligatoire.',
            'min_length': 'Le nouveau mot de passe doit contenir au moins 8 caractères.',
        },
    )
    confirm_password = serializers.CharField(
        write_only=True,
        required=True,
        allow_blank=False,
        error_messages={
            'required': 'La confirmation du mot de passe est obligatoire.',
            'blank': 'La confirmation du mot de passe est obligatoire.',
        },
    )

    def validate(self, attrs):
        user = self.context.get('user')
        if attrs['new_password'] != attrs['confirm_password']:
            raise serializers.ValidationError({
                'confirm_password': 'Les deux mots de passe ne correspondent pas.',
            })
        if attrs['new_password'] == attrs['current_password']:
            raise serializers.ValidationError({
                'new_password': "Le nouveau mot de passe doit être différent de l'ancien.",
            })
        try:
            validate_password(attrs['new_password'], user=user)
        except DjangoValidationError as exc:
            raise serializers.ValidationError({'new_password': list(exc.messages)})
        return attrs


class MesDemandesSerializer(serializers.ModelSerializer):
    prestation_libelle = serializers.CharField(source='get_prestation_display', read_only=True)

    class Meta:
        model = Demande
        fields = (
            'reference',
            'prestation',
            'prestation_libelle',
            'description',
            'ville',
            'echeance',
            'budget_fcfa',
            'etat_notification',
            'created_at',
        )
