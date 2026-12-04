import {getAccessToken, logout, refreshAccessToken} from "@/services/auth";

type ApiOptions = Omit<RequestInit, "body"> & {body?: unknown};

export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? (process.env.NODE_ENV === "development" ? "http://localhost:8459/api/" : "/api/");

/** Calls the private API (`api/backoffice/...`) with the user's token, refreshing it once if it expired. */
export default async function apiClient<T>(endpoint: string, options: ApiOptions = {}, retry = true): Promise<T> {
    const isFormData = options.body instanceof FormData;
    const token = getAccessToken();
    const response = await fetch(`${API_URL}backoffice/${endpoint}`, {
        ...options,
        headers: {
            ...(!isFormData && {"Content-Type": "application/json"}),
            ...(token && {Authorization: `Bearer ${token}`}),
        },
        body: isFormData ? options.body as FormData : options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });

    if (response.status === 401) {
        const newToken = retry ? await refreshAccessToken() : null;
        if (newToken)
            return apiClient<T>(endpoint, options, false);
        logout();
    }

    const data = await response.json().catch(() => null);
    if (!response.ok)
        throw new ApiError(response.status, data);
    return data;
}

export class ApiError extends Error {
    status: number;
    data?: Record<string, string[] | string>;

    constructor(status: number, data?: Record<string, string[] | string>) {
        super(errorMessage(status, data));
        this.name = "ApiError";
        this.status = status;
        this.data = data;
    }
}

function errorMessage(status: number, data?: Record<string, string[] | string>) {
    if (data?.detail)
        return String(data.detail);
    const first = data && Object.values(data)[0];
    if (first)
        return Array.isArray(first) ? String(first[0]) : String(first);
    if (status === 403)
        return "Vous n'avez pas accès à cet espace.";
    if (status === 404)
        return "Élément introuvable.";
    return "Une erreur est survenue, veuillez réessayer.";
}

/** Field errors of a 400 response, as {field: "first message"}. */
export function fieldErrors(error: unknown): Record<string, string> {
    if (!(error instanceof ApiError) || error.status !== 400 || !error.data)
        return {};
    return Object.fromEntries(Object.entries(error.data).map(([field, messages]) => [field, Array.isArray(messages) ? String(messages[0]) : String(messages)]));
}
