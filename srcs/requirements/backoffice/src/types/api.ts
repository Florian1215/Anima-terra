export interface iSortie {
    id: number
    title: string
    categorie: string
    price: number
    max_participants: number
    duration: string
    status: "disponible" | "temporairement-indisponible" | "prochainement-disponible"
}

export interface iParticipant {
    id?: number
    first_name: string
    age: number | null
    height_cm: number
    weight_kg: number
    shoe_size: number | null
}

export interface iFacture {
    id: number
    number: string
    amount: string
    provider: string
    external_id: string
    created_at: string
}

export interface iReservation {
    id: number
    creneau: number
    contact_name: string
    phone: string
    nb_personnes: number
    notes: string
    participants_url: string
    montant: number
    participants: iParticipant[]
    facture: iFacture | null
    created_at: string
}

export interface iReservationWithCreneau extends iReservation {
    sortie: string
    date: string
    start_time: string
}

export interface iCreneau {
    id: number
    sortie: iSortie
    date: string
    start_time: string
    notes: string
    places_reservees: number
    reservations: iReservation[]
}

export interface iPhoto {
    id: number
    image: string
}

export interface iCreneauDetail extends iCreneau {
    photos: iPhoto[]
    photos_url: string
}

export interface iFactureWithReservation extends iFacture {
    reservation: iReservationWithCreneau
}

export interface iMe {
    username: string
    first_name: string
    invoice_provider: string
}

export interface iReservationForm {
    sortie: number | ""
    date: string
    start_time: string
    nb_personnes: number | ""
    phone: string
    contact_name: string
    notes: string
}
