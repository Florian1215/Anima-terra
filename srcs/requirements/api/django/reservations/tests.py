import datetime
import shutil
import tempfile

from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings
from django.utils import timezone
from PIL import Image
from io import BytesIO
from rest_framework.test import APITestCase

from reservations.models import Creneau, Reservation
from sorties.models import Sortie, SortieCategorie, SortieTime

MEDIA_ROOT = tempfile.mkdtemp()


def make_image():
    buffer = BytesIO()
    Image.new('RGB', (10, 10), 'orange').save(buffer, 'JPEG')
    return SimpleUploadedFile('photo.jpg', buffer.getvalue(), content_type='image/jpeg')


@override_settings(MEDIA_ROOT=MEDIA_ROOT)
class BackofficeTests(APITestCase):
    @classmethod
    def tearDownClass(cls):
        shutil.rmtree(MEDIA_ROOT, ignore_errors=True)
        super().tearDownClass()

    def setUp(self):
        categorie = SortieCategorie.objects.create(name='Découverte', image='x.jpg', description='')
        self.sortie = Sortie.objects.create(
            title='Grotte test', subtitle='', categorie=categorie, place='Gap', duration=SortieTime.objects.create(name='2h'),
            minimum_age=8, price=50, max_participants=5, description='', image_walking_approach='x.jpg', walking_time_approach=10,
        )
        get_user_model().objects.create_user('guide', password='secret-pass', is_staff=True)
        get_user_model().objects.create_user('client', password='secret-pass')
        token = self.client.post('/api/backoffice/auth/token/', {'username': 'guide', 'password': 'secret-pass'}).data['access']
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {token}')

    def reserve(self, nb, date='2030-01-15', time='09:00', phone='06 50 11 87 25'):
        return self.client.post('/api/backoffice/reservations/', {
            'sortie': self.sortie.pk, 'date': date, 'start_time': time, 'nb_personnes': nb, 'phone': phone, 'contact_name': 'Jean',
        })

    def test_requires_staff(self):
        self.client.credentials()
        self.assertEqual(self.client.get('/api/backoffice/creneaux/').status_code, 401)
        token = self.client.post('/api/backoffice/auth/token/', {'username': 'client', 'password': 'secret-pass'}).data['access']
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {token}')
        self.assertEqual(self.client.get('/api/backoffice/creneaux/').status_code, 403)

    def test_reservations_share_creneau_and_respect_capacity(self):
        first = self.reserve(3)
        self.assertEqual(first.status_code, 201, first.data)
        self.assertEqual(first.data['phone'], '06 50 11 87 25')
        self.assertEqual(self.reserve(2).status_code, 201)
        self.assertEqual(Creneau.objects.count(), 1)

        full = self.reserve(1)
        self.assertEqual(full.status_code, 400)
        self.assertIn('complet', full.data['nb_personnes'][0])

        # Another time is another creneau
        self.assertEqual(self.reserve(1, time='14:00').status_code, 201)
        creneaux = self.client.get('/api/backoffice/creneaux/?start=2030-01-01&end=2030-01-31').data
        self.assertEqual([c['places_reservees'] for c in creneaux], [5, 1])

        # Growing a group beyond the capacity is refused
        patch = self.client.patch(f'/api/backoffice/reservations/{first.data["id"]}/', {'nb_personnes': 4})
        self.assertEqual(patch.status_code, 400)

    def test_phone(self):
        self.assertEqual(self.reserve(1, phone='123').status_code, 400)
        self.assertEqual(self.reserve(1, phone='0650118725').data['phone'], '06 50 11 87 25')
        self.assertEqual(self.reserve(1, phone='+32 470 12 34 56').data['phone'], '+32 470 12 34 56')

    def test_delete_last_reservation_deletes_creneau(self):
        reservation = self.reserve(2).data
        self.assertEqual(self.client.delete(f'/api/backoffice/reservations/{reservation["id"]}/').status_code, 204)
        self.assertFalse(Creneau.objects.exists())

    def test_public_participants_form(self):
        reservation = Reservation.objects.get(pk=self.reserve(2).data['id'])
        url = f'/api/reservation/{reservation.token}/'
        self.client.credentials()
        self.assertEqual(self.client.get(url).data['nb_personnes'], 2)

        participants = [{'first_name': 'Ana', 'height_cm': 170, 'weight_kg': 60, 'shoe_size': 39}]
        response = self.client.put(url, {'participants': participants}, format='json')
        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual(reservation.participants.get().first_name, 'Ana')

        too_many = self.client.put(url, {'participants': participants * 3}, format='json')
        self.assertEqual(too_many.status_code, 400)

    def test_photos_and_public_page(self):
        creneau = Creneau.objects.get(pk=self.reserve(2).data['creneau'])
        response = self.client.post(f'/api/backoffice/creneaux/{creneau.pk}/photos/', {'images': [make_image(), make_image()]}, format='multipart')
        self.assertEqual(response.status_code, 201, response.data)

        self.client.credentials()
        public = self.client.get(f'/api/souvenirs/{creneau.photos_token}/')
        self.assertEqual(public.status_code, 200)
        self.assertEqual(len(public.data['photos']), 2)
        self.assertEqual(self.client.get('/api/souvenirs/00000000-0000-0000-0000-000000000000/').status_code, 404)

    def test_invoices(self):
        yesterday = (timezone.localdate() - datetime.timedelta(days=1)).isoformat()
        past = self.reserve(3, date=yesterday).data
        self.reserve(1)  # future: not to invoice yet

        a_facturer = self.client.get('/api/backoffice/reservations/a-facturer/').data
        self.assertEqual([r['id'] for r in a_facturer], [past['id']])

        facture = self.client.post(f'/api/backoffice/reservations/{past["id"]}/facture/')
        self.assertEqual(facture.status_code, 201, facture.data)
        self.assertEqual(facture.data['amount'], '150.00')
        self.assertTrue(facture.data['number'].endswith('-0001'))
        self.assertEqual(self.client.post(f'/api/backoffice/reservations/{past["id"]}/facture/').status_code, 400)
        self.assertEqual(self.client.get('/api/backoffice/reservations/a-facturer/').data, [])
        self.assertEqual(len(self.client.get('/api/backoffice/factures/').data), 1)

        # An invoiced reservation cannot be deleted
        self.assertEqual(self.client.delete(f'/api/backoffice/reservations/{past["id"]}/').status_code, 400)
