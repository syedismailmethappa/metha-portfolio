"""Public endpoints for health checks and contact submissions."""

import logging

from django.conf import settings
from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import AnonRateThrottle
from rest_framework.views import APIView

from .email import EmailDeliveryError, send_contact_email
from .serializers import ContactSerializer

logger = logging.getLogger(__name__)


class ContactRateThrottle(AnonRateThrottle):
    """Limit anonymous contact posts per IP. This is the basic spam throttle."""

    scope = 'contact'


class HealthView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]
    throttle_classes = []

    def get(self, request):
        email_configured = all(
            (
                settings.EMAIL_HOST_USER,
                settings.EMAIL_HOST_PASSWORD,
                settings.CONTACT_RECEIVER_EMAIL,
            )
        )
        return Response(
            {
                'status': 'ok',
                'service': 'portfolio-api',
                'emailConfigured': email_configured,
            }
        )


class ContactView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]
    throttle_classes = [ContactRateThrottle]

    def post(self, request):
        serializer = ContactSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(
                {'ok': False, 'errors': serializer.errors},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not all(
            (
                settings.EMAIL_HOST_USER,
                settings.EMAIL_HOST_PASSWORD,
                settings.CONTACT_RECEIVER_EMAIL,
            )
        ):
            logger.error('Gmail SMTP settings are incomplete.')
            return Response(
                {
                    'ok': False,
                    'message': 'Email delivery is not configured. Please try again later.',
                },
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        data = serializer.validated_data
        try:
            send_contact_email(data)
        except EmailDeliveryError:
            logger.exception('Unable to deliver portfolio contact email via Gmail SMTP.')
            return Response(
                {
                    'ok': False,
                    'message': 'We could not deliver your message right now. Please try again later.',
                },
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        serializer.save()
        return Response(
            {'ok': True, 'message': 'Thanks. Your message has been sent.'},
            status=status.HTTP_201_CREATED,
        )
