import {useMutation, useQuery, useQueryClient} from "@tanstack/react-query";
import apiClient from "@/services/apiClient";
import {iCreneau, iCreneauDetail, iFacture, iFactureWithReservation, iMe, iParticipant, iPhoto, iReservation, iReservationForm, iReservationWithCreneau, iSortie} from "@/types/api";

// Every change can affect the calendar, a creneau page and the invoices: refresh all of them
function useInvalidateAll() {
    const queryClient = useQueryClient();
    return () => queryClient.invalidateQueries({predicate: (query) => query.queryKey[0] !== "me" && query.queryKey[0] !== "sorties"});
}

export function useMe(enabled = true) {
    return useQuery({queryKey: ["me"], queryFn: () => apiClient<iMe>("me/"), enabled, retry: false});
}

export function useSorties() {
    return useQuery({queryKey: ["sorties"], queryFn: () => apiClient<iSortie[]>("sorties/")});
}

export function useCreneaux(start: string, end: string) {
    return useQuery({queryKey: ["creneaux", start, end], queryFn: () => apiClient<iCreneau[]>(`creneaux/?start=${start}&end=${end}`), enabled: !!start && !!end});
}

export function useCreneau(id: number) {
    return useQuery({queryKey: ["creneau", id], queryFn: () => apiClient<iCreneauDetail>(`creneaux/${id}/`), enabled: !!id});
}

export function useCreateReservation() {
    const invalidate = useInvalidateAll();
    return useMutation({
        mutationFn: (data: iReservationForm) => apiClient<iReservation>("reservations/", {method: "POST", body: data}),
        onSuccess: invalidate,
    });
}

export function useUpdateReservation() {
    const invalidate = useInvalidateAll();
    return useMutation({
        mutationFn: ({id, ...data}: Partial<iReservation> & {id: number}) => apiClient<iReservation>(`reservations/${id}/`, {method: "PATCH", body: data}),
        onSuccess: invalidate,
    });
}

export function useDeleteReservation() {
    const invalidate = useInvalidateAll();
    return useMutation({
        mutationFn: (id: number) => apiClient<null>(`reservations/${id}/`, {method: "DELETE"}),
        onSuccess: invalidate,
    });
}

export function useSaveParticipants() {
    const invalidate = useInvalidateAll();
    return useMutation({
        mutationFn: ({id, participants}: {id: number, participants: iParticipant[]}) =>
            apiClient<iReservation>(`reservations/${id}/participants/`, {method: "PUT", body: {participants}}),
        onSuccess: invalidate,
    });
}

export function useUploadPhotos(creneauId: number) {
    const invalidate = useInvalidateAll();
    return useMutation({
        mutationFn: (files: File[]) => {
            const body = new FormData();
            files.forEach((file) => body.append("images", file));
            return apiClient<iPhoto[]>(`creneaux/${creneauId}/photos/`, {method: "POST", body});
        },
        onSuccess: invalidate,
    });
}

export function useDeletePhoto() {
    const invalidate = useInvalidateAll();
    return useMutation({
        mutationFn: (id: number) => apiClient<null>(`photos/${id}/`, {method: "DELETE"}),
        onSuccess: invalidate,
    });
}

export function useReservationsAFacturer() {
    return useQuery({queryKey: ["a-facturer"], queryFn: () => apiClient<iReservationWithCreneau[]>("reservations/a-facturer/")});
}

export function useFactures() {
    return useQuery({queryKey: ["factures"], queryFn: () => apiClient<iFactureWithReservation[]>("factures/")});
}

export function useCreateFacture() {
    const invalidate = useInvalidateAll();
    return useMutation({
        mutationFn: (reservationId: number) => apiClient<iFacture>(`reservations/${reservationId}/facture/`, {method: "POST"}),
        onSuccess: invalidate,
    });
}
