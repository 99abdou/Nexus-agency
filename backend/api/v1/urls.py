from django.urls import path
from api.v1.views.admin import (
    AdminDashboardView,
    AdminDemandeDetailView,
    AdminDemandeExportCSVView,
    AdminDemandeListView,
    AdminDemandeNoteCreateView,
    AdminDemandeRelancerView,
    AdminEquipeListView,
    AdminExpertiseDetailView,
    AdminExpertiseListCreateView,
    AdminMediaDetailView,
    AdminMediaListCreateView,
    AdminNotificationsView,
    AdminRealisationDetailView,
    AdminRealisationListCreateView,
    AdminReglagesView,
    AdminUserDetailView,
    AdminUserListCreateView,
)
from api.v1.views.auth import (
    AdminLoginView,
    ClientLoginView,
    MeView,
    MesDemandesView,
    NexusTokenRefreshView,
    RegisterClientView,
)
from api.v1.views.devis import DevisCreateView
from api.v1.views.mesure import MesureCreateView
from api.v1.views.public import (
    ExpertiseDetailView,
    ExpertiseListView,
    PreviewExpertiseView,
    PreviewRealisationView,
    PreviewTokenView,
    RealisationDetailView,
    RealisationListView,
    ReglagesPublicsView,
)
from api.v1.views.statistiques import StatistiquesMensuellesAPIView

app_name = 'api_v1'

urlpatterns = [
    path('auth/register/', RegisterClientView.as_view(), name='auth-register'),
    path('auth/login/', ClientLoginView.as_view(), name='auth-client-login'),
    path('auth/admin/login/', AdminLoginView.as_view(), name='auth-admin-login'),
    path('auth/refresh/', NexusTokenRefreshView.as_view(), name='auth-refresh'),
    path('auth/me/', MeView.as_view(), name='auth-me'),
    path('auth/mes-demandes/', MesDemandesView.as_view(), name='auth-mes-demandes'),
    path('expertises/', ExpertiseListView.as_view(), name='expertises-list'),
    path('expertises/<slug:slug>/', ExpertiseDetailView.as_view(), name='expertises-detail'),
    path('realisations/', RealisationListView.as_view(), name='realisations-list'),
    path('realisations/<slug:slug>/', RealisationDetailView.as_view(), name='realisations-detail'),
    path('reglages/', ReglagesPublicsView.as_view(), name='reglages-publics'),
    path('preview/token/', PreviewTokenView.as_view(), name='preview-token'),
    path('preview/realisations/<slug:slug>/', PreviewRealisationView.as_view(), name='preview-realisation'),
    path('preview/expertises/<slug:slug>/', PreviewExpertiseView.as_view(), name='preview-expertise'),
    path('devis/', DevisCreateView.as_view(), name='devis-create'),
    path('mesure/', MesureCreateView.as_view(), name='mesure-create'),
    path('statistiques/', StatistiquesMensuellesAPIView.as_view(), name='statistiques-mensuelles'),
    # Endpoints Back-Office / Admin (RBAC strict par rôle JWT)
    path('admin/dashboard/', AdminDashboardView.as_view(), name='admin-dashboard'),
    path('admin/notifications/', AdminNotificationsView.as_view(), name='admin-notifications'),
    path('admin/equipe/', AdminEquipeListView.as_view(), name='admin-equipe'),
    path('admin/demandes/', AdminDemandeListView.as_view(), name='admin-demandes-list'),
    path('admin/demandes/export-csv/', AdminDemandeExportCSVView.as_view(), name='admin-demandes-export-csv'),
    path('admin/demandes/<int:pk>/', AdminDemandeDetailView.as_view(), name='admin-demandes-detail'),
    path('admin/demandes/<int:pk>/notes/', AdminDemandeNoteCreateView.as_view(), name='admin-demandes-notes'),
    path('admin/demandes/<int:pk>/relancer/', AdminDemandeRelancerView.as_view(), name='admin-demandes-relancer'),
    path('admin/expertises/', AdminExpertiseListCreateView.as_view(), name='admin-expertises-list'),
    path('admin/expertises/<int:pk>/', AdminExpertiseDetailView.as_view(), name='admin-expertises-detail'),
    path('admin/realisations/', AdminRealisationListCreateView.as_view(), name='admin-realisations-list'),
    path('admin/realisations/<int:pk>/', AdminRealisationDetailView.as_view(), name='admin-realisations-detail'),
    path('admin/medias/', AdminMediaListCreateView.as_view(), name='admin-medias-list'),
    path('admin/medias/<int:pk>/', AdminMediaDetailView.as_view(), name='admin-medias-detail'),
    path('admin/users/', AdminUserListCreateView.as_view(), name='admin-users-list'),
    path('admin/users/<int:pk>/', AdminUserDetailView.as_view(), name='admin-users-detail'),
    path('admin/reglages/', AdminReglagesView.as_view(), name='admin-reglages'),
]
