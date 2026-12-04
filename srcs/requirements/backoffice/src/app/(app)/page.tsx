"use client";

import {useMemo, useState} from "react";
import Link from "next/link";
import Button from "@/components/Button";
import {Empty, ErrorMessage, PlacesBadge, Spinner} from "@/components/Feedback";
import ReservationModal from "@/components/ReservationModal";
import {useCreneaux} from "@/services/backoffice.service";
import {formatLongDate, formatTime, monthGrid, parseISODate, today} from "@/lib/dates";
import {iCreneau} from "@/types/api";

const WEEK_DAYS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];

export default function CalendarPage() {
    const [month, setMonth] = useState(() => {
        const now = new Date();
        return new Date(now.getFullYear(), now.getMonth(), 1);
    });
    const [selectedDay, setSelectedDay] = useState(today);
    const [newReservationDate, setNewReservationDate] = useState<string>();

    const days = useMemo(() => monthGrid(month), [month]);
    const creneaux = useCreneaux(days[0], days[days.length - 1]);

    const byDay = useMemo(() => {
        const map = new Map<string, iCreneau[]>();
        creneaux.data?.forEach((c) => map.set(c.date, [...(map.get(c.date) ?? []), c]));
        return map;
    }, [creneaux.data]);

    const changeMonth = (delta: number) => setMonth((m) => new Date(m.getFullYear(), m.getMonth() + delta, 1));
    const goToday = () => {
        const now = new Date();
        setMonth(new Date(now.getFullYear(), now.getMonth(), 1));
        setSelectedDay(today());
    };
    const selectDay = (day: string) => {
        setSelectedDay(day);
        const date = parseISODate(day);
        if (date.getMonth() !== month.getMonth())
            setMonth(new Date(date.getFullYear(), date.getMonth(), 1));
    };

    const monthLabel = month.toLocaleDateString("fr-FR", {month: "long", year: "numeric"});

    return (<div className="grid lg:grid-cols-[1fr_22rem] gap-6 lg:gap-8 items-start">
        <section>
            <div className="flex flex-wrap items-center gap-3 mb-5">
                <h1 className="capitalize mr-auto">{monthLabel}</h1>
                {creneaux.isFetching && <Spinner className="size-6 border-2"/>}
                <div className="flex items-center gap-1">
                    <Button variant="outline" size="sm" onClick={() => changeMonth(-1)} aria-label="Mois précédent">←</Button>
                    <Button variant="outline" size="sm" onClick={goToday}>Aujourd&apos;hui</Button>
                    <Button variant="outline" size="sm" onClick={() => changeMonth(1)} aria-label="Mois suivant">→</Button>
                </div>
                <Button onClick={() => setNewReservationDate(selectedDay)}>+ Réservation</Button>
            </div>

            {creneaux.isError && <ErrorMessage>{creneaux.error.message}</ErrorMessage>}

            <div className="card overflow-hidden">
                <div className="grid grid-cols-7 border-b border-bbeige">
                    {WEEK_DAYS.map((d) => <div key={d} className="py-2 text-center text-sm font-semibold text-light-beige">{d}</div>)}
                </div>
                <div className="grid grid-cols-7">
                    {days.map((day, i) => (
                        <DayCell key={day} day={day} creneaux={byDay.get(day) ?? []} lastColumn={i % 7 === 6}
                                 outside={parseISODate(day).getMonth() !== month.getMonth()}
                                 selected={day === selectedDay} isToday={day === today()}
                                 onSelect={() => selectDay(day)}/>
                    ))}
                </div>
            </div>
        </section>

        <DayPanel day={selectedDay} creneaux={byDay.get(selectedDay) ?? []} loading={creneaux.isLoading}
                  onNewReservation={() => setNewReservationDate(selectedDay)}/>

        {newReservationDate !== undefined && (
            <ReservationModal initial={{date: newReservationDate}} onClose={() => setNewReservationDate(undefined)}/>
        )}
    </div>);
}

function DayCell({day, creneaux, outside, selected, isToday, lastColumn, onSelect}: {
    day: string, creneaux: iCreneau[], outside: boolean, selected: boolean, isToday: boolean, lastColumn: boolean, onSelect: () => void
}) {
    return (<button onClick={onSelect}
                    className={`relative min-h-16 sm:min-h-28 p-1 sm:p-2 text-left align-top border-b border-bbeige transition-colors ${lastColumn ? "" : "border-r"}
                        ${selected ? "bg-orange/15" : "hover:bg-beige/5"} ${outside ? "opacity-40" : ""}`}>
        <span className={`inline-flex size-7 items-center justify-center rounded-full text-sm font-semibold ${isToday ? "bg-orange text-brown" : ""}`}>
            {parseISODate(day).getDate()}
        </span>
        {/* Mobile: dots, desktop: one line per creneau */}
        <div className="flex flex-wrap gap-1 mt-1 sm:hidden">
            {creneaux.map((c) => <span key={c.id} className={`size-2 rounded-full ${c.places_reservees >= c.sortie.max_participants ? "bg-light-red" : "bg-orange"}`}/>)}
        </div>
        <div className="hidden sm:flex flex-col gap-1 mt-1">
            {creneaux.slice(0, 3).map((c) => (
                <span key={c.id} className={`truncate rounded-md px-1.5 py-0.5 text-xs font-semibold ${c.places_reservees >= c.sortie.max_participants ? "bg-light-red text-brown" : "bg-orange/90 text-brown"}`}>
                    {formatTime(c.start_time)} {c.sortie.title}
                </span>
            ))}
            {creneaux.length > 3 && <span className="text-xs text-light-beige px-1.5">+{creneaux.length - 3} autre{creneaux.length > 4 ? "s" : ""}</span>}
        </div>
    </button>);
}

function DayPanel({day, creneaux, loading, onNewReservation}: {day: string, creneaux: iCreneau[], loading: boolean, onNewReservation: () => void}) {
    return (<aside className="card p-5 lg:sticky lg:top-24">
        <h2 className="text-2xl first-letter:uppercase mb-4">{formatLongDate(day)}</h2>
        {loading ? <Spinner className="mx-auto"/> : creneaux.length === 0 ? <Empty>Aucune sortie ce jour-là.</Empty> : (
            <ul className="flex flex-col gap-3">
                {creneaux.map((c) => (
                    <li key={c.id}>
                        <Link href={`/creneaux/${c.id}`} className="block rounded-2xl bg-black/25 border border-transparent hover:border-orange p-4 transition-colors">
                            <div className="flex items-start justify-between gap-3">
                                <div>
                                    <p className="text-orange font-semibold">{formatTime(c.start_time)}</p>
                                    <p className="font-semibold leading-snug">{c.sortie.title}</p>
                                </div>
                                <PlacesBadge taken={c.places_reservees} max={c.sortie.max_participants}/>
                            </div>
                            <ul className="mt-2 text-sm text-light-beige">
                                {c.reservations.map((r) => (
                                    <li key={r.id} className="flex justify-between gap-2">
                                        <span className="truncate">{r.contact_name || r.phone}</span>
                                        <span className="shrink-0">{r.nb_personnes} pers.{r.participants.length < r.nb_personnes && <span className="text-orange" title="Tailles à compléter"> •</span>}</span>
                                    </li>
                                ))}
                            </ul>
                        </Link>
                    </li>
                ))}
            </ul>
        )}
        <Button variant="outline" className="w-full mt-4" onClick={onNewReservation}>+ Réservation ce jour</Button>
    </aside>);
}
