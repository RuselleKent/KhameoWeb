// Picks a page by your role in the group.

import { useOutletContext } from 'react-router-dom';

/**
 * Shows a different page on the same route for each role in the group.
 * A role with no page of its own gets the `host` page.
 *
 * <RoleSwitch host={<GroupUnits />} cohost={<CoHostUnits />} />
 */
export default function RoleSwitch({ host, cohost, coach, member, unitMember, publicHost, publicCohost, publicCoach }) {
    const { group } = useOutletContext();
    const pages = { host, cohost, coach, member, unitMember, publicHost, publicCohost, publicCoach };

    return pages[group.role] ?? host;
}