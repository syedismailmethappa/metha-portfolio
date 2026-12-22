from smtplib import SMTPException

from django.conf import settings
from django.core.mail import BadHeaderError, EmailMessage


class EmailDeliveryError(Exception):
    pass


def _strip_breaks(value: str) -> str:
    return ' '.join(str(value or '').replace('\r', ' ').replace('\n', ' ').split())


def send_contact_email(data: dict[str, str]) -> None:
    safe_name = _strip_breaks(data['name'])
    safe_email = _strip_breaks(data['email'])
    safe_subject = _strip_breaks(data['subject'])

    message = EmailMessage(
        subject=f'Portfolio contact: {safe_subject}',
        body=(
            f'Name: {safe_name}\n'
            f'Email: {safe_email}\n'
            f'Subject: {safe_subject}\n\n'
            f"{data['message']}"
        ),
        from_email=settings.DEFAULT_FROM_EMAIL or settings.EMAIL_HOST_USER,
        to=[settings.CONTACT_RECEIVER_EMAIL],
        reply_to=[safe_email],
    )

    try:
        sent_count = message.send(fail_silently=False)
    except (BadHeaderError, SMTPException, OSError) as error:
        raise EmailDeliveryError(
            f'SMTP delivery failed ({type(error).__name__}).'
        ) from error

    if sent_count != 1:
        raise EmailDeliveryError('SMTP server did not accept the message.')
