"use client";

import {FormEvent, ReactNode, useState} from "react";
import {useParams} from "next/navigation";
import Hero from "@/components/Hero";
import SmallText from "@/components/SmallText";
import {SecondaryButton, SubmitButton} from "@/components/Buttons";
import {CalendarIcon, ClockIcon, PeopleIcon} from "@/components/Icons";
import {usePublicReservation} from "@/services/get.service";
import {useParticipantsForm} from "@/services/forms.service";
import {iParticipant, iPublicReservation} from "@/types/api";

type Row = {first_name: string, age: string, height_cm: string, weight_kg: string, shoe_size: string};

const toRow = (p?: iParticipant): Row => ({
    first_name: p?.first_name ?? "",
    age: p?.age?.toString() ?? "",
    height_cm: p?.height_cm?.toString() ?? "",
    weight_kg: p?.weight_kg?.toString() ?? "",
    shoe_size: p?.shoe_size?.toString() ?? "",
});

const fieldClass = "w-full px-4 py-3 bg-black/25 border border-bbeige text-beige rounded-xl transition-colors duration-150 hover:border-light-beige focus:outline-none focus:border-orange";

export default function Participants() {
    const {token} = useParams<{token: string}>();
    const {data, isLoading, isError} = usePublicReservation(token);

    if (isLoading)
        return <div className="nav-offset py-32 text-center"><SmallText>Chargement...</SmallText></div>;

    if (isError || !data)
        return (<div className="nav-offset py-32 px-5 text-center">
            <h1 className="mb-4">Réservation introuvable</h1>
            <p className="mb-8 text-light-beige">Ce lien n&apos;est pas valide. Vérifiez le lien reçu ou contactez-moi.</p>
            <SecondaryButton href="/contact" raison="Modifier ou annuler une réservation">Me contacter</SecondaryButton>
        </div>);

    return <ParticipantsForm token={token} reservation={data}/>;
}

function ParticipantsForm({token, reservation}: {token: string, reservation: iPublicReservation}) {
    const mutation = useParticipantsForm(token);
    const [rows, setRows] = useState<Row[]>(() => Array.from({length: reservation.nb_personnes}, (_, i) => toRow(reservation.participants[i])));
    const [saved, setSaved] = useState(false);

    const date = new Date(reservation.date).toLocaleDateString("fr-FR", {weekday: "long", day: "numeric", month: "long", year: "numeric"});
    const [hours, minutes] = reservation.start_time.split(":");
    const isPast = new Date(`${reservation.date}T23:59:59`) < new Date();

    const setValue = (index: number, field: keyof Row, value: string) => {
        setSaved(false);
        setRows((prev) => prev.map((row, i) => i === index ? {...row, [field]: value} : row));
    };

    const submit = (e: FormEvent) => {
        e.preventDefault();
        mutation.mutate(rows.map((row) => ({
            first_name: row.first_name.trim(),
            age: row.age ? Number(row.age) : null,
            height_cm: Number(row.height_cm),
            weight_kg: Number(row.weight_kg),
            shoe_size: row.shoe_size ? Number(row.shoe_size) : null,
        })), {onSuccess: () => setSaved(true)});
    };

    return (<div className="nav-offset pb-16">
        <Hero title={reservation.sortie} image="/images/illustrations/Decouverte-illustration.jpg">
            <p className="text-orange font-semibold mb-2">Votre réservation</p>
            <div className="flex flex-wrap justify-center gap-x-6 gap-y-1 first-letter:uppercase">
                <span className="flex items-center gap-2"><CalendarIcon color="beige"/>{date}</span>
                <span className="flex items-center gap-2"><ClockIcon color="beige"/>{Number(hours)}h{minutes}</span>
                <span className="flex items-center gap-2"><PeopleIcon color="beige"/>{reservation.nb_personnes} participant{reservation.nb_personnes > 1 ? "s" : ""}</span>
            </div>
        </Hero>

        <div className="container mx-auto px-5 pt-12">
            <div className="bg-black/25 border border-bbeige px-5 py-10 md:px-12 rounded-3xl max-w-4xl mx-auto">
                <h2 className="text-beige text-center mb-4">Les participants</h2>
                <p className="text-light-beige text-center max-w-2xl mx-auto mb-10">
                    Pour préparer le matériel adapté à chacun (combinaison, baudrier, bottes), merci d&apos;indiquer la taille,
                    le poids et la pointure de chaque participant.
                </p>

                <form onSubmit={submit} className="flex flex-col gap-6">
                    {rows.map((row, i) => (
                        <fieldset key={i} disabled={isPast} className="grid grid-cols-2 md:grid-cols-[2fr_1fr_1fr_1fr_1fr] gap-3 items-end">
                            <legend className="font-heading text-xl text-orange mb-3">Participant {i + 1}</legend>
                            <Field label="Prénom" required className="col-span-2 md:col-span-1">
                                <input className={fieldClass} required value={row.first_name} onChange={(e) => setValue(i, "first_name", e.target.value)}/>
                            </Field>
                            <Field label="Âge">
                                <input className={fieldClass} type="number" inputMode="numeric" min={1} max={120} value={row.age} onChange={(e) => setValue(i, "age", e.target.value)}/>
                            </Field>
                            <Field label="Taille (cm)" required>
                                <input className={fieldClass} type="number" inputMode="numeric" min={50} max={250} required value={row.height_cm} onChange={(e) => setValue(i, "height_cm", e.target.value)}/>
                            </Field>
                            <Field label="Poids (kg)" required>
                                <input className={fieldClass} type="number" inputMode="numeric" min={10} max={250} required value={row.weight_kg} onChange={(e) => setValue(i, "weight_kg", e.target.value)}/>
                            </Field>
                            <Field label="Pointure">
                                <input className={fieldClass} type="number" inputMode="numeric" min={15} max={55} value={row.shoe_size} onChange={(e) => setValue(i, "shoe_size", e.target.value)}/>
                            </Field>
                        </fieldset>
                    ))}

                    {isPast ? (
                        <p className="text-center text-light-beige">Cette sortie est passée, les informations ne peuvent plus être modifiées.</p>
                    ) : (<>
                        {mutation.isError && <p className="text-light-red font-medium text-center">Une erreur est survenue lors de l&apos;enregistrement. Vérifiez les informations et réessayez.</p>}
                        {saved && <p className="text-orange font-semibold text-center">Merci, c&apos;est enregistré ! Vous pouvez revenir modifier ces informations avec ce même lien.</p>}
                        <div className="flex justify-center mt-2">
                            <SubmitButton disabled={mutation.isPending}>{mutation.isPending ? "Enregistrement..." : "Enregistrer"}</SubmitButton>
                        </div>
                    </>)}
                </form>
            </div>
        </div>
    </div>);
}

function Field({label, required, className = "", children}: {label: string, required?: boolean, className?: string, children: ReactNode}) {
    return (<label className={`block ${className}`}>
        <span className="block text-beige text-sm font-semibold mb-1.5">{label} {required && <span className="text-orange">*</span>}</span>
        {children}
    </label>);
}
