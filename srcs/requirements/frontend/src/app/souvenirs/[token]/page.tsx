import type {Metadata} from 'next';
import Souvenirs from './Souvenirs';

// Private page: only reachable with the link sent to the participants
export const metadata: Metadata = {
    title: 'Les photos de votre sortie - Anima Terra : Spéléologie dans les Hautes-Alpes',
    robots: {index: false, follow: false},
};

export default function Page() {
    return <Souvenirs/>;
}
