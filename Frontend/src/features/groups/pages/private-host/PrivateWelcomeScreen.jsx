// Settings / Welcome screen for the Primary Host of a private group (/groups/:groupId/settings/welcome).
// The same editor as a public group's, with the private group's settings menu.

import PublicHostWelcomeScreen from '../public-host/PublicHostWelcomeScreen';
import PrivateSettingsNav from './PrivateSettingsNav';

export default function PrivateWelcomeScreen() {
    return <PublicHostWelcomeScreen nav={<PrivateSettingsNav />} />;
}
