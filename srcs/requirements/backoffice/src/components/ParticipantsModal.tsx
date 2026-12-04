"use client";

import {FormEvent, useState} from "react";
import Modal from "@/components/Modal";
import Button from "@/components/Button";
import {fieldClass} from "@/components/FormField";
import {ErrorMessage} from "@/components/Feedback";
import {useSaveParticipants} from "@/services/backoffice.service";
import {iParticipant, iReservation} from "@/types/api";

type Row = {first_name: string, age: string, height_cm: string, weight_kg: string, shoe_size: string};

const toRow = (p?: iParticipant): Row => ({
    first_name: p?.first_name ?? "",
    age: p?.age?.toString() ?? "",
    height_cm: p?.height_cm?.toString() ?? "",
    weight_kg: p?.weight_kg?.toString() ?? "",
    shoe_size: p?.shoe_size?.toString() ?? "",
});

const isEmpty = (row: Row) => Object.values(row).every((v) => v.trim() === "");

/** Lets the guide fill in the participants directly (e.g. when given over the phone). */
export default function ParticipantsModal({reservation, onClose}: {reservation: iReservation, onClose: () => void}) {
    const save = useSaveParticipants();
    const [rows, setRows] = useState<Row[]>(() =>
        Array.from({length: Math.max(reservation.nb_personnes, reservation.participants.length)}, (_, i) => toRow(reservation.participants[i])));

    const setValue = (index: number, field: keyof Row, value: string) =>
        setRows((prev) => prev.map((row, i) => i === index ? {...row, [field]: value} : row));

    const submit = (e: FormEvent) => {
        e.preventDefault();
        const participants = rows.filter((row) => !isEmpty(row)).map((row) => ({
            first_name: row.first_name.trim(),
            age: row.age ? Number(row.age) : null,
            height_cm: Number(row.height_cm),
            weight_kg: Number(row.weight_kg),
            shoe_size: row.shoe_size ? Number(row.shoe_size) : null,
        }));
        save.mutate({id: reservation.id, participants}, {onSuccess: onClose});
    };

    return (<Modal title={`Participants · ${reservation.contact_name || reservation.phone}`} onClose={onClose} wide>
        <form onSubmit={submit}>
            <div className="overflow-x-auto -mx-2 px-2">
                <table className="w-full min-w-[36rem] text-sm">
                    <thead>
                        <tr className="text-left text-light-beige">
                            <th className="font-semibold pb-2 pr-2">Prénom</th>
                            <th className="font-semibold pb-2 pr-2 w-20">Âge</th>
                            <th className="font-semibold pb-2 pr-2 w-24">Taille (cm)</th>
                            <th className="font-semibold pb-2 pr-2 w-24">Poids (kg)</th>
                            <th className="font-semibold pb-2 w-20">Pointure</th>
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map((row, i) => {
                            // A row partly filled must be complete; empty rows are ignored
                            const required = !isEmpty(row);
                            return (<tr key={i}>
                                <td className="pr-2 pb-2"><input aria-label="Prénom" className={fieldClass} required={required} value={row.first_name} onChange={(e) => setValue(i, "first_name", e.target.value)}/></td>
                                <td className="pr-2 pb-2"><input aria-label="Âge" type="number" min={1} max={120} className={fieldClass} value={row.age} onChange={(e) => setValue(i, "age", e.target.value)}/></td>
                                <td className="pr-2 pb-2"><input aria-label="Taille" type="number" min={50} max={250} className={fieldClass} required={required} value={row.height_cm} onChange={(e) => setValue(i, "height_cm", e.target.value)}/></td>
                                <td className="pr-2 pb-2"><input aria-label="Poids" type="number" min={10} max={250} className={fieldClass} required={required} value={row.weight_kg} onChange={(e) => setValue(i, "weight_kg", e.target.value)}/></td>
                                <td className="pb-2"><input aria-label="Pointure" type="number" min={15} max={55} className={fieldClass} value={row.shoe_size} onChange={(e) => setValue(i, "shoe_size", e.target.value)}/></td>
                            </tr>);
                        })}
                    </tbody>
                </table>
            </div>
            {save.isError && <ErrorMessage>{save.error.message}</ErrorMessage>}
            <div className="flex gap-3 mt-4">
                <Button type="submit" disabled={save.isPending}>{save.isPending ? "Enregistrement..." : "Enregistrer"}</Button>
                <Button variant="ghost" onClick={onClose}>Annuler</Button>
            </div>
        </form>
    </Modal>);
}
