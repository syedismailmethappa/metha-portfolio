import base64
from email import message_from_bytes
from unittest.mock import Mock, patch

from django.test import SimpleTestCase, TestCase, override_settings
from google.auth.exceptions import RefreshError
from rest_framework.test import APIClient

from .email import (
    GMAIL_SEND_ENDPOINT,
    EmailDeliveryError,
    is_gmail_api_configured,
    send_contact_email,
)
from .models import ContactMessage

TEST_EMAIL_SETTINGS = {
    'GOOGLE_CLIENT_ID': 'test-client-id.apps.googleusercontent.com',
    'GOOGLE_CLIENT_SECRET': 'test-client-secret',
    'GOOGLE_REFRESH_TOKEN': 'test-refresh-token',
    'GOOGLE_SENDER_EMAIL': 'sender@gmail.com',
    'CONTACT_RECEIVER_EMAIL': 'receiver@example.com',
    'EMAIL_TIMEOUT': 7,
}


class ContactApiTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.payload = {
            'name': 'Test User',
            'email': 'Test@Example.com',
            'subject': 'Hello there',
            'message': 'I would like to talk about a project.',
        }

    def test_health(self):
        with override_settings(**TEST_EMAIL_SETTINGS):
            response = self.client.get('/api/health/')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()['status'], 'ok')
        self.assertTrue(response.json()['emailConfigured'])

    def test_health_reports_unconfigured_email(self):
        with override_settings(
            GOOGLE_CLIENT_ID='',
            GOOGLE_CLIENT_SECRET='',
            GOOGLE_REFRESH_TOKEN='',
            GOOGLE_SENDER_EMAIL='',
            CONTACT_RECEIVER_EMAIL='',
        ):
            response = self.client.get('/api/health/')
        self.assertEqual(response.status_code, 200)
        self.assertFalse(response.json()['emailConfigured'])

    def test_contact_saves_message_only_after_gmail_accepts(self):
        with override_settings(**TEST_EMAIL_SETTINGS):
            with patch('apps.contact.views.send_contact_email', return_value='msg-123') as send_email:
                response = self.client.post('/api/contact/', self.payload, format='json')

        self.assertEqual(response.status_code, 201)
        self.assertTrue(response.json()['ok'])
        saved = ContactMessage.objects.get()
        self.assertEqual(saved.email, 'test@example.com')
        self.assertEqual(saved.name, 'Test User')
        send_email.assert_called_once()
        sent = send_email.call_args.args[0]
        self.assertEqual(sent['email'], 'test@example.com')
        self.assertEqual(sent['message'], 'I would like to talk about a project.')

    def test_email_not_configured_returns_service_unavailable(self):
        with override_settings(
            GOOGLE_CLIENT_ID='',
            GOOGLE_CLIENT_SECRET='',
            GOOGLE_REFRESH_TOKEN='',
            GOOGLE_SENDER_EMAIL='',
            CONTACT_RECEIVER_EMAIL='',
        ):
            response = self.client.post('/api/contact/', self.payload, format='json')

        self.assertEqual(response.status_code, 503)
        self.assertFalse(response.json()['ok'])
        self.assertEqual(ContactMessage.objects.count(), 0)

    def test_email_failure_returns_safe_error(self):
        with override_settings(**TEST_EMAIL_SETTINGS):
            with patch(
                'apps.contact.views.send_contact_email',
                side_effect=EmailDeliveryError('Gmail API authorization failed (HTTP 403).'),
            ):
                response = self.client.post('/api/contact/', self.payload, format='json')

        self.assertEqual(response.status_code, 503)
        self.assertFalse(response.json()['ok'])
        self.assertNotIn('test-refresh-token', response.json()['message'])
        self.assertNotIn('test-client-secret', response.json()['message'])
        self.assertEqual(ContactMessage.objects.count(), 0)

    def test_empty_submission_is_rejected(self):
        response = self.client.post('/api/contact/', {}, format='json')
        self.assertEqual(response.status_code, 400)
        self.assertEqual(ContactMessage.objects.count(), 0)
        self.assertIn('name', response.json()['errors'])

    def test_invalid_email_is_rejected(self):
        payload = {**self.payload, 'email': 'not-an-email'}
        response = self.client.post('/api/contact/', payload, format='json')
        self.assertEqual(response.status_code, 400)
        self.assertEqual(ContactMessage.objects.count(), 0)

    def test_short_message_is_rejected(self):
        payload = {**self.payload, 'message': 'too short'}
        response = self.client.post('/api/contact/', payload, format='json')
        self.assertEqual(response.status_code, 400)
        self.assertEqual(ContactMessage.objects.count(), 0)

    def test_honeypot_is_rejected(self):
        payload = {**self.payload, 'hp_field': 'https://spam.example'}
        response = self.client.post('/api/contact/', payload, format='json')
        self.assertEqual(response.status_code, 400)
        self.assertEqual(ContactMessage.objects.count(), 0)

    def test_get_contact_is_not_allowed(self):
        response = self.client.get('/api/contact/')
        self.assertEqual(response.status_code, 405)

    def test_local_frontend_cors_preflight_is_allowed(self):
        response = self.client.options(
            '/api/contact/',
            HTTP_ORIGIN='http://127.0.0.1:5173',
            HTTP_ACCESS_CONTROL_REQUEST_METHOD='POST',
        )
        self.assertEqual(response['Access-Control-Allow-Origin'], 'http://127.0.0.1:5173')


