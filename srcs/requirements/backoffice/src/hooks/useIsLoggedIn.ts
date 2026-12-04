import {useSyncExternalStore} from "react";
import {getAccessToken, subscribeAuth} from "@/services/auth";

/** true/false on the client, null while server rendering (the tokens live in localStorage). */
export default function useIsLoggedIn() {
    return useSyncExternalStore(subscribeAuth, () => !!getAccessToken(), () => null);
}
