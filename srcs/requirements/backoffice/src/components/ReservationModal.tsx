"use client";

import {ChangeEvent, FormEvent, useMemo, useState} from "react";
import Modal from "@/components/Modal";
import Button, {LinkButton} from "@/components/Button";
import CopyButton from "@/components/CopyButton";
import {Input, Select, Textarea} from "@/components/FormField";
import {ErrorMessage} from "@/components/Feedback";
import {fieldErrors} from "@/services/apiClient";
import {useCreateReservation, useCreneaux, useSorties, useUpdateReservation} from "@/services/backoffice.service";
import {formatLongDate, formatPrice, formatTime} from "@/lib/dates";
import {confirmationMessage, smsHref} from "@/lib/messages";
import {iCreneau, iReservation, iReservationForm, iSortie} from "@/types/api";

interface iReservationModalProps {
    onClose: () => void
    /** Pre-filled date, sortie and time (e.g. adding a group to an existing creneau) */
    initial?: Partial<iReservationForm>
    /** Sortie, date and time can't be changed (adding a group to an existing creneau) */
    lockCreneau?: boolean
    /** Edit an existing reservation (only its group information) */
    reservation?: iReservation
}

export default function ReservationModal({onClose, initial, lockCreneau, reservation}: iReservationModalProps) {
    const [created, setCreated] = useState<{reservation: iReservation, sortie: iSortie, form: iReservationForm}>();

    if (created)
        return (<Modal title="Réservation enregistrée" onClose={onClose}>
            <Confirmation {...created} onClose={onClose}/>
        </Modal>);

    return (<Modal title={reservation ? "Modifier le groupe" : "Nouvelle réservation"} onClose={onClose}>
        <ReservationForm initial={initial} lockCreneau={lockCreneau || !!reservation} reservation={reservation}
                         onCreated={setCreated} onUpdated={onClose}/>
    </Modal>);
}

const EMPTY_FORM: iReservationForm = {sortie: "", date: "", start_time: "09:00", nb_personnes: "", phone: "", contact_name: "", notes: ""};

