from django.shortcuts import render

# Create your views here.
from rest_framework import viewsets, permissions
from .models import TimeSeries
from .serializers import TimeSeriesSerializer

class TimeSeriesViewSet(viewsets.ModelViewSet):
    serializer_class = TimeSeriesSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        # cada usuario ve solo sus series
        return TimeSeries.objects.filter(usuario=self.request.user)

    def perform_create(self, serializer):
        serializer.save(usuario=self.request.user)
