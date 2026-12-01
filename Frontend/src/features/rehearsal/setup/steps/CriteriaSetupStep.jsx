// FRONTEND ONLY: no backend yet. Setup step 2 (/rehearsal/new/setup/criteria): the four pillars and
// custom criteria. It reuses the criteria screen from "Create a group activity" (same weights and rules).

import { useOutletContext } from 'react-router-dom';
import CriteriaStep from '../../../groups/pages/activity/steps/CriteriaStep';

export default function CriteriaSetupStep() {
    const { draft, change } = useOutletContext();
    return <CriteriaStep activity={draft} change={change} />;
}