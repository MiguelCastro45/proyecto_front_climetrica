from django.db import models

# Create your models here.
from django.db import models
from accounts.models import User  # para relacionar con el usuario que sube

class TimeSeries(models.Model):
    usuario = models.ForeignKey(User, on_delete=models.CASCADE, related_name="series")
    nombre = models.CharField(max_length=255)  # nombre del archivo o de la serie
    archivo = models.FileField(upload_to="series/")  # carpeta en media/series/
    fecha_subida = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.nombre} - {self.usuario.email}"