class GmailApiEmailTests(SimpleTestCase):
    SAMPLE_DATA = {
        'name': 'Test User',
        'email': 'test@example.com',
        'subject': 'Hello there',
        'message': 'I would like to talk about a project.',
    }

    def test_is_configured_checks_all_required_values(self):
        with override_settings(**TEST_EMAIL_SETTINGS):
            self.assertTrue(is_gmail_api_configured())
        with override_settings(**{**TEST_EMAIL_SETTINGS, 'GOOGLE_REFRESH_TOKEN': ''}):
            self.assertFalse(is_gmail_api_configured())

    def test_missing_credentials_raises_delivery_error(self):
        with override_settings(**{**TEST_EMAIL_SETTINGS, 'GOOGLE_CLIENT_SECRET': ''}):
            with self.assertRaises(EmailDeliveryError):
                send_contact_email(self.SAMPLE_DATA)

    @override_settings(**TEST_EMAIL_SETTINGS)
    def test_successful_token_refresh_returns_access_token(self):
        from .email import _get_access_token

        def assign_token(self_cred, _request):
            self_cred.token = 'refreshed-access-token'

        with patch('apps.contact.email.Credentials.refresh', autospec=True, side_effect=assign_token) as mock_refresh:
            token = _get_access_token(7)

        mock_refresh.assert_called_once()
        self.assertEqual(token, 'refreshed-access-token')

    @override_settings(**TEST_EMAIL_SETTINGS)
    @patch('apps.contact.email.requests.post')
    @patch('apps.contact.email._get_access_token', return_value='mock-access-token')
    def test_sends_expected_gmail_api_request(self, mock_token, mock_post):
        ok_response = Mock()
        ok_response.status_code = 200
        ok_response.json.return_value = {'id': 'gmail-msg-001'}
        mock_post.return_value = ok_response

        msg_id = send_contact_email(self.SAMPLE_DATA)

        self.assertEqual(msg_id, 'gmail-msg-001')
        mock_token.assert_called_once_with(7)
        mock_post.assert_called_once()
        args, kwargs = mock_post.call_args
        self.assertEqual(args[0], GMAIL_SEND_ENDPOINT)
        self.assertEqual(kwargs['headers']['Authorization'], 'Bearer mock-access-token')
        self.assertEqual(kwargs['timeout'], 7)

        raw_bytes = base64.urlsafe_b64decode(kwargs['json']['raw'].encode('ascii'))
        parsed = message_from_bytes(raw_bytes)
        self.assertEqual(parsed['From'], 'sender@gmail.com')
        self.assertEqual(parsed['To'], 'receiver@example.com')
        self.assertEqual(parsed['Reply-To'], 'test@example.com')
        self.assertEqual(parsed['Subject'], 'Portfolio contact: Hello there')
        self.assertIn('I would like to talk about a project.', parsed.get_payload(decode=True).decode('utf-8'))

    @override_settings(**TEST_EMAIL_SETTINGS)
    @patch('apps.contact.email.Credentials.refresh', side_effect=RefreshError('invalid_grant'))
    def test_refresh_failure_raises_safe_delivery_error(self, _refresh):
        with self.assertRaises(EmailDeliveryError) as ctx:
            send_contact_email(self.SAMPLE_DATA)
        self.assertNotIn('test-refresh-token', str(ctx.exception))
        self.assertNotIn('test-client-secret', str(ctx.exception))

    @override_settings(**TEST_EMAIL_SETTINGS)
    @patch('apps.contact.email.requests.post')
    @patch('apps.contact.email._get_access_token', return_value='mock-access-token')
    def test_missing_message_id_raises_delivery_error(self, _token, mock_post):
        bad_response = Mock()
        bad_response.status_code = 200
        bad_response.json.return_value = {}
        mock_post.return_value = bad_response

        with self.assertRaises(EmailDeliveryError):
            send_contact_email(self.SAMPLE_DATA)

    @override_settings(**TEST_EMAIL_SETTINGS)
    @patch('apps.contact.email.requests.post')
    @patch('apps.contact.email._get_access_token', return_value='mock-access-token')
    def test_api_auth_errors_raise_delivery_error(self, _token, mock_post):
        for status_code in (401, 403):
            with self.subTest(status_code=status_code):
                err_response = Mock()
                err_response.status_code = status_code
                err_response.json.return_value = {'error': 'auth error'}
                mock_post.return_value = err_response

                with self.assertRaises(EmailDeliveryError) as ctx:
                    send_contact_email(self.SAMPLE_DATA)
                self.assertIn(f'HTTP {status_code}', str(ctx.exception))

    @override_settings(**TEST_EMAIL_SETTINGS)
    @patch('apps.contact.email.requests.post')
    @patch('apps.contact.email._get_access_token', return_value='mock-access-token')
    def test_api_bad_request_and_server_errors_raise_delivery_error(self, _token, mock_post):
        for status_code in (400, 500):
            with self.subTest(status_code=status_code):
                err_response = Mock()
                err_response.status_code = status_code
                err_response.json.return_value = {'error': 'request failed'}
                mock_post.return_value = err_response

                with self.assertRaises(EmailDeliveryError) as ctx:
                    send_contact_email(self.SAMPLE_DATA)
                self.assertIn(f'HTTP {status_code}', str(ctx.exception))
