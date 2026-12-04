"""
Invoice creation through the accounting software.

Only the `test` provider exists for now: it does not call anything and just pretends the invoice was created.
To plug the real accounting software, add a provider class implementing `create_invoice` and register it in
PROVIDERS, then set the INVOICE_PROVIDER environment variable to its name.
"""
from dataclasses import dataclass
from decimal import Decimal

from django.conf import settings
from django.db import transaction
from django.utils import timezone

from reservations.models import Facture, Reservation


class InvoiceError(Exception):
    pass


@dataclass
class InvoiceLine:
    label: str
    quantity: int
    unit_price: Decimal


@dataclass
class InvoiceRequest:
    number: str
    customer_name: str
    customer_phone: str
    date: str
    lines: list[InvoiceLine]

    @property
    def total(self) -> Decimal:
        return sum((line.unit_price * line.quantity for line in self.lines), Decimal(0))


class InvoiceProvider:
    name = ''

    def create_invoice(self, invoice: InvoiceRequest) -> str:
        """Create the invoice in the accounting software and return its id there."""
        raise NotImplementedError


class TestProvider(InvoiceProvider):
    name = 'test'

    def create_invoice(self, invoice: InvoiceRequest) -> str:
        return f'TEST-{invoice.number}'


PROVIDERS = {provider.name: provider for provider in [TestProvider]}


def get_provider() -> InvoiceProvider:
    name = getattr(settings, 'INVOICE_PROVIDER', 'test')
    if name not in PROVIDERS:
        raise InvoiceError(f'Logiciel de comptabilité inconnu : {name}')
    return PROVIDERS[name]()


def _next_number() -> str:
    prefix = f'F-{timezone.localdate():%Y}-'
    last = Facture.objects.filter(number__startswith=prefix).order_by('-number').values_list('number', flat=True).first()
    count = int(last.removeprefix(prefix)) + 1 if last else 1
    return f'{prefix}{count:04d}'


def create_facture(reservation: Reservation) -> Facture:
    if hasattr(reservation, 'facture'):
        raise InvoiceError('Cette réservation a déjà une facture.')

    provider = get_provider()
    sortie = reservation.creneau.sortie
    # The unique constraint on `number` makes a concurrent duplicate fail instead of creating two identical numbers
    with transaction.atomic():
        number = _next_number()
        request = InvoiceRequest(
            number=number,
            customer_name=reservation.contact_name or reservation.phone,
            customer_phone=reservation.phone,
            date=reservation.creneau.date.isoformat(),
            lines=[InvoiceLine(
                label=f'Sortie spéléo « {sortie.title} » du {reservation.creneau.date:%d/%m/%Y}',
                quantity=reservation.nb_personnes,
                unit_price=Decimal(sortie.price),
            )],
        )
        external_id = provider.create_invoice(request)
        return Facture.objects.create(
            reservation=reservation,
            number=number,
            amount=request.total,
            provider=provider.name,
            external_id=external_id,
        )
