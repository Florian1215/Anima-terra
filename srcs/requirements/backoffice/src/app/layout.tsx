import type {Metadata} from "next";
import {ReactNode} from "react";
import "./globals.css";
import QueryProviders from "@/hooks/providers";

export const metadata: Metadata = {
    title: "Anima Terra - Espace guide",
    description: "Gestion des réservations, des factures et des photos des sorties Anima Terra.",
    robots: {index: false, follow: false},
};

export default function RootLayout({children}: {children: ReactNode}) {
    return (<html lang="fr">
        <body>
            <QueryProviders>{children}</QueryProviders>
        </body>
    </html>);
}
