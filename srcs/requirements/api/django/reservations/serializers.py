import phonenumbers
from django.db import transaction
from rest_framework import serializers

from reservations.models import Creneau, CreneauPhoto, Facture, Participant, Reservation
from sorties.models import Sortie


def normalize_phone(value):
    """Validates the number and formats it as `06 12 34 56 78` (or `+32 ...` for a foreign number)."""
    try:
        phone = phonenumbers.parse(value, 'FR')
    except phonenumbers.NumberParseException:
        raise serializers.ValidationError('Veuillez renseigner un numéro de téléphone valide.')
    if not phonenumbers.is_valid_number(phone):
        raise serializers.ValidationError('Veuillez renseigner un numéro de téléphone valide.')
    is_french = phonenumbers.region_code_for_number(phone) == 'FR'
    return phonenumbers.format_number(phone, phonenumbers.PhoneNumberFormat.NATIONAL if is_french else phonenumbers.PhoneNumberFormat.INTERNATIONAL)


def check_capacity(creneau: Creneau, nb_personnes: int, exclude: Reservation | None = None):
    reservations = creneau.reservations.all()
    if exclude:
        reservations = reservations.exclude(pk=exclude.pk)
    taken = sum(r.nb_personnes for r in reservations)
    remaining = creneau.sortie.max_participants - taken
    if nb_personnes > remaining:
        # A list, because this error can be raised from create() where DRF does not normalize it
        raise serializers.ValidationError({'nb_personnes': [
            f'Plus que {remaining} place{"s" if remaining > 1 else ""} disponible{"s" if remaining > 1 else ""} sur ce créneau '
            f'(maximum {creneau.sortie.max_participants} personnes).' if remaining > 0 else 'Ce créneau est complet.'
        ]})


class BackofficeSortieSerializer(serializers.ModelSerializer):
    categorie = serializers.CharField(source='categorie.name')
    duration = serializers.CharField(source='duration.name')

    class Meta:
        model = Sortie
        fields = ['id', 'title', 'categorie', 'price', 'max_participants', 'duration', 'status']


class ParticipantSerializer(serializers.ModelSerializer):
    height_cm = serializers.IntegerField(min_value=50, max_value=250)
    weight_kg = serializers.IntegerField(min_value=10, max_value=250)
    age = serializers.IntegerField(min_value=1, max_value=120, required=False, allow_null=True)
    shoe_size = serializers.IntegerField(min_value=15, max_value=55, required=False, allow_null=True)

    class Meta:
        model = Participant
        fields = ['id', 'first_name', 'age', 'height_cm', 'weight_kg', 'shoe_size']


class ParticipantsListSerializer(serializers.Serializer):
    """Replaces the whole participants list of a reservation."""
    participants = ParticipantSerializer(many=True)

    def validate_participants(self, value):
        reservation = self.context['reservation']
        if len(value) > reservation.nb_personnes:
            raise serializers.ValidationError(f'La réservation est prévue pour {reservation.nb_personnes} personne(s).')
        return value

    def save(self, **kwargs):
        reservation = self.context['reservation']
        with transaction.atomic():
            reservation.participants.all().delete()
            Participant.objects.bulk_create(
                Participant(reservation=reservation, **data) for data in self.validated_data['participants']
            )
        return reservation


class FactureSerializer(serializers.ModelSerializer):
    class Meta:
        model = Facture
        fields = ['id', 'number', 'amount', 'provider', 'external_id', 'created_at']


class ReservationSerializer(serializers.ModelSerializer):
    participants = ParticipantSerializer(many=True, read_only=True)
    facture = FactureSerializer(read_only=True)
    nb_personnes = serializers.IntegerField(min_value=1)

    class Meta:
        model = Reservation
        fields = ['id', 'creneau', 'contact_name', 'phone', 'nb_personnes', 'notes', 'participants_url', 'montant',
                  'participants', 'facture', 'created_at']
        read_only_fields = ['creneau']

    @staticmethod
    def validate_phone(value):
        return normalize_phone(value)

    def validate(self, attrs):
        if self.instance and 'nb_personnes' in attrs:
            check_capacity(self.instance.creneau, attrs['nb_personnes'], exclude=self.instance)
        return attrs


class ReservationCreateSerializer(ReservationSerializer):
    """Creates a reservation and, if it does not exist yet, the creneau (sortie + date + time) it belongs to."""
    sortie = serializers.PrimaryKeyRelatedField(queryset=Sortie.objects.all(), write_only=True)
    date = serializers.DateField(write_only=True)
    start_time = serializers.TimeField(write_only=True)

    class Meta(ReservationSerializer.Meta):
        fields = ReservationSerializer.Meta.fields + ['sortie', 'date', 'start_time']

    def create(self, validated_data):
        sortie = validated_data.pop('sortie')
        date = validated_data.pop('date')
        start_time = validated_data.pop('start_time')
        with transaction.atomic():
            creneau, _ = Creneau.objects.get_or_create(sortie=sortie, date=date, start_time=start_time)
            # Lock the creneau so two simultaneous reservations cannot both take the last places
            creneau = Creneau.objects.select_for_update().get(pk=creneau.pk)
            check_capacity(creneau, validated_data['nb_personnes'])
            return Reservation.objects.create(creneau=creneau, **validated_data)


class CreneauPhotoSerializer(serializers.ModelSerializer):
    class Meta:
        model = CreneauPhoto
        fields = ['id', 'image']


class CreneauListSerializer(serializers.ModelSerializer):
    sortie = BackofficeSortieSerializer(read_only=True)
    places_reservees = serializers.IntegerField(read_only=True)
    reservations = ReservationSerializer(many=True, read_only=True)

    class Meta:
        model = Creneau
        fields = ['id', 'sortie', 'date', 'start_time', 'notes', 'places_reservees', 'reservations']


class CreneauDetailSerializer(CreneauListSerializer):
    photos = CreneauPhotoSerializer(many=True, read_only=True)

    class Meta(CreneauListSerializer.Meta):
        fields = CreneauListSerializer.Meta.fields + ['photos', 'photos_url']
        read_only_fields = ['date', 'start_time']


class ReservationWithCreneauSerializer(ReservationSerializer):
    sortie = serializers.CharField(source='creneau.sortie.title', read_only=True)
    date = serializers.DateField(source='creneau.date', read_only=True)
    start_time = serializers.TimeField(source='creneau.start_time', read_only=True)

    class Meta(ReservationSerializer.Meta):
        fields = ReservationSerializer.Meta.fields + ['sortie', 'date', 'start_time']


# ---------------------------------------------------------------- Public (link-only) pages

class PublicReservationSerializer(serializers.ModelSerializer):
    sortie = serializers.CharField(source='creneau.sortie.title')
    date = serializers.DateField(source='creneau.date')
    start_time = serializers.TimeField(source='creneau.start_time')
    participants = ParticipantSerializer(many=True)

    class Meta:
        model = Reservation
        fields = ['sortie', 'date', 'start_time', 'nb_personnes', 'participants']


class PublicCreneauPhotosSerializer(serializers.ModelSerializer):
    sortie = serializers.CharField(source='sortie.title')
    categorie = serializers.CharField(source='sortie.categorie.name')
    place = serializers.CharField(source='sortie.place')
    photos = CreneauPhotoSerializer(many=True)

    class Meta:
        model = Creneau
        fields = ['sortie', 'categorie', 'place', 'date', 'photos']
