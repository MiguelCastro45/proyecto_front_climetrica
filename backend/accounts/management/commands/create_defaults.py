# accounts/management/commands/create_defaults.py
from django.core.management.base import BaseCommand
from accounts.models import User

class Command(BaseCommand):
    help = 'Crear usuario admin y 3 usuarios (productor, inversionista, proveedor)'

    def handle(self, *args, **options):
        if not User.objects.filter(email='admin@miapp.com').exists():
            User.objects.create_superuser(email='admin@miapp.com', password='AdminPass123', nombres='Admin', apellidos='Local', rol='admin')
            self.stdout.write(self.style.SUCCESS('Admin creado: admin@miapp.com / AdminPass123'))
        users = [
            ('prod@miapp.com','ProdPass123','Carlos','Productor','productor'),
            ('inv@miapp.com','InvPass123','Ana','Inversionista','inversionista'),
            ('prov@miapp.com','ProvPass123','Luis','Proveedor','proveedor'),
        ]
        for email,pw,nombre,apellido,rol in users:
            if not User.objects.filter(email=email).exists():
                User.objects.create_user(email=email,password=pw,nombres=nombre,apellidos=apellido,rol=rol)
                self.stdout.write(self.style.SUCCESS(f'Usuario creado: {email} / {pw}'))
