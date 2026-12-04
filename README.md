# Anima Terra

Website of Anima Terra (caving in the Hautes-Alpes) and the private app of the guide.

| Service      | Role                                                                          | Folder                         |
|--------------|-------------------------------------------------------------------------------|--------------------------------|
| `nginx`      | Entry point (`:8080`): routes the site domain and `app.<domain>`              | `srcs/requirements/nginx`      |
| `api`        | Django + Django REST Framework (runserver in dev, gunicorn in prod)           | `srcs/requirements/api`        |
| `frontend`   | Public site, Next.js (React, TypeScript, Tailwind)                            | `srcs/requirements/frontend`   |
| `backoffice` | Private app of the guide (reservations, invoices, photos), Next.js            | `srcs/requirements/backoffice` |
| `db`         | PostgreSQL 16                                                                 | Docker volume                  |

Routing (`srcs/requirements/nginx/{dev,prod}/default.conf`):

- site domain: `/api` `/admin` `/ckeditor5` → Django, `/static` `/medias` → files, everything else → `frontend`;
- `app.<domain>`: `/api` → Django, `/medias` → files, everything else → `backoffice`.

## Setup

```sh
cp srcs/.env.example srcs/.env   # then fill it in
make dev                         # site: http://localhost:8080, app: http://app.localhost:8080
```

`SERVER_NAME` lists the URLs the project is served from, **the public site first** (it is used in the links sent
to the clients), then the private app: `https://anima-terra.fr,https://app.anima-terra.fr` in production.

The admin account `DJANGO_SUPERUSER_*` is created on the first start of the `api` container (no-op if it already exists).
It is also the account of the guide in the private app (any `is_staff` account can log in).

## Commands

```sh
make dev | make prod       # build + up (MODE=dev by default)
make detach                # in the background (MODE=prod for the server)
make logs SERVICE=api
make exec SERVICE=api      # shell in the container
make manage CMD="test"     # any manage.py command
make down | clean | fclean # fclean also removes the volumes (DB included)
```

## Working outside Docker with the venv

The DB is published on `127.0.0.1:5432` in dev:

```sh
python3 -m venv srcs/requirements/api/.venv
srcs/requirements/api/.venv/bin/pip install -r srcs/requirements/api/init.d/requirements.txt
source srcs/requirements/api/.venv/bin/activate
set -a; source srcs/.env; set +a
export POSTGRES_HOST=localhost SECRET_KEY=$DJANGO_SECRET_KEY DEBUG=true
cd srcs/requirements/api/django && python manage.py runserver
```

## Notes

- The uploads (`srcs/requirements/api/django/medias`) are versioned: they hold the content of the site. In production
  the folder is bind-mounted in the `api` (uploads) and `nginx` (serving) containers.
- The database volume keeps its name `api-anima-terra-db-volume` and PostgreSQL stays on 16, so the existing data is kept.
- Python dependencies are in `srcs/requirements/api/init.d/requirements.txt` (used by both the venv and the image).
- In dev, `makemigrations` runs on startup: commit the generated migrations. In prod, the API refuses to start if any are missing.
- Invoices: `INVOICE_PROVIDER=test` until the accounting software is plugged in (`reservations/invoicing.py`).
