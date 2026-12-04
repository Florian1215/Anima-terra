"use client";

import {ReactNode, useEffect} from "react";
import Image from "next/image";
import Link from "next/link";
import {usePathname, useRouter} from "next/navigation";
import {Loading} from "@/components/Feedback";
import useIsLoggedIn from "@/hooks/useIsLoggedIn";
import {logout} from "@/services/auth";
import {useMe} from "@/services/backoffice.service";

const LINKS = [
    {href: "/", label: "Calendrier"},
    {href: "/factures", label: "Factures"},
];

export default function AppLayout({children}: {children: ReactNode}) {
    const router = useRouter();
    const pathname = usePathname();
    const isLoggedIn = useIsLoggedIn();
    const me = useMe(!!isLoggedIn);

    useEffect(() => {
        if (isLoggedIn === false)
            router.replace("/login");
    }, [isLoggedIn, router]);

    if (!isLoggedIn || me.isLoading)
        return <Loading/>;

    if (me.isError)
        return (<div className="min-h-dvh flex flex-col items-center justify-center gap-4 p-5 text-center">
            <p>{me.error.message}</p>
            <button onClick={logout} className="text-orange font-semibold hover:underline">Se déconnecter</button>
        </div>);

    const isActive = (href: string) => href === "/" ? pathname === "/" || pathname.startsWith("/creneaux") : pathname.startsWith(href);

    return (<>
        <header className="no-print sticky top-0 z-40 bg-brown/90 backdrop-blur-md border-b border-bbeige">
            <div className="max-w-7xl mx-auto h-18 px-3 lg:px-8 flex items-center gap-2 sm:gap-8">
                <Link href="/" className="shrink-0">
                    <Image className="h-9 sm:h-12 w-auto" src="/images/logos/logo-light.png" alt="Anima Terra" width={160} height={48} priority/>
                </Link>
                <nav className="flex gap-1 sm:gap-2">
                    {LINKS.map((link) => (
                        <Link key={link.href} href={link.href}
                              className={`rounded-full px-3 sm:px-4 py-1.5 text-sm sm:text-base font-semibold transition-colors ${isActive(link.href) ? "bg-orange text-brown" : "hover:text-orange"}`}>
                            {link.label}
                        </Link>
                    ))}
                </nav>
                <div className="ml-auto flex items-center gap-4 shrink-0">
                    <span className="hidden md:block text-light-beige text-sm">{me.data?.first_name || me.data?.username}</span>
                    <button onClick={logout} aria-label="Déconnexion" className="text-sm font-semibold hover:text-orange transition-colors"><span className="hidden sm:inline">Déconnexion</span><span className="sm:hidden text-lg">⏻</span></button>
                </div>
            </div>
        </header>
        <main className="max-w-7xl mx-auto px-4 lg:px-8 py-6 md:py-10">{children}</main>
    </>);
}
