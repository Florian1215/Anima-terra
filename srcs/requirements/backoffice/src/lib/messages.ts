import {formatLongDate, formatTime} from "@/lib/dates";
import {iCreneau, iReservation} from "@/types/api";

const SIGNATURE = "Anima Terra";

export function confirmationMessage(creneau: Pick<iCreneau, "date" | "start_time"> & {sortie: {title: string}}, reservation: Pick<iReservation, "nb_personnes" | "participants_url" | "contact_name">) {
    const hello = reservation.contact_name ? `Bonjour ${reservation.contact_name},` : "Bonjour,";
    const people = `${reservation.nb_personnes} personne${reservation.nb_personnes > 1 ? "s" : ""}`;
    return `${hello}\n`
        + `C'est noté pour la sortie spéléo « ${creneau.sortie.title} » le ${formatLongDate(creneau.date, false)} à ${formatTime(creneau.start_time)}, pour ${people}.\n`
        + `Pour préparer le matériel, merci de renseigner la taille, le poids et la pointure de chaque participant ici : ${reservation.participants_url}\n`
        + `À bientôt !\n${SIGNATURE}`;
}

export function photosMessage(sortieTitle: string, photosUrl: string) {
    return `Bonjour,\nMerci pour cette sortie « ${sortieTitle} » ! Retrouvez toutes les photos ici : ${photosUrl}\nÀ bientôt !\n${SIGNATURE}`;
}

/** Opens the phone's messaging app with the message ready to send (works on iOS and Android). */
export function smsHref(phones: string | string[], body: string) {
    const recipients = (Array.isArray(phones) ? phones : [phones]).map((phone) => phone.replace(/[^\d+]/g, "")).join(",");
    return `sms:${recipients}?&body=${encodeURIComponent(body)}`;
}
