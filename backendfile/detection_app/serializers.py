# backend/detection_app/serializers.py

from rest_framework import serializers
from .models import Report

class PredictionDetailSerializer(serializers.Serializer):
    x = serializers.FloatField()
    y = serializers.FloatField()
    width = serializers.FloatField()
    height = serializers.FloatField()
    class_name = serializers.CharField(source='class', required=False) # Roboflow uses 'class', which is a Python keyword
    confidence = serializers.FloatField()
    extracted_text = serializers.CharField(required=False, allow_blank=True)


class ImageDetailSerializer(serializers.Serializer):
    width = serializers.IntegerField()
    height = serializers.IntegerField()


class ImageInferenceSerializer(serializers.Serializer):
    predictions = PredictionDetailSerializer(many=True) # Many because there can be multiple predictions
    image = ImageDetailSerializer() # Nested serializer for image details
    is_counterfeit = serializers.BooleanField(required=False)
    confidence_score = serializers.FloatField(required=False)
    message = serializers.CharField(required=False)
    ocr_extracted = serializers.DictField(required=False)
    excel_matches = serializers.ListField(required=False)
    excel_num_matches = serializers.IntegerField(required=False)
    match_strategy = serializers.CharField(required=False)
    verified = serializers.BooleanField(required=False)
    verification_details = serializers.DictField(required=False)
    verified_from_excel = serializers.BooleanField(required=False)
    medicine_info = serializers.DictField(required=False)
    medicine_info_error = serializers.CharField(required=False)
    gemini_medicine_info = serializers.DictField(required=False)
    gemini_medicine_info_error = serializers.CharField(required=False)
    ocr_error = serializers.CharField(required=False)

class ReportSerializer(serializers.ModelSerializer):
    class Meta:
        model = Report
        fields = ['image', 'concerns', 'submitted_at']
