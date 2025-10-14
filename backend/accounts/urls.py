from django.urls import path
from .views import RegisterAPIView, MyTokenObtainPairView, ProfileAPIView, UserListAPIView, UserDetailAdminAPIView
from rest_framework_simplejwt.views import TokenRefreshView

urlpatterns = [
    path('register/', RegisterAPIView.as_view(), name='register'),
    path('token/', MyTokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('profile/', ProfileAPIView.as_view(), name='profile'),
    path('users/', UserListAPIView.as_view(), name='user-list'),           # admin only
    path('users/<int:pk>/', UserDetailAdminAPIView.as_view(), name='user-detail-admin'),  # admin only
]
