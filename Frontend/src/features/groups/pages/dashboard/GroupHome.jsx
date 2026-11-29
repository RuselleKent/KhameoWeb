// FRONTEND ONLY: first tab of a group. No backend calls.

import { useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import MemberActivities from '../member/MemberActivities';
import GroupDashboard from './GroupDashboard';

/**
 * /groups/:groupId opens a different page for each role:
 * a Host gets the Overview dashboard, a Member gets the group's Activities.
 */
export default function GroupHome() {
    const { group, setPageCrumb } = useOutletContext();
    const isMember = group.role === 'member';

    // The router's crumb says "Overview"; a Member's first tab is "Activities".
    useEffect(() => {
        if (!isMember) return undefined;
        setPageCrumb('Activities');
        return () => setPageCrumb(null);
    }, [isMember, setPageCrumb]);

    return isMember ? <MemberActivities /> : <GroupDashboard />;
}