"use client";

import {useState} from "react";
import Link from "next/link";
import {useParams, useRouter} from "next/navigation";
import Button, {LinkButton} from "@/components/Button";
import CopyButton from "@/components/CopyButton";
import {Empty, ErrorMessage, Loading, PlacesBadge} from "@/components/Feedback";
import ParticipantsModal from "@/components/ParticipantsModal";
import PhotosSection from "@/components/PhotosSection";
import ReservationModal from "@/components/ReservationModal";
import {useCreateFacture, useCreneau, useDeleteReservation} from "@/services/backoffice.service";
import {formatLongDate, formatPrice, formatTime, today} from "@/lib/dates";
import {confirmationMessage, smsHref} from "@/lib/messages";
import {iCreneauDetail, iReservation} from "@/types/api";

export default function CreneauPage() {
    const {id} = useParams<{id: string}>();
    const creneau = useCreneau(Number(id));
    const [addGroup, setAddGroup] = useState(false);

    if (creneau.isLoading)
        return <Loading/>;
    if (creneau.isError || !creneau.data)
        return (<div className="py-10 text-center">
            <ErrorMessage>{creneau.error?.message ?? "Créneau introuvable."}</ErrorMessage>
            <Link href="/" className="text-orange font-semibold hover:underline">← Retour au calendrier</Link>
        </div>);

    const c = creneau.data;
    const isFull = c.places_reservees >= c.sortie.max_participants;

    return (<div className="flex flex-col gap-6 md:gap-8">
        <div>
            <Link href="/" className="no-print text-sm font-semibold text-light-beige hover:text-orange">← Calendrier</Link>
            <div className="flex flex-wrap items-end gap-x-6 gap-y-3 mt-2">
                <div className="mr-auto">
                    <p className="text-orange font-semibold first-letter:uppercase">{formatLongDate(c.date)} · {formatTime(c.start_time)}</p>
                    <h1>{c.sortie.title}</h1>
                    <p className="text-light-beige">{c.sortie.categorie} · {c.sortie.duration} · {formatPrice(c.sortie.price)}/pers.</p>
                </div>
                <PlacesBadge taken={c.places_reservees} max={c.sortie.max_participants}/>
                <div className="no-print flex gap-2">
                    <Button variant="outline" onClick={() => window.print()}>Imprimer</Button>
                    <Button disabled={isFull} onClick={() => setAddGroup(true)}>+ Groupe</Button>
                </div>
            </div>
        </div>

        <EquipmentSummary creneau={c}/>

        <section>
            <h2 className="mb-4">Groupes</h2>
            {c.reservations.length === 0 ? <Empty>Aucune réservation.</Empty> : (
                <div className="grid md:grid-cols-2 gap-4">
                    {c.reservations.map((r) => <GroupCard key={r.id} creneau={c} reservation={r}/>)}
                </div>
            )}
        </section>

        <PhotosSection creneau={c}/>

        {addGroup && (
            <ReservationModal lockCreneau initial={{sortie: c.sortie.id, date: c.date, start_time: c.start_time.slice(0, 5)}} onClose={() => setAddGroup(false)}/>
        )}
    </div>);
}

