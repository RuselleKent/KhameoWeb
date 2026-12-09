// History & settings → Group profile for the Primary Host of a private group (/groups/:groupId/settings).
// The same form as a public group's, with the private group's settings menu. The other sections
// (Welcome screen, Access and community, Danger zone, All history) are their own pages in ../private-host.

import PrivateSettingsNav from '../private-host/PrivateSettingsNav';
import PublicHostSettings from '../public-host/PublicHostSettings';

export default function GroupSettings() {
    return <PublicHostSettings nav={<PrivateSettingsNav />} />;
}
