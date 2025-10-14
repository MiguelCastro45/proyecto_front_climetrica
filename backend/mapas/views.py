from django.shortcuts import render
from rest_framework import viewsets, permissions, generics, status
from rest_framework.response import Response
from rest_framework.views import APIView
from django.core.files.storage import default_storage
from django.conf import settings
import os

from .models import Mapa
from .serializers import MapaSerializer


class MapaViewSet(viewsets.ModelViewSet):
    """
    ViewSet para manejar los mapas del usuario autenticado.
    Permite listar, crear, actualizar y eliminar mapas.
    """
    serializer_class = MapaSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        # Solo los mapas del usuario logeado
        return Mapa.objects.filter(usuario=self.request.user)

    def perform_create(self, serializer):
        serializer.save(usuario=self.request.user)


class MapaListCreateView(generics.ListCreateAPIView):
    """
    Vista que permite listar todos los mapas o crear uno nuevo.
    """
    queryset = Mapa.objects.all()
    serializer_class = MapaSerializer
    permission_classes = [permissions.IsAuthenticated]


class MapaUploadView(APIView):
    """
    Vista para manejar la subida de archivos CSV de mapas.
    Guarda el archivo en /media/mapas/ y devuelve la URL pública.
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, *args, **kwargs):
        uploaded_file = request.FILES.get('file')
        if not uploaded_file:
            return Response({'error': 'No se envió ningún archivo'}, status=status.HTTP_400_BAD_REQUEST)

        # Guarda el archivo en la carpeta media/mapas/
        file_path = default_storage.save(f'mapas/{uploaded_file.name}', uploaded_file)
        file_url = f'{settings.MEDIA_URL}{file_path}'

        return Response({'url': file_url}, status=status.HTTP_201_CREATED)
