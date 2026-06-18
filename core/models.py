from django.conf import settings
from django.contrib.auth.models import AbstractUser
from django.db import models


class User(AbstractUser):
    ROLE_CHOICES = [
        ('admin', 'Admin'),
        ('doctor', 'Doctor'),
        ('dispatcher', 'Dispatcher'),
        ('hospital_staff', 'Hospital Staff'),
    ]
    role = models.CharField(max_length=32, choices=ROLE_CHOICES, default='doctor')


class Hospital(models.Model):
    name = models.CharField(max_length=255)
    county = models.CharField(max_length=128)
    sub_county = models.CharField(max_length=128, blank=True)
    address = models.TextField(blank=True)
    latitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    longitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    has_icu = models.BooleanField(default=False)
    has_ventilator = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.name


class Resource(models.Model):
    hospital = models.ForeignKey(Hospital, related_name='resources', on_delete=models.CASCADE)
    resource_type = models.CharField(max_length=128)
    quantity = models.PositiveIntegerField(default=0)
    last_updated = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.hospital.name} - {self.resource_type}"


class BloodBank(models.Model):
    hospital = models.ForeignKey(Hospital, related_name='blood_banks', on_delete=models.CASCADE)
    blood_group = models.CharField(max_length=5)
    units_available = models.PositiveIntegerField(default=0)
    last_updated = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = ('hospital', 'blood_group')

    def __str__(self):
        return f"{self.hospital.name} - {self.blood_group}"


class Ambulance(models.Model):
    hospital = models.ForeignKey(Hospital, related_name='ambulances', on_delete=models.CASCADE)
    identifier = models.CharField(max_length=128, unique=True)
    is_available = models.BooleanField(default=True)
    current_latitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    current_longitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.identifier


class Patient(models.Model):
    GENDER_CHOICES = [
        ('male', 'Male'),
        ('female', 'Female'),
        ('other', 'Other'),
    ]

    first_name = models.CharField(max_length=128)
    last_name = models.CharField(max_length=128)
    date_of_birth = models.DateField(null=True, blank=True)
    gender = models.CharField(max_length=16, choices=GENDER_CHOICES, default='male')
    phone = models.CharField(max_length=32, blank=True)
    blood_group = models.CharField(max_length=5, blank=True)
    medical_history = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.first_name} {self.last_name}"


class ClinicalAssessment(models.Model):
    patient = models.ForeignKey(Patient, related_name='assessments', on_delete=models.CASCADE)
    assessed_by = models.ForeignKey(settings.AUTH_USER_MODEL, related_name='clinical_assessments', on_delete=models.SET_NULL, null=True, blank=True)
    symptoms = models.JSONField(default=dict, blank=True)
    vital_signs = models.JSONField(default=dict, blank=True)
    severity_index = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True)
    urgency_level = models.CharField(max_length=64, blank=True)
    explanation = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Assessment for {self.patient}"


class Referral(models.Model):
    patient = models.ForeignKey(Patient, related_name='referrals', on_delete=models.CASCADE)
    referred_by = models.ForeignKey(settings.AUTH_USER_MODEL, related_name='referrals', on_delete=models.SET_NULL, null=True, blank=True)
    origin_facility = models.ForeignKey(Hospital, related_name='outgoing_referrals', on_delete=models.SET_NULL, null=True, blank=True)
    destination_facility = models.ForeignKey(Hospital, related_name='incoming_referrals', on_delete=models.SET_NULL, null=True, blank=True)
    requested_specialist = models.CharField(max_length=128, blank=True)
    required_blood_group = models.CharField(max_length=5, blank=True)
    status = models.CharField(max_length=64, default='pending')
    referral_score = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True)
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Referral for {self.patient} to {self.destination_facility}"
