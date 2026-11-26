from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static
from rest_framework.authtoken.views import obtain_auth_token
from learning.views import RegisterAPIView, HealthAPIView

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/health/", HealthAPIView.as_view()),
    path("api/auth/register/", RegisterAPIView.as_view()),
    path("api/auth/login/", obtain_auth_token),
    path("api/", include("learning.urls")),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
