from django.urls import path, include
from rest_framework import routers
from .views import (
    UserViewSet,
    HospitalViewSet,
    ResourceViewSet,
    BloodBankViewSet,
    AmbulanceViewSet,
    PatientViewSet,
    ClinicalAssessmentViewSet,
    ReferralViewSet,
)
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

router = routers.DefaultRouter()
router.register(r'users', UserViewSet)
router.register(r'hospitals', HospitalViewSet)
router.register(r'resources', ResourceViewSet)
router.register(r'blood-banks', BloodBankViewSet)
router.register(r'ambulances', AmbulanceViewSet)
router.register(r'patients', PatientViewSet)
router.register(r'assessments', ClinicalAssessmentViewSet)
router.register(r'referrals', ReferralViewSet)

urlpatterns = [
    path('', include(router.urls)),
    path('auth/token/', TokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('auth/token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
]
