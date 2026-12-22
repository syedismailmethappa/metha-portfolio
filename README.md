# Full Stack Developer Portfolio

A React, Vite, Tailwind CSS, and Three.js portfolio backed by a Django REST API. Personal content and project links are centralized in `frontend/src/data/site.js`. Education, work, internships, and certifications are intentionally empty until you add your own details.

## Requirements

- Node.js 20 or newer and npm
- Python 3.10 or newer
- Git (optional for local setup)
- PostgreSQL for production; SQLite is used locally

## Run locally on Windows

Open two PowerShell windows from the `portfolio` folder.

### 1. Start the Django API

```powershell
cd backend
py -3 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
Copy-Item .env.example .env
```

For local development, the example environment uses SQLite and enables Django debug mode. Change `DJANGO_SECRET_KEY` in `backend\.env` to a private random value before using the admin account or sharing the server. You can generate one with:

```powershell
python -c "from django.core.management.utils import get_random_secret_key; print(get_random_secret_key())"
```

Configure contact email with the official **Gmail API (OAuth2 over HTTPS)** instead of SMTP. In Google Cloud Console, enable the Gmail API, create an OAuth 2.0 Client ID (Web application), and generate a refresh token with scope `https://www.googleapis.com/auth/gmail.send`. Set `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REFRESH_TOKEN`, `GOOGLE_SENDER_EMAIL`, and `CONTACT_RECEIVER_EMAIL` in the ignored `backend\.env` file locally and in the backend host's secret environment variables in production; never put them in the frontend.

Apply migrations, optionally create an admin user, and start Django:

```powershell
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver
```

The API health check is at <http://127.0.0.1:8000/api/health/> and the admin is at <http://127.0.0.1:8000/admin/>.

### 2. Start the frontend

In the second PowerShell window:

```powershell
cd frontend
npm ci
npm run dev
```

Open <http://127.0.0.1:5173/>. Vite proxies `/api` requests to Django at `127.0.0.1:8000`, so the contact form works without a frontend environment file. If the API uses another origin, copy `.env.example` to `.env` and set `VITE_API_URL` to that public API origin (without a trailing slash).

### 3. Test contact email

Run the API tests; they use an in-memory email backend and do not send real email:

```powershell
python manage.py test apps.contact
```

For a real delivery check, configure the Gmail address and App Password, start both servers, and submit the portfolio contact form. A successful response means Gmail accepted the email; check the configured inbox and spam folder. Valid submissions are also stored in the database and appear in Django admin under **Contact messages**. The API validates all fields, sets the visitor's email as Reply-To, checks a honeypot field, and rate-limits submissions. SMTP configuration or delivery failures return a safe `503` message and are logged by Django.

## Customize your portfolio

Edit `frontend/src/data/site.js` to update your name, role, location, email, social links, introduction, skills, projects, and timeline entries. Add only accurate education, experience, internship, and certification details. Project repository/demo links and image paths are optional; leave links empty until you have real URLs. Replace `frontend/public/cv.pdf` with your own CV and optionally add a portrait under `frontend/public` and set `portrait` in the same configuration file.

The theme switch, responsive navigation, reduced-motion behavior, and WebGL fallback are built in. To build the static frontend locally:

```powershell
cd frontend
npm ci
npm run build
```

The deployable site is written to `frontend/dist`.

## Production deployment

Deploy the frontend and API separately, or configure your hosting platform to serve both origins. Never put Django secrets or database credentials in frontend environment variables.

### Django API

1. Create a Render Web Service with `backend` as its root directory. Provision PostgreSQL and install the dependencies from `requirements.txt`.
2. Set the following environment variables in the backend host's secret/configuration settings:
   - `DJANGO_SECRET_KEY`: a long, unique secret
   - `DJANGO_DEBUG=False`
   - `DJANGO_ALLOWED_HOSTS`: comma-separated API hostnames, without schemes
   - `DB_ENGINE=postgres`
   - `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_HOST`, and `POSTGRES_PORT`
   - `CORS_ALLOWED_ORIGINS`: comma-separated frontend origins, including `https://`
   - `CSRF_TRUSTED_ORIGINS`: comma-separated HTTPS origins used to access Django admin
   - `GOOGLE_CLIENT_ID`: Google Cloud OAuth 2.0 Client ID
   - `GOOGLE_CLIENT_SECRET`: Google Cloud OAuth 2.0 Client Secret
   - `GOOGLE_REFRESH_TOKEN`: OAuth 2.0 refresh token authorized with `https://www.googleapis.com/auth/gmail.send`
   - `GOOGLE_SENDER_EMAIL`: the authorized Gmail account used to send contact messages
   - `EMAIL_TIMEOUT=15`
   - `CONTACT_RECEIVER_EMAIL`: the inbox that should receive contact messages
3. Use `python manage.py migrate` as the Render pre-deploy command, and use `pip install -r requirements.txt && python manage.py collectstatic --noinput` as the build command.
4. Start the service with `gunicorn config.wsgi:application --bind 0.0.0.0:$PORT` (or use the included `Procfile`). Create the Django admin user through a one-off console/management command.
5. Use HTTPS and a trusted proxy configuration. Set `DJANGO_BEHIND_PROXY=True` only when the hosting proxy correctly sets `X-Forwarded-Proto`.

`backend/Procfile` is provided for hosts that use Procfiles. Django admin static assets are served with WhiteNoise in production.

### Frontend

Set `VITE_API_URL` to the deployed Django API origin (for example `https://your-api.onrender.com`, without a trailing slash) in the frontend host's build environment, then run `npm ci` and `npm run build` in `frontend/`. Publish `frontend/dist` using a static host. Add the exact deployed frontend origin (scheme and hostname, no path) to the backend's `CORS_ALLOWED_ORIGINS`, for example `https://your-portfolio.onrender.com`. Restart/redeploy the backend after changing CORS settings.

## API

- `GET /api/health/` — API health status.
- `POST /api/contact/` — JSON fields: `name`, `email`, `subject`, `message`; optional honeypot field: `hp_field`.

The contact endpoint returns `201` after email delivery and database storage, `400` for invalid input, `429` when the configured anonymous rate limit is exceeded, and `503` if Gmail SMTP is not configured or cannot deliver the message.
