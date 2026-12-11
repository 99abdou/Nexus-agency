from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.http import HttpResponse
from django.urls import include, path
from api.v1.views.statistiques import admin_statistiques_view

admin.site.site_header = "NEXUS Agency — Administration"
admin.site.site_title = "NEXUS Admin"
admin.site.index_title = "Tableau de bord de gestion"


def robots_txt(request):
    if getattr(settings, 'ROBOTS_INDEXING_ENABLED', False):
        content = "User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /api/v1/preview/\n"
    else:
        content = "User-agent: *\nDisallow: /\n"
    return HttpResponse(content, content_type='text/plain; charset=utf-8')


urlpatterns = [
    path('admin/statistiques/', admin.site.admin_view(admin_statistiques_view), name='admin-statistiques'),
    path('admin/', admin.site.urls),
    path('api/v1/', include('api.v1.urls')),
    path('robots.txt', robots_txt, name='robots-txt'),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
    urlpatterns += static(settings.STATIC_URL, document_root=settings.STATIC_ROOT)
