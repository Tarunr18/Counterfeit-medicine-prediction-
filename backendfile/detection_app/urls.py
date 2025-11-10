from django.urls import path
from . import views

urlpatterns = [
    path('predict/', views.predict_medicine, name='predict_medicine'),
    path('report/', views.submit_report, name='submit_report'),
    path('verify-name/', views.verify_medicine_name, name='verify_medicine_name'),
    path('medicine-info/', views.medicine_info_by_name, name='medicine_info_by_name'),
    
]
