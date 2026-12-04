import useApiQuery from "@/hooks/useApiQuery";
import apiClient from "@/services/apiClient";
import {iArticle, iArticleDetail, iPage, iPartenaireCat, iPhotos, iPresentation, iPublicReservation, iQuestionCat, iSortieCat, iSouvenirs} from "@/types/api";


export function useSorties() {
    return useApiQuery(
        ["sorties"],
        () => apiClient<iSortieCat[]>("sorties/"),
    );
}


export function useQuestions() {
    return useApiQuery(
        ["questions"],
        () => apiClient<iQuestionCat[]>("questions/"),
    );
}


export function usePartenaires() {
    return useApiQuery(
        ["partenaires"],
        () => apiClient<iPartenaireCat[]>("partenaires/"),
    );
}


export function usePhotos() {
    return useApiQuery(
        ["photos"],
        () => apiClient<iPhotos[]>("photos/"),
    );
}


export function usePresentation() {
    return useApiQuery(
        ["presentation"],
        () => apiClient<iPresentation[]>("presentation/"),
    );
}

export function useArticles() {
    return useApiQuery(
        ["articles"],
        () => apiClient<iArticle[]>("articles/"),
    );
}


export function useArticle(slug: string) {
    return useApiQuery(
        ["articles", slug],
        () => apiClient<iArticleDetail>(`articles/${slug}/`),
        !!slug,
    );
}

export function usePage(slug: string) {
    return useApiQuery(
        ["pages", slug],
        () => apiClient<iPage>(`pages/${slug}/`),
        !!slug,
    );
}

// Pages reachable only with the secret link sent to the clients
export function useSouvenirs(token: string) {
    return useApiQuery(
        ["souvenirs", token],
        () => apiClient<iSouvenirs>(`souvenirs/${token}/`),
        !!token,
    );
}

export function usePublicReservation(token: string) {
    return useApiQuery(
        ["reservation", token],
        () => apiClient<iPublicReservation>(`reservation/${token}/`),
        !!token,
    );
}
