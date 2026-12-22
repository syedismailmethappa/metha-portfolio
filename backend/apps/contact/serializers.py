"""Validation for public contact submissions."""

from rest_framework import serializers

from .models import ContactMessage


class ContactSerializer(serializers.ModelSerializer):
    # Honeypot. Visitors never see this field; bots that fill every input get rejected.
    hp_field = serializers.CharField(required=False, allow_blank=True, write_only=True)

    class Meta:
        model = ContactMessage
        fields = ['name', 'email', 'subject', 'message', 'hp_field']

    def validate_hp_field(self, value):
        if value and value.strip():
            raise serializers.ValidationError('This message could not be sent.')
        return value

    def validate_name(self, value):
        cleaned = ' '.join(value.split())
        if len(cleaned) < 2 or not any(char.isalpha() for char in cleaned):
            raise serializers.ValidationError('Please enter your name.')
        return cleaned

    def validate_email(self, value):
        return value.strip().lower()

    def validate_subject(self, value):
        cleaned = ' '.join(value.split())
        if len(cleaned) < 3:
            raise serializers.ValidationError('Please enter a subject of at least 3 characters.')
        return cleaned

    def validate_message(self, value):
        cleaned = value.strip()
        if len(cleaned) < 10:
            raise serializers.ValidationError('Please enter a message of at least 10 characters.')
        if len(cleaned) > 2000:
            raise serializers.ValidationError('Please keep the message under 2000 characters.')
        compact = cleaned.replace(' ', '')
        if compact and len(set(compact)) < 3:
            raise serializers.ValidationError('Please write a slightly more detailed message.')
        return cleaned

    def create(self, validated_data):
        validated_data.pop('hp_field', None)
        return super().create(validated_data)
