import type {Metadata} from 'next';
import Participants from './Participants';

// Private page: only reachable with the link sent to the client after the booking
export const metadata: Metadata = {
    title: 'Votre réservation - Anima Terra : Spéléologie dans les Hautes-Alpes',
    robots: {index: false, follow: false},
};

export default function Page() {
    return <Participants/>;
}
