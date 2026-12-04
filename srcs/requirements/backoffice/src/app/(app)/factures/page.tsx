"use client";

import {useState} from "react";
import Link from "next/link";
import Button from "@/components/Button";
import {Empty, ErrorMessage, Loading} from "@/components/Feedback";
import {useCreateFacture, useFactures, useMe, useReservationsAFacturer} from "@/services/backoffice.service";
import {formatPrice, formatShortDate, formatTime} from "@/lib/dates";
import {iReservationWithCreneau} from "@/types/api";

export default function FacturesPage() {
    const me = useMe();
    const aFacturer = useReservationsAFacturer();
    const factures = useFactures();
    const createFacture = useCreateFacture();
    const [bulk, setBulk] = useState<{done: number, total: number}>();
    const [bulkError, setBulkError] = useState<string>();

    const factureAll = async () => {
        const list = aFacturer.data ?? [];
        setBulkError(undefined);
        setBulk({done: 0, total: list.length});
        try {
            for (const [i, reservation] of list.entries()) {
                await createFacture.mutateAsync(reservation.id);
                setBulk({done: i + 1, total: list.length});
            }
        } catch (e) {
            setBulkError(e instanceof Error ? e.message : "La création des factures a échoué.");
        } finally {
            setBulk(undefined);
        }
    };

    const total = aFacturer.data?.reduce((sum, r) => sum + r.montant, 0) ?? 0;

    return (<div className="flex flex-col gap-8">
        <h1>Factures</h1>

        {me.data?.invoice_provider === "test" && (
            <p className="rounded-2xl border border-orange/50 bg-orange/10 px-5 py-3 text-sm">
                <span className="font-semibold text-orange">Mode test :</span> les factures sont numérotées et enregistrées ici, mais pas encore
                envoyées au logiciel de comptabilité.
            </p>
        )}

        <section className="card p-5 sm:p-8">
            <div className="flex flex-wrap items-center gap-3 mb-5">
                <div className="mr-auto">
                    <h2>À facturer</h2>
                    <p className="text-light-beige text-sm">Réservations des sorties passées sans facture</p>
                </div>
                {(aFacturer.data?.length ?? 0) > 1 && (
                    <Button disabled={!!bulk} onClick={factureAll}>
                        {bulk ? `Création ${bulk.done}/${bulk.total}...` : `Tout facturer (${formatPrice(total)})`}
                    </Button>
                )}
            </div>
            {bulkError && <ErrorMessage>{bulkError}</ErrorMessage>}
            {aFacturer.isLoading ? <Loading/> : aFacturer.isError ? <ErrorMessage>{aFacturer.error.message}</ErrorMessage>
                : aFacturer.data?.length === 0 ? <Empty>Tout est facturé 🎉</Empty> : (
                    <ul className="divide-y divide-bbeige">
                        {aFacturer.data?.map((r) => <AFacturerRow key={r.id} reservation={r} disabled={!!bulk}/>)}
                    </ul>
                )}
        </section>

        <section className="card p-5 sm:p-8">
            <h2 className="mb-5">Factures émises</h2>
            {factures.isLoading ? <Loading/> : factures.isError ? <ErrorMessage>{factures.error.message}</ErrorMessage>
                : factures.data?.length === 0 ? <Empty>Aucune facture pour l&apos;instant.</Empty> : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left">
                            <thead className="text-sm text-light-beige">
                                <tr className="border-b border-bbeige">
                                    <th className="py-2 pr-4 font-semibold">Numéro</th>
                                    <th className="py-2 pr-4 font-semibold">Émise le</th>
                                    <th className="py-2 pr-4 font-semibold">Client</th>
                                    <th className="py-2 pr-4 font-semibold">Sortie</th>
                                    <th className="py-2 pr-4 font-semibold text-right">Montant</th>
                                    <th className="py-2 font-semibold">Logiciel</th>
                                </tr>
                            </thead>
                            <tbody>
                                {factures.data?.map((f) => (
                                    <tr key={f.id} className="border-b border-bbeige/50 last:border-0">
                                        <td className="py-2.5 pr-4 font-semibold whitespace-nowrap">{f.number}</td>
                                        <td className="py-2.5 pr-4 whitespace-nowrap">{new Date(f.created_at).toLocaleDateString("fr-FR")}</td>
                                        <td className="py-2.5 pr-4">{f.reservation.contact_name || f.reservation.phone}</td>
                                        <td className="py-2.5 pr-4">
                                            <Link href={`/creneaux/${f.reservation.creneau}`} className="hover:text-orange">
                                                {f.reservation.sortie} <span className="text-light-beige">· {formatShortDate(f.reservation.date)}</span>
                                            </Link>
                                        </td>
                                        <td className="py-2.5 pr-4 text-right whitespace-nowrap">{formatPrice(f.amount)}</td>
                                        <td className="py-2.5"><span className="rounded-full bg-beige/15 px-2.5 py-0.5 text-xs font-semibold uppercase">{f.provider}</span></td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
        </section>
    </div>);
}

function AFacturerRow({reservation: r, disabled}: {reservation: iReservationWithCreneau, disabled: boolean}) {
    const createFacture = useCreateFacture();

    return (<li className="py-3 flex flex-wrap items-center gap-x-6 gap-y-2">
        <Link href={`/creneaux/${r.creneau}`} className="mr-auto group">
            <p className="font-semibold group-hover:text-orange">{r.contact_name || r.phone}</p>
            <p className="text-sm text-light-beige">{r.sortie} · {formatShortDate(r.date)} à {formatTime(r.start_time)}</p>
        </Link>
        <span className="text-sm text-light-beige">{r.nb_personnes} pers.</span>
        <span className="font-semibold w-24 text-right">{formatPrice(r.montant)}</span>
        <Button size="sm" disabled={disabled || createFacture.isPending} onClick={() => createFacture.mutate(r.id)}>
            {createFacture.isPending ? "Création..." : "Créer la facture"}
        </Button>
        {createFacture.isError && <p className="w-full text-light-red text-sm">{createFacture.error.message}</p>}
    </li>);
}
