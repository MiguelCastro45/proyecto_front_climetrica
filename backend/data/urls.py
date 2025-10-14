# backend/data/urls.py
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import TimeSeriesViewSet

router = DefaultRouter()
router.register(r'series', TimeSeriesViewSet, basename="series")

urlpatterns = [
    path('', include(router.urls)),
]