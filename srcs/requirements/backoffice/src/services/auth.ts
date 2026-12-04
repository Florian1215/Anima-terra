import {API_URL} from "@/services/apiClient";

const ACCESS_KEY = "anima-terra:access";
const REFRESH_KEY = "anima-terra:refresh";
const AUTH_EVENT = "anima-terra:auth";

export function getAccessToken() {
    return localStorage.getItem(ACCESS_KEY);
}

function setTokens(access: string, refresh?: string) {
    localStorage.setItem(ACCESS_KEY, access);
    if (refresh)
        localStorage.setItem(REFRESH_KEY, refresh);
    window.dispatchEvent(new Event(AUTH_EVENT));
}

export function logout() {
    localStorage.removeItem(ACCESS_KEY);
    localStorage.removeItem(REFRESH_KEY);
    window.dispatchEvent(new Event(AUTH_EVENT));
}

/** For useSyncExternalStore: re-renders when the user logs in/out, in this tab or another one. */
export function subscribeAuth(callback: () => void) {
    window.addEventListener(AUTH_EVENT, callback);
    window.addEventListener("storage", callback);
    return () => {
        window.removeEventListener(AUTH_EVENT, callback);
        window.removeEventListener("storage", callback);
    };
}

export async function login(username: string, password: string) {
    const response = await fetch(`${API_URL}backoffice/auth/token/`, {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({username, password}),
    });
    if (!response.ok)
        throw new Error(response.status === 401 ? "Identifiant ou mot de passe incorrect." : "Connexion impossible, veuillez réessayer.");
    const data = await response.json();
    setTokens(data.access, data.refresh);
}

let refreshing: Promise<string | null> | null = null;

/** Gets a new access token; several requests failing at the same time share the same refresh call. */
export function refreshAccessToken(): Promise<string | null> {
    refreshing ??= (async () => {
        const refresh = localStorage.getItem(REFRESH_KEY);
        if (!refresh)
            return null;
        try {
            const response = await fetch(`${API_URL}backoffice/auth/refresh/`, {
                method: "POST",
                headers: {"Content-Type": "application/json"},
                body: JSON.stringify({refresh}),
            });
            if (!response.ok)
                return null;
            const data = await response.json();
            setTokens(data.access, data.refresh);
            return data.access as string;
        } catch {
            return null;
        }
    })().finally(() => {
        refreshing = null;
    });
    return refreshing;
}
