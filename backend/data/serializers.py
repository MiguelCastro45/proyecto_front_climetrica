from rest_framework import serializers
from .models import TimeSeries

class TimeSeriesSerializer(serializers.ModelSerializer):
    class Meta:
        model = TimeSeries
        fields = "__all__"
        read_only_fields = ("usuario", "fecha_subida")
