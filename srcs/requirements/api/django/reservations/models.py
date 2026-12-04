import uuid

from django.conf import settings
from django.db import models

from sorties.models import Sortie


class Creneau(models.Model):
    """One departure of a sortie at a given date and time, shared by several reservations (groups)."""
    sortie = models.ForeignKey(Sortie, on_delete=models.PROTECT, related_name='creneaux', verbose_name='Sortie')
    date = models.DateField()
    start_time = models.TimeField(verbose_name='Heure de départ')
    notes = models.TextField(blank=True, verbose_name='Notes')
    # Secret part of the photos page url: the page is only reachable with the link
    photos_token = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    created_at = models.DateTimeField(auto_now_add=True, verbose_name='Date de création')

    class Meta:
        ordering = ['date', 'start_time']
        verbose_name = 'Créneau'
        constraints = [
            models.UniqueConstraint(fields=['sortie', 'date', 'start_time'], name='unique_creneau'),
        ]

    @property
    def places_reservees(self):
        # Iterates instead of aggregating so a prefetch_related('reservations') avoids one query per creneau
        return sum(reservation.nb_personnes for reservation in self.reservations.all())

    @property
    def photos_url(self):
        return f'{settings.SITE_URL or "http://localhost:3000"}/souvenirs/{self.photos_token}'

    def __str__(self):
        return f'{self.sortie.title} - {self.date:%d/%m/%Y} {self.start_time:%H:%M}'


class Reservation(models.Model):
    """A group of people who booked together (one phone call)."""
    creneau = models.ForeignKey(Creneau, on_delete=models.CASCADE, related_name='reservations', verbose_name='Créneau')
    contact_name = models.CharField(max_length=120, blank=True, verbose_name='Nom du contact')
    phone = models.CharField(max_length=30, verbose_name='Téléphone')
    nb_personnes = models.PositiveSmallIntegerField(verbose_name='Nombre de personnes')
    notes = models.TextField(blank=True, verbose_name='Notes')
    # Secret part of the url sent to the client to fill in the participants' sizes
    token = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    created_at = models.DateTimeField(auto_now_add=True, verbose_name='Date de création')

    class Meta:
        ordering = ['created_at']
        verbose_name = 'Réservation'

    @property
    def participants_url(self):
        return f'{settings.SITE_URL or "http://localhost:3000"}/reservation/{self.token}'

    @property
    def montant(self):
        return self.creneau.sortie.price * self.nb_personnes

    def __str__(self):
        return f'{self.contact_name or self.phone} ({self.nb_personnes} pers.) - {self.creneau}'


class Participant(models.Model):
    reservation = models.ForeignKey(Reservation, on_delete=models.CASCADE, related_name='participants', verbose_name='Réservation')
    first_name = models.CharField(max_length=80, verbose_name='Prénom')
    age = models.PositiveSmallIntegerField(null=True, blank=True, verbose_name='Âge')
    height_cm = models.PositiveSmallIntegerField(verbose_name='Taille (cm)')
    weight_kg = models.PositiveSmallIntegerField(verbose_name='Poids (kg)')
    shoe_size = models.PositiveSmallIntegerField(null=True, blank=True, verbose_name='Pointure')

    class Meta:
        ordering = ['id']

    def __str__(self):
        return self.first_name


class CreneauPhoto(models.Model):
    creneau = models.ForeignKey(Creneau, on_delete=models.CASCADE, related_name='photos', verbose_name='Créneau')
    image = models.ImageField(upload_to='creneaux', verbose_name='Photo')
    created_at = models.DateTimeField(auto_now_add=True, verbose_name='Date de création')

    class Meta:
        ordering = ['created_at']
        verbose_name = 'Photo de sortie'

    def __str__(self):
        return self.image.name


class Facture(models.Model):
    reservation = models.OneToOneField(Reservation, on_delete=models.PROTECT, related_name='facture', verbose_name='Réservation')
    number = models.CharField(max_length=30, unique=True, verbose_name='Numéro')
    amount = models.DecimalField(max_digits=10, decimal_places=2, verbose_name='Montant TTC')
    provider = models.CharField(max_length=30, verbose_name='Logiciel de comptabilité')
    external_id = models.CharField(max_length=120, blank=True, verbose_name='Identifiant chez le logiciel')
    created_at = models.DateTimeField(auto_now_add=True, verbose_name='Date de création')

    class Meta:
        ordering = ['-created_at']
        verbose_name = 'Facture'

    def __str__(self):
        return self.number
