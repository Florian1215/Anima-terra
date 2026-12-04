from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.http import JsonResponse
from django.urls import include, path

from articles.views import ArticleDetailView, ArticlesView, PageDetailView
from forms.views import ContactView
from partenaires.views import PartenairesView
from photos.views import PhotoView
from presentation.views import PresentationView
from questions.views import QuestionsView
from reservations.urls import backoffice_urlpatterns, public_urlpatterns
from sorties.views import SortiesView


def health(request):
    return JsonResponse({'status': 'ok'})


admin.site.site_header = 'Anima Terra'
admin.site.site_title = 'Anima Terra'
admin.site.index_title = 'Administration'

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/health/', health, name='health'),
    path('ckeditor5/', include('django_ckeditor_5.urls')),
    path('api/sorties/', SortiesView.as_view(), name='sorties'),
    path('api/questions/', QuestionsView.as_view(), name='questions'),
    path('api/partenaires/', PartenairesView.as_view(), name='partenaires'),
    path('api/photos/', PhotoView.as_view(), name='photos'),
    path('api/contact/', ContactView.as_view(), name='contact'),
    path('api/articles/', ArticlesView.as_view(), name='articles'),
    path('api/presentation/', PresentationView.as_view(), name='presentation'),
    path('api/articles/<slug:slug>/', ArticleDetailView.as_view(), name='article-detail'),
    path('api/pages/<slug:slug>/', PageDetailView.as_view(), name='page-detail'),
    path('api/', include(public_urlpatterns)),
    # Private app (app.<domain>)
    path('api/backoffice/', include(backoffice_urlpatterns)),
]

# Uploads are served by nginx in production; static() is a no-op when DEBUG is off
urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
