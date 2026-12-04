"use client";

import {FormEvent, useEffect, useState} from "react";
import Image from "next/image";
import {useRouter} from "next/navigation";
import {useQueryClient} from "@tanstack/react-query";
import Button from "@/components/Button";
import {Input} from "@/components/FormField";
import {ErrorMessage} from "@/components/Feedback";
import {login} from "@/services/auth";
import useIsLoggedIn from "@/hooks/useIsLoggedIn";

export default function LoginPage() {
    const router = useRouter();
    const queryClient = useQueryClient();
    const isLoggedIn = useIsLoggedIn();
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState<string>();
    const [pending, setPending] = useState(false);

    useEffect(() => {
        if (isLoggedIn)
            router.replace("/");
    }, [isLoggedIn, router]);

    const submit = async (e: FormEvent) => {
        e.preventDefault();
        setPending(true);
        setError(undefined);
        try {
            await login(username, password);
            queryClient.clear();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Connexion impossible.");
        } finally {
            setPending(false);
        }
    };

    return (<main className="min-h-dvh flex items-center justify-center p-5 bg-[radial-gradient(ellipse_at_top,rgb(233_163_25/0.15),transparent_60%)]">
        <div className="card w-full max-w-md p-8 sm:p-10 animate-rise">
            <Image className="h-16 w-auto mx-auto mb-6" src="/images/logos/logo-light.png" alt="Anima Terra" width={200} height={60} priority/>
            <h1 className="text-3xl text-center mb-1">Espace guide</h1>
            <p className="text-center text-light-beige mb-8">Réservations, factures et photos des sorties</p>
            <form onSubmit={submit} className="flex flex-col gap-4">
                <Input label="Identifiant" name="username" autoComplete="username" required value={username} onChange={(e) => setUsername(e.target.value)}/>
                <Input label="Mot de passe" name="password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)}/>
                {error && <ErrorMessage>{error}</ErrorMessage>}
                <Button type="submit" disabled={pending} className="mt-2">{pending ? "Connexion..." : "Se connecter"}</Button>
            </form>
        </div>
    </main>);
}
