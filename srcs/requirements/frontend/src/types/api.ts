export interface iPartenaire {
    id: number
    url: string
    description: string
    image: string
}

export interface iPartenaireCat {
    id: number
    partenaires: iPartenaire[]
    name: string
}

export interface iQuestion {
    id: number
    question: string
    answer: string
}

export interface iQuestionCat {
    id: number
    questions: iQuestion[]
    name: string
}

export interface iSmallSortie {
    id: number
    slug: string
    image: string
    title: string
    place: string
    duration: string
    minimum_age: number
    price: number
}

export interface iSortie extends iSmallSortie{
    description: string
    available_winter: boolean
    status: "disponible" | "temporairement-indisponible" | "prochainement-disponible"
    images: {
        id: number
        image: string
    }[]

    subtitle: string

    image_walking_approach: string
    description_walking_approach: string
    walking_time_approach: number
    distance: number
    elevation_gain: number
    elevation_profile: [number, number][]

    icons: {
        title: string
        icon: string
        description: string
    }[]

    for_who: string[]

    related: {
        title: string
        recommended: iSmallSortie
    }[]
}

export interface iSortieCat {
    id: number
    sorties: iSortie[]
    name: string
    image: string
    slug: string
    description: string
    image_front?: string
    image_bg?: string
}

export interface iPhotos {
    id: number
    image: string
    cave: string
    departement: string
    date: string
    author: string
}

export interface iPresentation {
    id: number
    title: string
    year: number
    description: string
    image: string
}

interface iPerson {
    id: number
    name: string
}

export interface iArticleDetail {
    id: number
    title: string
    slug: string
    authors: iPerson[]
    participants: iPerson[]
    image: string
    content: string
    created_at: string
}

export interface iArticle {
    id: number
    title: string
    slug: string
    excerpt: string
    image: string
    created_at: string
}

export interface iPage {
    id: number
    slug: string
    title: string
    content: string
    updated_at: string
    created_at: string
}

export interface iParticipant {
    first_name: string
    age: number | null
    height_cm: number
    weight_kg: number
    shoe_size: number | null
}

export interface iPublicReservation {
    sortie: string
    date: string
    start_time: string
    nb_personnes: number
    participants: iParticipant[]
}

export interface iSouvenirs {
    sortie: string
    categorie: string
    place: string
    date: string
    photos: {
        id: number
        image: string
    }[]
}
