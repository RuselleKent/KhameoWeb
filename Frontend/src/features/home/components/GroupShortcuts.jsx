// "Groups easy access": one card per group, each opening that group's dashboard.

import { Link } from 'react-router-dom';
import Button from '../../../components/ui/Button';
import Panel from '../../groups/components/Panel';
import Pill from '../../groups/components/Pill';

// Card tops take turns between these two colours.
const COVERS = ['bg-gradient-to-r from-[#F7C9A4] to-accent', 'bg-gradient-to-r from-brand-soft to-brand-dark'];

/** `groups` comes from getHome(): [{ id, name, privacy, role, member_count }]. */
export default function GroupShortcuts({ groups }) {
    return (
        <Panel
            title="Groups easy access"
            action={
                <Link to="/groups" className="text-xs font-semibold text-brand hover:underline">
                    View all groups
                </Link>
            }
        >
            {groups.length === 0 ? (
                <div className="mt-3 rounded-card border border-dashed border-divider px-4 py-8 text-center">
                    <p className="text-sm font-semibold text-ink">You’re not in any groups yet</p>
                    <p className="mt-1 text-xs text-muted">Join one with an invite code from your Host, or browse groups.</p>
                    <div className="mt-4 flex justify-center gap-2">
                        <Button to="/groups/join" size="sm">
                            Join a group
                        </Button>
                        <Button to="/groups" variant="secondary" size="sm">
                            Browse groups
                        </Button>
                    </div>
                </div>
            ) : (
                <ul className="mt-3 grid grid-cols-2 gap-3">
                    {groups.map((group, index) => (
                        <li key={group.id} className="overflow-hidden rounded-card border border-divider">
                            <div aria-hidden="true" className={`h-16 ${COVERS[index % COVERS.length]}`} />
                            <div className="p-4">
                                <h3 className="text-sm font-semibold text-ink">{group.name}</h3>
                                <div className="mt-2 flex gap-1.5">
                                    <Pill>{group.privacy}</Pill>
                                    <Pill>{group.role}</Pill>
                                </div>
                                <p className="mt-2 text-xs text-muted">
                                    {group.member_count} {group.member_count === 1 ? 'member' : 'members'}
                                </p>
                                <Button to={`/groups/${group.id}`} size="sm" className="mt-4">
                                    Open dashboard
                                </Button>
                            </div>
                        </li>
                    ))}
                </ul>
            )}
        </Panel>
    );
}