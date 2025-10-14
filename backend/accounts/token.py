# accounts/token.py
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from .models import User
from .serializers import UserSerializer

class MyTokenObtainPairSerializer(TokenObtainPairSerializer):
    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        token['rol'] = user.rol
        token['name'] = f"{user.nombres} {user.apellidos}"
        return token

    # hace que el serializer use el campo email como "username"
    username_field = User.EMAIL_FIELD
