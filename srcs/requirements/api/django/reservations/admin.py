from django.contrib import admin

from reservations.models import Creneau, CreneauPhoto, Facture, Participant, Reservation


class ReservationInline(admin.TabularInline):
    model = Reservation
    extra = 0
    fields = ('contact_name', 'phone', 'nb_personnes', 'notes')


class CreneauPhotoInline(admin.TabularInline):
    model = CreneauPhoto
    extra = 0


@admin.register(Creneau)
class CreneauAdmin(admin.ModelAdmin):
    list_display = ('sortie', 'date', 'start_time', 'places_reservees')
    list_filter = ('sortie',)
    date_hierarchy = 'date'
    inlines = [ReservationInline, CreneauPhotoInline]


class ParticipantInline(admin.TabularInline):
    model = Participant
    extra = 0


@admin.register(Reservation)
class ReservationAdmin(admin.ModelAdmin):
    list_display = ('contact_name', 'phone', 'nb_personnes', 'creneau')
    search_fields = ('contact_name', 'phone')
    inlines = [ParticipantInline]


@admin.register(Facture)
class FactureAdmin(admin.ModelAdmin):
    list_display = ('number', 'reservation', 'amount', 'provider', 'created_at')
    readonly_fields = ('reservation', 'number', 'amount', 'provider', 'external_id')
