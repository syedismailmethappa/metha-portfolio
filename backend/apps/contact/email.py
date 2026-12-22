"""Send portfolio contact submissions through Google's official Gmail API (OAuth2 over HTTPS)."""

import base64
from email.message import EmailMessage

import requests
from django.conf import settings
from google.auth.exceptions import GoogleAuthError, RefreshError, TransportError
from google.auth.transport.requests import Request as GoogleAuthRequest
from google.oauth2.credentials import Credentials

GMAIL_TOKEN_URI = 'https://oauth2.googleapis.com/token'
GMAIL_SEND_ENDPOINT = 'https://gmail.googleapis.com/gmail/v1/users/me/messages/send'
GMAIL_SEND_SCOPES = ['https://www.googleapis.com/auth/gmail.send']


class EmailDeliveryError(Exception):
    """Raised when OAuth2 token refresh or Gmail API delivery fails."""


def _strip_breaks(value: str) -> str:
    return ' '.join(str(value or '').replace('\r', ' ').replace('\n', ' ').split())


def is_gmail_api_configured() -> bool:
    return all(
        (
            settings.GOOGLE_CLIENT_ID,
            settings.GOOGLE_CLIENT_SECRET,
            settings.GOOGLE_REFRESH_TOKEN,
            settings.GOOGLE_SENDER_EMAIL,
            settings.CONTACT_RECEIVER_EMAIL,
        )
    )


def _build_raw_message(data: dict[str, str]) -> str:
    safe_name = _strip_breaks(data['name'])
    safe_email = _strip_breaks(data['email'])
    safe_subject = _strip_breaks(data['subject'])
    sender_email = _strip_breaks(settings.GOOGLE_SENDER_EMAIL)
    receiver_email = _strip_breaks(settings.CONTACT_RECEIVER_EMAIL)

    message = EmailMessage()
    message['From'] = sender_email
    message['To'] = receiver_email
    message['Reply-To'] = safe_email
    message['Subject'] = f'Portfolio contact: {safe_subject}'
    message.set_content(
        f'Name: {safe_name}\n'
        f'Email: {safe_email}\n'
        f'Subject: {safe_subject}\n\n'
        f"{data['message']}",
        subtype='plain',
        charset='utf-8',
    )

    return base64.urlsafe_b64encode(message.as_bytes()).decode('ascii')


def _get_access_token(timeout: int) -> str:
    credentials = Credentials(
        token=None,
        refresh_token=settings.GOOGLE_REFRESH_TOKEN,
        token_uri=GMAIL_TOKEN_URI,
        client_id=settings.GOOGLE_CLIENT_ID,
        client_secret=settings.GOOGLE_CLIENT_SECRET,
        scopes=GMAIL_SEND_SCOPES,
    )

    with requests.Session() as session:
        original_request = session.request

        def request_with_timeout(method, url, **kwargs):
            kwargs.setdefault('timeout', timeout)
            return original_request(method, url, **kwargs)

        session.request = request_with_timeout

        try:
            credentials.refresh(GoogleAuthRequest(session=session))
        except RefreshError as error:
            raise EmailDeliveryError(
                'Gmail OAuth2 token refresh was rejected. Verify client credentials and refresh token.'
            ) from error
        except (TransportError, GoogleAuthError, requests.RequestException) as error:
            raise EmailDeliveryError(
                f'Gmail OAuth2 token endpoint unreachable ({type(error).__name__}).'
            ) from error

    if not credentials.token:
        raise EmailDeliveryError('Gmail OAuth2 refresh did not return an access token.')

    return credentials.token


def send_contact_email(data: dict[str, str]) -> str:
    """Send contact email via Gmail API and return the accepted Gmail message ID."""
    if not is_gmail_api_configured():
        raise EmailDeliveryError('Gmail API OAuth2 credentials are incomplete.')

    timeout = int(getattr(settings, 'EMAIL_TIMEOUT', 15))
    access_token = _get_access_token(timeout)
    raw_message = _build_raw_message(data)

    try:
        response = requests.post(
            GMAIL_SEND_ENDPOINT,
            headers={
                'Authorization': f'Bearer {access_token}',
                'Content-Type': 'application/json',
            },
            json={'raw': raw_message},
            timeout=timeout,
        )
    except requests.RequestException as error:
        raise EmailDeliveryError(
            f'Gmail API send request failed ({type(error).__name__}).'
        ) from error

    if response.status_code in (401, 403):
        raise EmailDeliveryError(
            f'Gmail API authorization failed (HTTP {response.status_code}). Verify gmail.send scope and authorized account.'
        )

    if response.status_code < 200 or response.status_code >= 300:
        raise EmailDeliveryError(
            f'Gmail API rejected the message (HTTP {response.status_code}).'
        )

    try:
        payload = response.json()
    except ValueError as error:
        raise EmailDeliveryError('Gmail API returned an unreadable response.') from error

    message_id = payload.get('id') if isinstance(payload, dict) else None
    if not message_id:
        raise EmailDeliveryError('Gmail API did not confirm message acceptance.')

    return str(message_id)
