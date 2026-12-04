import useApiMutation from "@/hooks/useApiMutation";
import apiClient from "@/services/apiClient";
import {useQueryClient} from "@tanstack/react-query";
import {iParticipant, iPublicReservation} from "@/types/api";

export interface iContactForm {
    nom: string
    email: string
    telephone: string
    raison: string
    message: string
}

export interface iContactResponse {
    message: string
}

export function useContactForm() {
    return useApiMutation((data: iContactForm) =>
        apiClient<iContactResponse>("contact/", {method: "POST", body: JSON.stringify(data)})
    );
}

export function useParticipantsForm(token: string) {
    const queryClient = useQueryClient();
    return useApiMutation(async (participants: iParticipant[]) => {
        const data = await apiClient<iPublicReservation>(`reservation/${token}/`, {method: "PUT", body: JSON.stringify({participants})});
        queryClient.setQueryData(["reservation", token], data);
        return data;
    });
}
