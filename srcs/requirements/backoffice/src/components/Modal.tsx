"use client";

import {ReactNode, useEffect} from "react";

export default function Modal({title, onClose, children, wide}: {title: string, onClose: () => void, children: ReactNode, wide?: boolean}) {
    useEffect(() => {
        const onKeyDown = (e: KeyboardEvent) => e.key === "Escape" && onClose();
        window.addEventListener("keydown", onKeyDown);
        document.body.style.overflow = "hidden";
        return () => {
            window.removeEventListener("keydown", onKeyDown);
            document.body.style.overflow = "";
        };
    }, [onClose]);

    return (<div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-6" onMouseDown={onClose}>
        <div role="dialog" aria-modal="true" aria-label={title} onMouseDown={(e) => e.stopPropagation()}
             className={`animate-rise w-full ${wide ? "sm:max-w-4xl" : "sm:max-w-xl"} max-h-[92vh] overflow-y-auto bg-brown border border-bbeige rounded-t-3xl sm:rounded-3xl p-6 sm:p-8`}>
            <div className="flex items-start justify-between gap-4 mb-6">
                <h2 className="text-2xl md:text-3xl">{title}</h2>
                <button onClick={onClose} aria-label="Fermer" className="text-3xl leading-none text-beige hover:text-orange transition-colors">×</button>
            </div>
            {children}
        </div>
    </div>);
}
