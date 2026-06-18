from django.contrib.auth import get_user_model
from rest_framework import serializers
from .models import Hospital, Resource, BloodBank, Ambulance, Patient, ClinicalAssessment, Referral

User = get_user_model()


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'role', 'first_name', 'last_name']
        read_only_fields = ['id']


class HospitalSerializer(serializers.ModelSerializer):
    class Meta:
        model = Hospital
        fields = '__all__'


class ResourceSerializer(serializers.ModelSerializer):
    class Meta:
        model = Resource
        fields = '__all__'


class BloodBankSerializer(serializers.ModelSerializer):
    class Meta:
        model = BloodBank
        fields = '__all__'


class AmbulanceSerializer(serializers.ModelSerializer):
    class Meta:
        model = Ambulance
        fields = '__all__'


class PatientSerializer(serializers.ModelSerializer):
    class Meta:
        model = Patient
        fields = '__all__'


class ClinicalAssessmentSerializer(serializers.ModelSerializer):
    class Meta:
        model = ClinicalAssessment
        fields = '__all__'
        read_only_fields = ['severity_index', 'explanation', 'created_at', 'updated_at']


class ReferralSerializer(serializers.ModelSerializer):
    class Meta:
        model = Referral
        fields = '__all__'
        read_only_fields = ['referral_score', 'created_at', 'updated_at']
