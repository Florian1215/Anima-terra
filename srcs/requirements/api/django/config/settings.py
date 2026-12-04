"""
Django settings, configured from the environment (see srcs/.env).
https://docs.djangoproject.com/en/stable/ref/settings/
"""
from datetime import timedelta
from os import environ
from pathlib import Path
from urllib.parse import urlsplit

BASE_DIR = Path(__file__).resolve().parent.parent


def env_list(name, default=''):
    return [value.strip() for value in environ.get(name, default).split(',') if value.strip()]


SECRET_KEY = environ['SECRET_KEY']
DEBUG = environ.get('DEBUG', 'False').lower() == 'true'

# SERVER_NAME: comma separated URLs the site is served from: the public site first,
# then the private app of the guide (https://anima-terra.fr,https://app.anima-terra.fr)
SERVER_URLS = [urlsplit(value if '://' in value else f'//{value}') for value in env_list('SERVER_NAME')]
# "api": the frontend container calls the API directly when rendering on the server
ALLOWED_HOSTS = ['localhost', '127.0.0.1', 'api', *(url.hostname for url in SERVER_URLS if url.hostname)]
CSRF_TRUSTED_ORIGINS = [f'{url.scheme}://{url.netloc}' for url in SERVER_URLS if url.scheme]
SECURE_PROXY_SSL_HEADER = ('HTTP_X_FORWARDED_PROTO', 'https')
CORS_ALLOWED_ORIGINS = env_list('CORS_ALLOWED_ORIGINS')

# Public site, used in the links sent to the clients (participants form, photos of a sortie)
SITE_URL = CSRF_TRUSTED_ORIGINS[0] if CSRF_TRUSTED_ORIGINS else 'http://localhost:8080'

# Application definition

INSTALLED_APPS = [
    'django.contrib.admin',
    'django.contrib.auth',
    'django.contrib.contenttypes',
    'django.contrib.sessions',
    'django.contrib.messages',
    'django.contrib.staticfiles',
    'rest_framework',
    'corsheaders',
    'django_ckeditor_5',
    'partenaires',
    'questions',
    'photos',
    'forms',
    'presentation',
    'sorties',
    'articles',
    'reservations',
]

MIDDLEWARE = [
    'corsheaders.middleware.CorsMiddleware',
    'django.middleware.security.SecurityMiddleware',
    'django.contrib.sessions.middleware.SessionMiddleware',
    'django.middleware.common.CommonMiddleware',
    'django.middleware.csrf.CsrfViewMiddleware',
    'django.contrib.auth.middleware.AuthenticationMiddleware',
    'django.contrib.messages.middleware.MessageMiddleware',
    'django.middleware.clickjacking.XFrameOptionsMiddleware',
]

ROOT_URLCONF = 'config.urls'

TEMPLATES = [
    {
        'BACKEND': 'django.template.backends.django.DjangoTemplates',
        'DIRS': [],
        'APP_DIRS': True,
        'OPTIONS': {
            'context_processors': [
                'django.template.context_processors.request',
                'django.contrib.auth.context_processors.auth',
                'django.contrib.messages.context_processors.messages',
            ],
        },
    },
]

WSGI_APPLICATION = 'config.wsgi.application'


# Database: POSTGRES_HOST is "db" inside Docker, "localhost" from the venv
# https://docs.djangoproject.com/en/6.1/ref/settings/#databases

DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.postgresql',
        'NAME': environ['POSTGRES_DB'],
        'USER': environ['POSTGRES_USER'],
        'PASSWORD': environ['POSTGRES_PASSWORD'],
        'HOST': environ.get('POSTGRES_HOST', 'localhost'),
        'PORT': environ.get('POSTGRES_PORT', '5432'),
    }
}


# Password validation
# https://docs.djangoproject.com/en/6.1/ref/settings/#auth-password-validators

AUTH_PASSWORD_VALIDATORS = [
    {
        'NAME': 'django.contrib.auth.password_validation.UserAttributeSimilarityValidator',
    },
    {
        'NAME': 'django.contrib.auth.password_validation.MinimumLengthValidator',
    },
    {
        'NAME': 'django.contrib.auth.password_validation.CommonPasswordValidator',
    },
    {
        'NAME': 'django.contrib.auth.password_validation.NumericPasswordValidator',
    },
]


