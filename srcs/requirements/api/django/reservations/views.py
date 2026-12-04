from django.conf import settings
from django.db import IntegrityError
from django.db.models import ProtectedError
from django.shortcuts import get_object_or_404
from django.utils import timezone
from django.utils.dateparse import parse_date
from rest_framework import generics, status
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.permissions import IsAdminUser
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.authentication import JWTAuthentication

from reservations.invoicing import InvoiceError, create_facture
from reservations.models import Creneau, CreneauPhoto, Facture, Reservation
from reservations.serializers import (
    BackofficeSortieSerializer, CreneauDetailSerializer, CreneauListSerializer, CreneauPhotoSerializer,
    FactureSerializer, ParticipantsListSerializer, PublicCreneauPhotosSerializer, PublicReservationSerializer,
    ReservationCreateSerializer, ReservationSerializer, ReservationWithCreneauSerializer,
)
from sorties.models import Sortie

RESERVATIONS_PREFETCH = ('reservations__participants', 'reservations__facture')


class BackofficeMixin:
    """Endpoints of the private app: only staff users with a JWT."""
    authentication_classes = [JWTAuthentication]
    permission_classes = [IsAdminUser]


# ---------------------------------------------------------------- Backoffice

class MeView(BackofficeMixin, APIView):
    @staticmethod
    def get(request):
        return Response({
            'username': request.user.get_username(),
            'first_name': request.user.first_name,
            'invoice_provider': settings.INVOICE_PROVIDER,
        })


class BackofficeSortiesView(BackofficeMixin, generics.ListAPIView):
    queryset = Sortie.objects.select_related('categorie', 'duration').order_by('categorie__created_at', 'title')
    serializer_class = BackofficeSortieSerializer
    pagination_class = None


class CreneauxView(BackofficeMixin, generics.ListAPIView):
    """Creneaux between ?start= and ?end= (inclusive, YYYY-MM-DD)."""
    serializer_class = CreneauListSerializer
    pagination_class = None

    def get_queryset(self):
        queryset = Creneau.objects.select_related('sortie__categorie', 'sortie__duration').prefetch_related(*RESERVATIONS_PREFETCH)
        start = parse_date(self.request.query_params.get('start', '') or '')
        end = parse_date(self.request.query_params.get('end', '') or '')
        if start:
            queryset = queryset.filter(date__gte=start)
        if end:
            queryset = queryset.filter(date__lte=end)
        return queryset


class CreneauDetailView(BackofficeMixin, generics.RetrieveUpdateDestroyAPIView):
    queryset = Creneau.objects.select_related('sortie__categorie', 'sortie__duration').prefetch_related(*RESERVATIONS_PREFETCH, 'photos')
    serializer_class = CreneauDetailSerializer
    http_method_names = ['get', 'patch', 'delete']

    def destroy(self, request, *args, **kwargs):
        try:
            return super().destroy(request, *args, **kwargs)
        except ProtectedError:
            return Response({'detail': 'Impossible de supprimer un créneau dont une réservation a été facturée.'}, status=status.HTTP_400_BAD_REQUEST)


class CreneauPhotosView(BackofficeMixin, APIView):
    parser_classes = [MultiPartParser, FormParser]

    @staticmethod
    def post(request, pk):
        creneau = get_object_or_404(Creneau, pk=pk)
        files = request.FILES.getlist('images')
        if not files:
            return Response({'images': ['Aucune photo envoyée.']}, status=status.HTTP_400_BAD_REQUEST)
        serializers = [CreneauPhotoSerializer(data={'image': f}) for f in files]
        errors = [s.errors for s in serializers if not s.is_valid()]
        if errors:
            return Response({'images': ['Un des fichiers n\'est pas une image valide.']}, status=status.HTTP_400_BAD_REQUEST)
        photos = [s.save(creneau=creneau) for s in serializers]
        return Response(CreneauPhotoSerializer(photos, many=True, context={'request': request}).data, status=status.HTTP_201_CREATED)


