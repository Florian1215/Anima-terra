import Image from "next/image";
import Link from "next/link";
import {ReactNode} from "react";

interface iHeroProps {
    title: string
    image?: string
    imagePosition?: string
    back?: {label: string, href: string}
    children?: ReactNode
}

export default function Hero({title, image, imagePosition="object-center", back, children}: iHeroProps) {
    return (<section className="relative h-112 md:h-140 flex items-end overflow-hidden bg-black">
        {image && <Image className={"object-cover " + imagePosition} src={image} alt="" fill sizes="100vw" preload/>}
        <div className="absolute inset-x-0 bottom-0 h-3/5 bg-linear-to-t from-brown via-brown/70 to-transparent"/>
        {back && <Link href={back.href} className="absolute z-10 top-5 left-16 lg:left-20 rounded-full bg-black-image px-4 py-2 text-sm font-semibold text-beige hover:text-orange transition-colors duration-150">← {back.label}</Link>}
        <div className="relative container mx-auto px-5 pb-8 lg:pb-12 text-center text-beige [text-shadow:0_1px_10px_rgb(32_27_22/0.85)]">
            <h1 className="mb-3">{title}</h1>
            {children}
        </div>
    </section>);
}
