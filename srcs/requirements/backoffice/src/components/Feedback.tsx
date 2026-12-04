import {ReactNode} from "react";

export function Spinner({className = ""}: {className?: string}) {
    return <div className={`size-10 rounded-full border-4 border-bbeige border-t-orange animate-spin ${className}`}/>;
}

export function Loading() {
    return <div className="py-20 flex justify-center"><Spinner/></div>;
}

export function ErrorMessage({children}: {children: ReactNode}) {
    return <p className="text-light-red font-medium">{children}</p>;
}

export function Empty({children}: {children: ReactNode}) {
    return <p className="py-6 text-center italic text-light-beige">{children}</p>;
}

/** Number of places taken: orange when almost full, red when full. */
export function PlacesBadge({taken, max}: {taken: number, max: number}) {
    const color = taken >= max ? "bg-light-red text-brown" : taken >= max * 0.75 ? "bg-orange text-brown" : "bg-beige/15 text-beige";
    return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-sm font-semibold whitespace-nowrap ${color}`}>{taken}/{max} pers.</span>;
}
