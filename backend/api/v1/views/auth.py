import logging
from django.conf import settings
from django.contrib.auth import authenticate, get_user_model
from rest_framework import generics, status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenRefreshView

from api.v1.serializers.auth import (
    ChangePasswordSerializer,
    LoginSerializer,
    MesDemandesSerializer,
    RegisterClientSerializer,
    UserPublicSerializer,
)
from api.v1.serializers.devis import aplatir_erreurs_drf
from apps.demandes.models import Demande
from lib.antispam import calculer_empreinte_client, verifier_et_incrementer_rate_limit

User = get_user_model()
security_logger = logging.getLogger('nexus.security')


def _generer_tokens_reponse(user) -> dict:
    refresh = RefreshToken.for_user(user)
    return {
        'user': UserPublicSerializer(user).data,
        'access': str(refresh.access_token),
        'refresh': str(refresh),
    }


def _verifier_rate_limit_auth(request, scope: str, max_attempts: int | None = None) -> Response | None:
    empreinte = calculer_empreinte_client(request, scope=scope)
    limite = max_attempts if max_attempts is not None else getattr(settings, 'LOGIN_MAX_ATTEMPTS', 5)
    lockout_min = getattr(settings, 'LOGIN_LOCKOUT_MINUTES', 15)
    if not verifier_et_incrementer_rate_limit(empreinte, limite, lockout_min):
        security_logger.warning(
            "Rate limit %s atteint (empreinte=%s)",
            scope,
            empreinte[:12],
        )
        return Response(
            {'detail': 'Trop de tentatives. Veuillez réessayer dans quelques minutes.'},
            status=status.HTTP_429_TOO_MANY_REQUESTS,
        )
    return None


class RegisterClientView(APIView):
    """
    POST /api/v1/auth/register/
    Inscription publique créant exclusivement un compte avec le rôle 'client' (sans accès /admin/).
    """

    authentication_classes = []
    permission_classes = [AllowAny]

    def post(self, request):
        rate_err = _verifier_rate_limit_auth(request, scope='auth_register')
        if rate_err is not None:
            return rate_err

        serializer = RegisterClientSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(
                {'erreurs': aplatir_erreurs_drf(serializer.errors)},
                status=status.HTTP_422_UNPROCESSABLE_ENTITY,
            )

        user = serializer.save()
        return Response(_generer_tokens_reponse(user), status=status.HTTP_201_CREATED)


class ClientLoginView(APIView):
    """
    POST /api/v1/auth/login/
    Connexion JWT dédiée uniquement aux comptes utilisateurs (rôle 'client').
    """

    authentication_classes = []
    permission_classes = [AllowAny]

    def post(self, request):
        rate_err = _verifier_rate_limit_auth(request, scope='auth_client_login')
        if rate_err is not None:
            return rate_err

        serializer = LoginSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(
                {'erreurs': aplatir_erreurs_drf(serializer.errors)},
                status=status.HTTP_422_UNPROCESSABLE_ENTITY,
            )

        email = User.objects.normalize_email(serializer.validated_data['email'].strip())
        password = serializer.validated_data['password']
        user = authenticate(request=request, username=email, password=password)

        if user is None or not user.is_active:
            security_logger.warning(
                "Échec connexion client (empreinte=%s)",
                calculer_empreinte_client(request, scope='auth_client_login')[:12],
            )
            return Response(
                {'detail': 'Identifiants invalides.'},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        if user.role != User.Role.CLIENT or user.is_staff or user.is_superuser:
            security_logger.warning(
                "Tentative connexion staff sur endpoint client (user_id=%s)",
                user.pk,
            )
            return Response(
                {'detail': "Utilisez l'endpoint de connexion administration pour ce compte."},
                status=status.HTTP_403_FORBIDDEN,
            )

        return Response(_generer_tokens_reponse(user), status=status.HTTP_200_OK)


class AdminLoginView(APIView):
    """
    POST /api/v1/auth/admin/login/
    Connexion JWT dédiée strictement aux comptes d'administration / staff (admin, editeur, commercial).
    """

    authentication_classes = []
    permission_classes = [AllowAny]

    def post(self, request):
        rate_err = _verifier_rate_limit_auth(request, scope='auth_admin_login')
        if rate_err is not None:
            return rate_err

        serializer = LoginSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(
                {'erreurs': aplatir_erreurs_drf(serializer.errors)},
                status=status.HTTP_422_UNPROCESSABLE_ENTITY,
            )

        email = User.objects.normalize_email(serializer.validated_data['email'].strip())
        password = serializer.validated_data['password']
        user = authenticate(request=request, username=email, password=password)

        if user is None or not user.is_active:
            security_logger.warning(
                "Échec connexion admin (empreinte=%s)",
                calculer_empreinte_client(request, scope='auth_admin_login')[:12],
            )
            return Response(
                {'detail': 'Identifiants invalides.'},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        roles_staff = {User.Role.ADMIN, User.Role.EDITEUR, User.Role.COMMERCIAL}
        if not (user.is_staff and (user.role in roles_staff or user.is_superuser)):
            security_logger.warning(
                "Tentative accès admin non autorisé (user_id=%s, role=%s)",
                user.pk,
                user.role,
            )
            return Response(
                {'detail': "Accès réservé aux comptes d'administration."},
                status=status.HTTP_403_FORBIDDEN,
            )

        return Response(_generer_tokens_reponse(user), status=status.HTTP_200_OK)


class MeView(APIView):
    """GET /api/v1/auth/me/ — Profil de l'utilisateur authentifié."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(UserPublicSerializer(request.user).data)


class MesDemandesView(generics.ListAPIView):
    """GET /api/v1/auth/mes-demandes/ — Demandes associées au compte connecté."""

    permission_classes = [IsAuthenticated]
    serializer_class = MesDemandesSerializer
    pagination_class = None

    def get_queryset(self):
        return Demande.objects.filter(utilisateur=self.request.user).order_by('-created_at')


class ChangePasswordView(APIView):
    """POST /api/v1/auth/change-password/ — Permet à l'utilisateur connecté de changer son mot de passe."""

    permission_classes = [IsAuthenticated]

    def post(self, request):
        rate_err = _verifier_rate_limit_auth(request, scope='auth_change_password', max_attempts=10)
        if rate_err is not None:
            return rate_err

        serializer = ChangePasswordSerializer(data=request.data, context={'user': request.user})
        if not serializer.is_valid():
            return Response(
                {'erreurs': aplatir_erreurs_drf(serializer.errors)},
                status=status.HTTP_422_UNPROCESSABLE_ENTITY,
            )

        current_password = serializer.validated_data['current_password']
        if not request.user.check_password(current_password):
            security_logger.warning(
                "Échec changement mot de passe (user_id=%s)",
                request.user.pk,
            )
            return Response(
                {'detail': 'Le mot de passe actuel est incorrect.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        request.user.set_password(serializer.validated_data['new_password'])
        request.user.save(update_fields=['password'])
        security_logger.warning(
            "Mot de passe modifié avec succès (user_id=%s)",
            request.user.pk,
        )
        return Response({'detail': 'Mot de passe mis à jour avec succès.'}, status=status.HTTP_200_OK)


class NexusTokenRefreshView(TokenRefreshView):
    """POST /api/v1/auth/refresh/ — Renouvellement du token d'accès JWT (avec rate limiting)."""
    authentication_classes = []
    permission_classes = [AllowAny]

    def post(self, request, *args, **kwargs):
        rate_err = _verifier_rate_limit_auth(request, scope='auth_refresh', max_attempts=30)
        if rate_err is not None:
            return rate_err
        return super().post(request, *args, **kwargs)
