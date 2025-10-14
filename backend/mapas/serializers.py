from rest_framework import serializers
from .models import Mapa

class MapaSerializer(serializers.ModelSerializer):
    class Meta:
        model = Mapa
        fields = '__all__'
        read_only_fields = ['usuario', 'fecha_subida']
