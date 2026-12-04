"use client";

import {useCallback, useEffect, useState} from "react";
import Image from "next/image";
import {useParams} from "next/navigation";
import Hero from "@/components/Hero";
import SmallText from "@/components/SmallText";
import {SecondaryButton} from "@/components/Buttons";
import {CalendarIcon, ChevronIcon, PinIcon} from "@/components/Icons";
import {useSouvenirs} from "@/services/get.service";

export default function Souvenirs() {
    const {token} = useParams<{token: string}>();
    const {data, isLoading, isError} = useSouvenirs(token);
    const [selectedIndex, setSelectedIndex] = useState<number>();
    const photos = data?.photos ?? [];

    const close = useCallback(() => setSelectedIndex(undefined), []);
    const goPrev = useCallback(() => setSelectedIndex((i) => i === undefined ? i : (i - 1 + photos.length) % photos.length), [photos.length]);
    const goNext = useCallback(() => setSelectedIndex((i) => i === undefined ? i : (i + 1) % photos.length), [photos.length]);

    useEffect(() => {
        if (selectedIndex === undefined)
            return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") close();
            if (e.key === "ArrowLeft") goPrev();
            if (e.key === "ArrowRight") goNext();
        };
        window.addEventListener("keydown", onKeyDown);
        document.body.style.overflow = "hidden";
        return () => {
            window.removeEventListener("keydown", onKeyDown);
            document.body.style.overflow = "";
        };
    }, [selectedIndex, close, goPrev, goNext]);

    if (isLoading)
        return <div className="nav-offset py-32 text-center"><SmallText>Chargement...</SmallText></div>;

    if (isError || !data)
        return (<div className="nav-offset py-32 px-5 text-center">
            <h1 className="mb-4">Page introuvable</h1>
            <p className="mb-8 text-light-beige">Ce lien n&apos;est pas valide. Vérifiez le lien reçu ou contactez-moi.</p>
            <SecondaryButton href="/contact" raison="Demande concernant les photos d’une sortie">Me contacter</SecondaryButton>
        </div>);

    const date = new Date(data.date).toLocaleDateString("fr-FR", {day: "numeric", month: "long", year: "numeric"});
    const selected = selectedIndex !== undefined ? photos[selectedIndex] : undefined;

    return (<div className="nav-offset pb-16">
        <Hero title={data.sortie} image={photos[0]?.image}>
            <p className="text-orange font-semibold mb-2">Les souvenirs de votre sortie</p>
            <div className="flex flex-wrap justify-center gap-x-6 gap-y-1">
                <span className="flex items-center gap-2"><CalendarIcon color="beige"/>{date}</span>
                <span className="flex items-center gap-2"><PinIcon color="beige"/>{data.place}</span>
            </div>
        </Hero>

        {photos.length === 0 ? (
            <div className="py-16 text-center"><SmallText>Les photos arrivent bientôt, revenez un peu plus tard !</SmallText></div>
        ) : (<>
            <SmallText className="text-center py-6">{photos.length} photo{photos.length > 1 ? "s" : ""} · cliquez sur une photo pour l&apos;agrandir puis la télécharger</SmallText>
            <div className="p-1 columns-1 sm:columns-2 lg:columns-3 gap-1">
                {photos.map((photo, index) => (
                    <button key={photo.id} onClick={() => setSelectedIndex(index)} className="relative block w-full mb-1 cursor-pointer">
                        <div className="absolute inset-0 bg-black opacity-0 hover:opacity-40 transition-opacity duration-200"/>
                        <Image className="w-full h-auto" height={500} width={500} src={photo.image} alt={`Photo ${index + 1} de la sortie ${data.sortie}`}/>
                    </button>
                ))}
            </div>
        </>)}

        {selected && (
            <div className="fixed inset-0 z-50 bg-black/95 flex flex-col items-center p-4 sm:p-8" onClick={close}>
                <button onClick={close} aria-label="Fermer" className="absolute top-2 right-2 p-2 sm:top-6 sm:right-6 text-beige text-4xl leading-none hover:text-orange transition-colors duration-200 z-10">×</button>
                {photos.length > 1 && (<>
                    <button onClick={(e) => {e.stopPropagation(); goPrev();}} aria-label="Photo précédente"
                            className="p-4 absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 opacity-90 hover:opacity-100 z-10">
                        <span className="block rotate-180"><ChevronIcon color="beige" size={28}/></span>
                    </button>
                    <button onClick={(e) => {e.stopPropagation(); goNext();}} aria-label="Photo suivante"
                            className="p-4 absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 opacity-90 hover:opacity-100 z-10">
                        <ChevronIcon color="beige" size={28}/>
                    </button>
                </>)}
                <div className="relative w-full flex-1 min-h-0 pointer-events-none">
                    <Image key={selected.id} className="object-contain" src={selected.image} alt="" fill sizes="100vw" quality={90} priority/>
                </div>
                <div className="mt-4 shrink-0 flex items-center gap-6 text-beige" onClick={(e) => e.stopPropagation()}>
                    <span>{selectedIndex! + 1} / {photos.length}</span>
                    {/* Original file, full resolution */}
                    <a href={selected.image} download target="_blank" rel="noopener" className="font-semibold text-orange hover:text-beige transition-colors">Télécharger</a>
                </div>
            </div>
        )}
    </div>);
}
