from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import MapaViewSet, MapaListCreateView, MapaUploadView

router = DefaultRouter()
router.register(r'mapas', MapaViewSet, basename='mapa')

urlpatterns = [
    path('', include(router.urls)),
    path('mapas/listar/', MapaListCreateView.as_view(), name='mapa-listar'),
    path('mapas/upload/', MapaUploadView.as_view(), name='mapa-upload'),
]