function ReservationForm({initial, lockCreneau, reservation, onCreated, onUpdated}: {
    initial?: Partial<iReservationForm>
    lockCreneau?: boolean
    reservation?: iReservation
    onCreated: (data: {reservation: iReservation, sortie: iSortie, form: iReservationForm}) => void
    onUpdated: () => void
}) {
    const sorties = useSorties();
    const create = useCreateReservation();
    const update = useUpdateReservation();
    const mutation = reservation ? update : create;
    const [form, setForm] = useState<iReservationForm>({
        ...EMPTY_FORM,
        ...initial,
        ...(reservation && {nb_personnes: reservation.nb_personnes, phone: reservation.phone, contact_name: reservation.contact_name, notes: reservation.notes}),
    });

    // Creneaux of the chosen day, to show how many places are left
    const dayCreneaux = useCreneaux(form.date, form.date);
    const sortie = sorties.data?.find((s) => s.id === form.sortie);
    const creneau = dayCreneaux.data?.find((c) => c.sortie.id === form.sortie && c.start_time.slice(0, 5) === form.start_time.slice(0, 5));
    const taken = (creneau?.places_reservees ?? 0) - (reservation?.nb_personnes ?? 0);
    const remaining = sortie ? sortie.max_participants - taken : undefined;

    const categories = useMemo(() => {
        const groups = new Map<string, iSortie[]>();
        sorties.data?.forEach((s) => groups.set(s.categorie, [...(groups.get(s.categorie) ?? []), s]));
        return [...groups.entries()];
    }, [sorties.data]);

    const errors = fieldErrors(mutation.error);
    const generalError = mutation.isError && Object.keys(errors).length === 0 ? mutation.error.message : undefined;

    const onChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const {name, value, type} = e.target;
        setForm((prev) => ({...prev, [name]: (type === "number" || name === "sortie") && value !== "" ? Number(value) : value}));
    };

    const submit = (e: FormEvent) => {
        e.preventDefault();
        if (reservation)
            update.mutate({id: reservation.id, nb_personnes: Number(form.nb_personnes), phone: form.phone, contact_name: form.contact_name, notes: form.notes}, {onSuccess: onUpdated});
        else
            create.mutate(form, {onSuccess: (data) => onCreated({reservation: data, sortie: sortie!, form})});
    };

    return (<form onSubmit={submit} className="flex flex-col gap-4">
        {lockCreneau && sortie ? (
            <div className="rounded-2xl bg-black/25 px-4 py-3">
                <p className="font-semibold">{sortie.title}</p>
                <p className="text-light-beige text-sm first-letter:uppercase">{formatLongDate(form.date)} à {formatTime(form.start_time)}</p>
            </div>
        ) : (<>
            <Select label="Sortie" name="sortie" required value={form.sortie} onChange={onChange} error={errors.sortie}>
                <option value="" disabled>{sorties.isLoading ? "Chargement..." : "--- Choisir une sortie ---"}</option>
                {categories.map(([categorie, list]) => (
                    <optgroup key={categorie} label={categorie}>
                        {list.map((s) => <option key={s.id} value={s.id}>{s.title} ({formatPrice(s.price)}/pers.)</option>)}
                    </optgroup>
                ))}
            </Select>
            <div className="grid grid-cols-2 gap-4">
                <Input label="Date" name="date" type="date" required value={form.date} onChange={onChange} error={errors.date}/>
                <Input label="Heure de départ" name="start_time" type="time" step={900} required value={form.start_time} onChange={onChange} error={errors.start_time}/>
            </div>
        </>)}

        <Input label="Nombre de personnes" name="nb_personnes" type="number" min={1} max={remaining && remaining > 0 ? remaining : undefined} required
               value={form.nb_personnes} onChange={onChange} error={errors.nb_personnes}
               hint={remaining !== undefined && form.date ? <RemainingPlaces remaining={remaining} max={sortie!.max_participants} creneau={creneau}/> : undefined}/>
        <Input label="Téléphone" name="phone" type="tel" inputMode="tel" autoComplete="off" required placeholder="06 12 34 56 78"
               value={form.phone} onChange={onChange} error={errors.phone}/>
        <Input label="Nom du contact" name="contact_name" value={form.contact_name} onChange={onChange} error={errors.contact_name}/>
        <Textarea label="Notes" name="notes" rows={2} value={form.notes} onChange={onChange} error={errors.notes}
                  placeholder="Enfants, niveau, demande particulière..."/>

        {generalError && <ErrorMessage>{generalError}</ErrorMessage>}
        <Button type="submit" disabled={mutation.isPending || remaining === 0} className="mt-2">
            {mutation.isPending ? "Enregistrement..." : reservation ? "Enregistrer" : "Réserver"}
        </Button>
    </form>);
}

function RemainingPlaces({remaining, max, creneau}: {remaining: number, max: number, creneau?: iCreneau}) {
    if (remaining <= 0)
        return <span className="text-light-red font-semibold">Ce créneau est complet ({max} personnes max).</span>;
    const groups = creneau?.reservations.length ?? 0;
    return (<span>
        <span className="text-orange font-semibold">{remaining} place{remaining > 1 ? "s" : ""} disponible{remaining > 1 ? "s" : ""}</span>
        {" "}sur {max}{groups > 0 && ` · déjà ${groups} groupe${groups > 1 ? "s" : ""} sur ce créneau`}
    </span>);
}

function Confirmation({reservation, sortie, form, onClose}: {reservation: iReservation, sortie: iSortie, form: iReservationForm, onClose: () => void}) {
    const message = confirmationMessage({date: form.date, start_time: form.start_time, sortie}, reservation);

    return (<div className="flex flex-col gap-5">
        <p className="text-light-beige">
            Envoyez la confirmation à <span className="text-beige font-semibold">{reservation.phone}</span>. Le lien permet au client de
            renseigner lui-même la taille, le poids et la pointure de chaque participant : tout sera prêt le jour J.
        </p>
        <pre className="whitespace-pre-wrap font-body text-sm bg-black/25 border border-bbeige rounded-2xl p-4">{message}</pre>
        <div className="flex flex-wrap gap-3">
            <LinkButton external href={smsHref(reservation.phone, message)}>Envoyer par SMS</LinkButton>
            <CopyButton text={message} label="Copier le message" size="md"/>
            <Button variant="ghost" onClick={onClose}>Fermer</Button>
        </div>
    </div>);
}
