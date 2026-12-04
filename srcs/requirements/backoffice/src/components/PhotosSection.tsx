"use client";

import {ChangeEvent, DragEvent, useState} from "react";
import Image from "next/image";
import Button, {LinkButton} from "@/components/Button";
import CopyButton from "@/components/CopyButton";
import {Empty, ErrorMessage} from "@/components/Feedback";
import {useDeletePhoto, useUploadPhotos} from "@/services/backoffice.service";
import {photosMessage, smsHref} from "@/lib/messages";
import {iCreneauDetail} from "@/types/api";

// Uploaded by batches so a big import doesn't hit the server's request size limit
const BATCH_SIZE = 5;

export default function PhotosSection({creneau}: {creneau: iCreneauDetail}) {
    const upload = useUploadPhotos(creneau.id);
    const deletePhoto = useDeletePhoto();
    const [progress, setProgress] = useState<{done: number, total: number}>();
    const [dragging, setDragging] = useState(false);
    const [error, setError] = useState<string>();

    const uploadFiles = async (fileList: FileList | null) => {
        const files = [...(fileList ?? [])].filter((f) => f.type.startsWith("image/"));
        if (!files.length)
            return;
        setError(undefined);
        setProgress({done: 0, total: files.length});
        try {
            for (let i = 0; i < files.length; i += BATCH_SIZE) {
                await upload.mutateAsync(files.slice(i, i + BATCH_SIZE));
                setProgress({done: Math.min(i + BATCH_SIZE, files.length), total: files.length});
            }
        } catch (e) {
            setError(e instanceof Error ? e.message : "L'import a échoué.");
        } finally {
            setProgress(undefined);
        }
    };

    const onDrop = (e: DragEvent) => {
        e.preventDefault();
        setDragging(false);
        uploadFiles(e.dataTransfer.files);
    };

    const phones = creneau.reservations.map((r) => r.phone);
    const message = photosMessage(creneau.sortie.title, creneau.photos_url);

    return (<section className="card p-5 sm:p-8 no-print">
        <div className="flex flex-wrap items-center gap-3 mb-5">
            <h2 className="mr-auto">Photos de la sortie</h2>
            {creneau.photos.length > 0 && (<>
                <CopyButton text={creneau.photos_url} label="Copier le lien"/>
                <LinkButton external href={creneau.photos_url} variant="outline" size="sm">Voir la page</LinkButton>
                {phones.length > 0 && <LinkButton external href={smsHref(phones, message)} size="sm">Envoyer le lien par SMS</LinkButton>}
            </>)}
        </div>
        <p className="text-light-beige text-sm mb-5">
            Les photos sont visibles sur une page du site accessible uniquement avec le lien, à partager avec les participants.
        </p>

        <label onDragOver={(e) => {e.preventDefault(); setDragging(true);}} onDragLeave={() => setDragging(false)} onDrop={onDrop}
               className={`flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed p-8 text-center cursor-pointer transition-colors
                   ${dragging ? "border-orange bg-orange/10" : "border-bbeige hover:border-light-beige"}`}>
            <input type="file" accept="image/*" multiple className="sr-only" disabled={!!progress}
                   onChange={(e: ChangeEvent<HTMLInputElement>) => {uploadFiles(e.target.files); e.target.value = "";}}/>
            {progress ? (<>
                <span className="font-semibold">Import en cours... {progress.done}/{progress.total}</span>
                <span className="w-48 h-2 rounded-full bg-black/40 overflow-hidden">
                    <span className="block h-full bg-orange transition-all" style={{width: `${(progress.done / progress.total) * 100}%`}}/>
                </span>
            </>) : (<>
                <span className="font-semibold">Importer des photos</span>
                <span className="text-sm text-light-beige">Cliquez ou glissez-déposez vos photos ici</span>
            </>)}
        </label>
        {error && <div className="mt-3"><ErrorMessage>{error}</ErrorMessage></div>}

        {creneau.photos.length === 0 ? <Empty>Aucune photo pour l&apos;instant.</Empty> : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 mt-5">
                {creneau.photos.map((photo) => (
                    <div key={photo.id} className="group relative aspect-square overflow-hidden rounded-xl bg-black">
                        <Image src={photo.image} alt="" fill sizes="(min-width: 768px) 25vw, 50vw" className="object-cover"/>
                        <Button variant="danger" size="sm" disabled={deletePhoto.isPending}
                                className="absolute top-2 right-2 bg-brown/80 sm:opacity-0 group-hover:opacity-100 focus:opacity-100"
                                onClick={() => confirm("Supprimer cette photo ?") && deletePhoto.mutate(photo.id)}>
                            Supprimer
                        </Button>
                    </div>
                ))}
            </div>
        )}
    </section>);
}