# Internationalization
# https://docs.djangoproject.com/en/6.1/topics/i18n/

LANGUAGE_CODE = 'fr-fr'

TIME_ZONE = environ.get('TZ', 'Europe/Paris')

USE_I18N = True

USE_TZ = True


# Static files (CSS, JavaScript, Images): served by nginx from STATIC_ROOT in production
# https://docs.djangoproject.com/en/6.1/howto/static-files/

STATIC_URL = 'static/'
STATIC_ROOT = environ.get('STATIC_ROOT', BASE_DIR / 'staticfiles')


# Media files (user uploads: images for sorties, partenaires, articles...)
MEDIA_URL = '/medias/'
MEDIA_ROOT = BASE_DIR / 'medias'


# CKEditor 5 (rich text editor used in the admin for articles/pages content)
# https://django-ckeditor-5.readthedocs.io/
CKEDITOR_5_FILE_STORAGE = 'articles.storage.ArticleUploadStorage'
# Images with this class are rendered as a clickable text opening the image (see articles.content)
IMAGE_AS_TEXT_CLASS = 'image-as-text'
CKEDITOR_5_CONFIGS = {
    'default': {
        'toolbar': {
            'items': [
                'heading', '|',
                'bold', 'italic', '|',
                'alignment', '|',
                'bulletedList', 'numberedList', '|',
                'link', 'blockQuote', 'insertImage', '|',
                'undo', 'redo',
            ],
        },
        'heading': {
            'options': [
                {'model': 'paragraph', 'title': 'Paragraphe', 'class': 'ck-heading_paragraph'},
                {'model': 'heading1', 'view': 'h1', 'title': 'Titre 1', 'class': 'ck-heading_heading1'},
                {'model': 'heading2', 'view': 'h2', 'title': 'Titre 2', 'class': 'ck-heading_heading2'},
                {'model': 'heading3', 'view': 'h3', 'title': 'Titre 3', 'class': 'ck-heading_heading3'},
            ],
        },
        'alignment': {
            'options': ['left', 'center', 'right', 'justify'],
        },
        'link': {
            'decorators': {
                'openInNewTab': {
                    'mode': 'manual',
                    'label': 'Ouvrir dans un nouvel onglet',
                    'attributes': {
                        'target': '_blank',
                        'rel': 'noopener noreferrer',
                    },
                },
            },
        },
        'image': {
            'toolbar': [
                'imageTextAlternative', 'toggleImageCaption', '|',
                'imageStyle:alignLeft', 'imageStyle:alignCenter', 'imageStyle:alignRight', '|',
                'imageStyle:asText',
            ],
            'styles': {
                # Declaring custom styles replaces the defaults, so the built-in ones used above are listed again
                'options': [
                    'inline', 'block', 'alignLeft', 'alignCenter', 'alignRight',
                    {
                        'name': 'asText',
                        'title': "Afficher en texte (l'image s'ouvre au clic)",
                        'icon': '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M3 5h14v1.5H3zm0 4h14v1.5H3zm0 4h8v1.5H3z"/></svg>',
                        'className': IMAGE_AS_TEXT_CLASS,
                        'modelElements': ['imageBlock', 'imageInline'],
                    },
                ],
            },
        },
    },
}
CKEDITOR_5_CUSTOM_CSS = 'articles/ckeditor.css'


# Django REST framework / JWT authentication of the private app (backoffice)
# https://django-rest-framework-simplejwt.readthedocs.io/
SIMPLE_JWT = {
    'ACCESS_TOKEN_LIFETIME': timedelta(minutes=30),
    'REFRESH_TOKEN_LIFETIME': timedelta(days=30),
    'ROTATE_REFRESH_TOKENS': True,
}


# Invoices: name of the accounting software provider (see reservations.invoicing)
INVOICE_PROVIDER = environ.get('INVOICE_PROVIDER', 'test')


# Log to the console in production too, otherwise 500 tracebacks are lost
LOGGING = {
    'version': 1,
    'disable_existing_loggers': False,
    'handlers': {'console': {'class': 'logging.StreamHandler'}},
    'root': {'handlers': ['console'], 'level': 'INFO'},
}


# Email
# https://docs.djangoproject.com/en/6.1/topics/email/#topic-email-configuration

MAILERS = {
    'default': {
        'BACKEND': 'django.core.mail.backends.console.EmailBackend',
    },
}