/** Every participant of the creneau, to prepare the equipment on the morning of the sortie. */
function EquipmentSummary({creneau}: {creneau: iCreneauDetail}) {
    const rows = creneau.reservations.flatMap((r, index) => r.participants.map((p) => ({...p, group: r.contact_name || r.phone, groupIndex: index})));
    const missing = creneau.reservations.reduce((sum, r) => sum + Math.max(0, r.nb_personnes - r.participants.length), 0);

    return (<section className="card p-5 sm:p-8">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
            <h2>Matériel</h2>
            {missing > 0
                ? <p className="text-orange font-semibold">{missing} participant{missing > 1 ? "s" : ""} sans mensurations</p>
                : creneau.reservations.length > 0 && <p className="text-green font-semibold">Toutes les mensurations sont renseignées ✓</p>}
        </div>
        {rows.length === 0 ? <Empty>Aucune mensuration renseignée pour l&apos;instant.</Empty> : (
            <div className="overflow-x-auto">
                <table className="w-full text-left">
                    <thead className="text-sm text-light-beige">
                        <tr className="border-b border-bbeige">
                            <th className="py-2 pr-4 font-semibold">Groupe</th>
                            <th className="py-2 pr-4 font-semibold">Prénom</th>
                            <th className="py-2 pr-4 font-semibold">Âge</th>
                            <th className="py-2 pr-4 font-semibold">Taille</th>
                            <th className="py-2 pr-4 font-semibold">Poids</th>
                            <th className="py-2 font-semibold">Pointure</th>
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map((p) => (
                            <tr key={p.id} className="border-b border-bbeige/50 last:border-0">
                                <td className="py-2 pr-4 text-light-beige">{p.group}</td>
                                <td className="py-2 pr-4 font-semibold">{p.first_name}</td>
                                <td className="py-2 pr-4">{p.age ?? "–"}</td>
                                <td className="py-2 pr-4">{p.height_cm} cm</td>
                                <td className="py-2 pr-4">{p.weight_kg} kg</td>
                                <td className="py-2">{p.shoe_size ?? "–"}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        )}
    </section>);
}

function GroupCard({creneau, reservation: r}: {creneau: iCreneauDetail, reservation: iReservation}) {
    const router = useRouter();
    const [editing, setEditing] = useState(false);
    const [editingParticipants, setEditingParticipants] = useState(false);
    const deleteReservation = useDeleteReservation();
    const createFacture = useCreateFacture();
    const isPast = creneau.date < today();
    // Invoices can be made from the day of the sortie
    const canInvoice = creneau.date <= today();
    const message = confirmationMessage(creneau, r);
    const filled = r.participants.length;

    const remove = () => {
        if (confirm(`Supprimer la réservation de ${r.contact_name || r.phone} ?`))
            deleteReservation.mutate(r.id, {
                // The API deletes a creneau left without groups nor photos
                onSuccess: () => creneau.reservations.length === 1 && creneau.photos.length === 0 && router.push("/"),
            });
    };

    return (<article className="card p-5 flex flex-col gap-3">
        <div className="flex items-start justify-between gap-3">
            <div>
                <h3 className="text-xl">{r.contact_name || "Sans nom"}</h3>
                <a href={`tel:${r.phone.replace(/\s/g, "")}`} className="text-orange font-semibold hover:underline">{r.phone}</a>
            </div>
            <span className="rounded-full bg-beige/15 px-3 py-1 text-sm font-semibold whitespace-nowrap">{r.nb_personnes} pers.</span>
        </div>
        {r.notes && <p className="text-sm text-light-beige whitespace-pre-line">{r.notes}</p>}

        <p className={`text-sm font-semibold ${filled >= r.nb_personnes ? "text-green" : "text-orange"}`}>
            Mensurations : {filled}/{r.nb_personnes} renseignée{r.nb_personnes > 1 ? "s" : ""}
        </p>

        <div className="no-print flex flex-wrap gap-2">
            {!isPast && <LinkButton external href={smsHref(r.phone, message)} size="sm">SMS de confirmation</LinkButton>}
            {!isPast && <CopyButton text={r.participants_url} label="Copier le lien du formulaire"/>}
            <Button variant="outline" size="sm" onClick={() => setEditingParticipants(true)}>Saisir les mensurations</Button>
            <Button variant="outline" size="sm" onClick={() => setEditing(true)}>Modifier</Button>
            {!r.facture && <Button variant="danger" size="sm" disabled={deleteReservation.isPending} onClick={remove}>Supprimer</Button>}
        </div>

        <div className="no-print border-t border-bbeige pt-3 mt-auto flex flex-wrap items-center justify-between gap-2 text-sm">
            {r.facture ? (
                <span>Facture <span className="font-semibold">{r.facture.number}</span> · {formatPrice(r.facture.amount)}</span>
            ) : (<>
                <span className="text-light-beige">À facturer : {formatPrice(r.montant)}</span>
                {canInvoice && (
                    <Button size="sm" disabled={createFacture.isPending} onClick={() => createFacture.mutate(r.id)}>
                        {createFacture.isPending ? "Création..." : "Créer la facture"}
                    </Button>
                )}
            </>)}
        </div>
        {(deleteReservation.isError || createFacture.isError) && <ErrorMessage>{(deleteReservation.error ?? createFacture.error)?.message}</ErrorMessage>}

        {editing && <ReservationModal reservation={r} initial={{sortie: creneau.sortie.id, date: creneau.date, start_time: creneau.start_time.slice(0, 5)}} onClose={() => setEditing(false)}/>}
        {editingParticipants && <ParticipantsModal reservation={r} onClose={() => setEditingParticipants(false)}/>}
    </article>);
}
