from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as DjangoUserAdmin
from .models import User, Hospital, Resource, BloodBank, Ambulance, Patient, ClinicalAssessment, Referral


@admin.register(User)
class UserAdmin(DjangoUserAdmin):
    fieldsets = DjangoUserAdmin.fieldsets + (
        ('Role', {'fields': ('role',)}),
    )
    list_display = ('username', 'email', 'role', 'is_staff', 'is_active')


admin.site.register(Hospital)
admin.site.register(Resource)
admin.site.register(BloodBank)
admin.site.register(Ambulance)
admin.site.register(Patient)
admin.site.register(ClinicalAssessment)
admin.site.register(Referral)
