from django.conf import settings
from django.contrib.auth import authenticate, get_user_model
from rest_framework import generics, status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenRefreshView

from api.v1.serializers.auth import (
    LoginSerializer,
    MesDemandesSerializer,
    RegisterClientSerializer,
    UserPublicSerializer,
)
from api.v1.serializers.devis import aplatir_erreurs_drf
from apps.demandes.models import Demande
from lib.antispam import calculer_empreinte_client, verifier_et_incrementer_rate_limit

User = get_user_model()


def _generer_tokens_reponse(user) -> dict:
    refresh = RefreshToken.for_user(user)
    return {
        'user': UserPublicSerializer(user).data,
        'access': str(refresh.access_token),
        'refresh': str(refresh),
    }


def _verifier_rate_limit_auth(request, scope: str) -> Response | None:
    empreinte = calculer_empreinte_client(request, scope=scope)
    max_attempts = getattr(settings, 'LOGIN_MAX_ATTEMPTS', 5)
    lockout_min = getattr(settings, 'LOGIN_LOCKOUT_MINUTES', 15)
    if not verifier_et_incrementer_rate_limit(empreinte, max_attempts, lockout_min):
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
            return Response(
                {'detail': 'Identifiants invalides.'},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        if user.role != User.Role.CLIENT or user.is_staff or user.is_superuser:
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
            return Response(
                {'detail': 'Identifiants invalides.'},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        roles_staff = {User.Role.ADMIN, User.Role.EDITEUR, User.Role.COMMERCIAL}
        if not (user.is_staff and (user.role in roles_staff or user.is_superuser)):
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


class NexusTokenRefreshView(TokenRefreshView):
    """POST /api/v1/auth/refresh/ — Renouvellement du token d'accès JWT."""
    authentication_classes = []
    permission_classes = [AllowAny]
