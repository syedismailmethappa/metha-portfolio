from smtplib import SMTPException

from django.conf import settings
from django.core.mail import EmailMessage


class EmailDeliveryError(Exception):
    pass


def send_contact_email(data: dict[str, str]) -> None:
    message = EmailMessage(
        subject=f"Portfolio contact: {data['subject']}",
        body=(
            f"Name: {data['name']}\n"
            f"Email: {data['email']}\n"
            f"Subject: {data['subject']}\n\n"
            f"{data['message']}"
        ),
        from_email=settings.EMAIL_HOST_USER,
        to=[settings.CONTACT_RECEIVER_EMAIL],
        reply_to=[data['email']],
    )

    try:
        sent_count = message.send(fail_silently=False)
    except (SMTPException, OSError) as error:
        raise EmailDeliveryError(
            f'Gmail SMTP delivery failed ({type(error).__name__}).'
        ) from error

    if sent_count != 1:
        raise EmailDeliveryError('Gmail SMTP did not accept the message.')
