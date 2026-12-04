from django.urls import path
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from reservations import views

backoffice_urlpatterns = [
    path('auth/token/', TokenObtainPairView.as_view(), name='token-obtain'),
    path('auth/refresh/', TokenRefreshView.as_view(), name='token-refresh'),
    path('me/', views.MeView.as_view(), name='me'),
    path('sorties/', views.BackofficeSortiesView.as_view(), name='backoffice-sorties'),
    path('creneaux/', views.CreneauxView.as_view(), name='creneaux'),
    path('creneaux/<int:pk>/', views.CreneauDetailView.as_view(), name='creneau-detail'),
    path('creneaux/<int:pk>/photos/', views.CreneauPhotosView.as_view(), name='creneau-photos'),
    path('photos/<int:pk>/', views.CreneauPhotoDetailView.as_view(), name='creneau-photo-detail'),
    path('reservations/', views.ReservationsView.as_view(), name='reservations'),
    path('reservations/a-facturer/', views.ReservationsAFacturerView.as_view(), name='reservations-a-facturer'),
    path('reservations/<int:pk>/', views.ReservationDetailView.as_view(), name='reservation-detail'),
    path('reservations/<int:pk>/participants/', views.ReservationParticipantsView.as_view(), name='reservation-participants'),
    path('reservations/<int:pk>/facture/', views.ReservationFactureView.as_view(), name='reservation-facture'),
    path('factures/', views.FacturesView.as_view(), name='factures'),
]

public_urlpatterns = [
    path('reservation/<uuid:token>/', views.PublicReservationView.as_view(), name='public-reservation'),
    path('souvenirs/<uuid:token>/', views.PublicCreneauPhotosView.as_view(), name='public-souvenirs'),
]