class CreneauPhotoDetailView(BackofficeMixin, generics.DestroyAPIView):
    queryset = CreneauPhoto.objects.all()

    def perform_destroy(self, instance):
        instance.image.delete(save=False)
        instance.delete()


class ReservationsView(BackofficeMixin, generics.CreateAPIView):
    serializer_class = ReservationCreateSerializer


class ReservationDetailView(BackofficeMixin, generics.RetrieveUpdateDestroyAPIView):
    queryset = Reservation.objects.select_related('creneau__sortie', 'facture').prefetch_related('participants')
    serializer_class = ReservationSerializer
    http_method_names = ['get', 'patch', 'delete']

    def destroy(self, request, *args, **kwargs):
        reservation = self.get_object()
        if hasattr(reservation, 'facture'):
            return Response({'detail': 'Impossible de supprimer une réservation déjà facturée.'}, status=status.HTTP_400_BAD_REQUEST)
        creneau = reservation.creneau
        reservation.delete()
        # A creneau with nobody left and no photos has no reason to stay in the calendar
        if not creneau.reservations.exists() and not creneau.photos.exists():
            creneau.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class ReservationParticipantsView(BackofficeMixin, APIView):
    @staticmethod
    def put(request, pk):
        reservation = get_object_or_404(Reservation, pk=pk)
        serializer = ParticipantsListSerializer(data=request.data, context={'reservation': reservation})
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(ReservationSerializer(reservation).data)


class ReservationFactureView(BackofficeMixin, APIView):
    @staticmethod
    def post(request, pk):
        reservation = get_object_or_404(Reservation.objects.select_related('creneau__sortie'), pk=pk)
        try:
            facture = create_facture(reservation)
        except (InvoiceError, IntegrityError) as e:
            message = str(e) if isinstance(e, InvoiceError) else 'La facture n\'a pas pu être créée, veuillez réessayer.'
            return Response({'detail': message}, status=status.HTTP_400_BAD_REQUEST)
        return Response(FactureSerializer(facture).data, status=status.HTTP_201_CREATED)


class ReservationsAFacturerView(BackofficeMixin, generics.ListAPIView):
    """Reservations of creneaux that already took place and are not invoiced yet."""
    serializer_class = ReservationWithCreneauSerializer
    pagination_class = None

    def get_queryset(self):
        return (Reservation.objects
                .filter(creneau__date__lte=timezone.localdate(), facture__isnull=True)
                .select_related('creneau__sortie')
                .prefetch_related('participants')
                .order_by('-creneau__date', '-creneau__start_time'))


class FacturesView(BackofficeMixin, generics.ListAPIView):
    serializer_class = FactureSerializer
    pagination_class = None

    def get_queryset(self):
        return Facture.objects.select_related('reservation__creneau__sortie')

    def list(self, request, *args, **kwargs):
        data = [
            {
                **FactureSerializer(facture).data,
                'reservation': ReservationWithCreneauSerializer(facture.reservation).data,
            }
            for facture in self.get_queryset()
        ]
        return Response(data)


# ---------------------------------------------------------------- Public pages, reachable only with the secret link

class PublicReservationView(APIView):
    authentication_classes = []
    permission_classes = []

    @staticmethod
    def _get(token):
        return get_object_or_404(Reservation.objects.select_related('creneau__sortie').prefetch_related('participants'), token=token)

    def get(self, request, token):
        return Response(PublicReservationSerializer(self._get(token)).data)

    def put(self, request, token):
        reservation = self._get(token)
        if reservation.creneau.date < timezone.localdate():
            return Response({'detail': 'Cette sortie est passée, les informations ne peuvent plus être modifiées.'}, status=status.HTTP_400_BAD_REQUEST)
        serializer = ParticipantsListSerializer(data=request.data, context={'reservation': reservation})
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(PublicReservationSerializer(self._get(token)).data)


class PublicCreneauPhotosView(generics.RetrieveAPIView):
    authentication_classes = []
    permission_classes = []
    queryset = Creneau.objects.select_related('sortie__categorie').prefetch_related('photos')
    serializer_class = PublicCreneauPhotosSerializer
    lookup_field = 'photos_token'
    lookup_url_kwarg = 'token'
