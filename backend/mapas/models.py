from django.db import models

# Create your models here.
from django.db import models
from django.contrib.auth import get_user_model

User = get_user_model()

class Mapa(models.Model):
    usuario = models.ForeignKey(User, on_delete=models.CASCADE, related_name='mapas')
    nombre = models.CharField(max_length=255)
    archivo = models.FileField(upload_to='mapas/')
    fecha_subida = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.nombre
