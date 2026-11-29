// FRONTEND ONLY: first tab of a group. No backend calls.

import { useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import CoachReviewQueue from '../coach/CoachReviewQueue';
import MemberActivities from '../member/MemberActivities';
import UnitMemberOverview from '../member/UnitMemberOverview';
import PublicHostOverview from '../public-host/PublicHostOverview';
import CoHostDashboard from './CoHostDashboard';
import GroupDashboard from './GroupDashboard';

// The router's crumb says "Overview"; these roles call their first tab something else.
const FIRST_TAB_CRUMB = { member: 'Activities', coach: 'Review queue' };

/**
 * /groups/:groupId opens a different page for each role:
 * - Primary Host: the Overview dashboard
 * - Co-Host: their own Overview (permissions, their Units)
 * - Coach: the Review queue
 * - Member of a public group: the group's Activities
 * - Member of a private group: their Unit's Overview
 * - Primary Host of a public group: its Overview (slots, join requests, team)
 */
export default function GroupHome() {
    const { group, setPageCrumb } = useOutletContext();
    const role = group.role;

    useEffect(() => {
        const crumb = FIRST_TAB_CRUMB[role];
        if (!crumb) return undefined;
        setPageCrumb(crumb);
        return () => setPageCrumb(null);
    }, [role, setPageCrumb]);

    if (role === 'member') return <MemberActivities />;
    if (role === 'cohost') return <CoHostDashboard />;
    if (role === 'coach') return <CoachReviewQueue />;
    if (role === 'unitMember') return <UnitMemberOverview />;
    if (role === 'publicHost') return <PublicHostOverview />;
    return <GroupDashboard />;
}