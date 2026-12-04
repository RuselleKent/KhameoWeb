// "Invite" on a Unit card: the Unit's own link and code. Members who use it ask to join that Unit.

import CopyField from './CopyField';
import Modal from './Modal';

/** `unit`: { name, code, join_link, status }. */
export default function UnitInviteModal({ unit, onClose }) {
    return (
        <Modal open={Boolean(unit)} onClose={onClose} label="Invite to Unit">
            {unit && (
                <>
                    <h2 className="text-lg text-ink">Invite to {unit.name}</h2>
                    <p className="mt-1 text-xs text-muted">
                        Members who open the link or type the code ask to join this Unit. You approve them on the Unit’s
                        page.
                    </p>
                    {unit.status !== 'active' && (
                        <p className="mt-3 rounded-xl bg-accent-soft px-3 py-2 text-xs text-[#B84A0F]">
                            This Unit is closed, so the code won’t work until you reopen it.
                        </p>
                    )}
                    <p className="mt-4 text-xs font-semibold text-ink">Link</p>
                    <div className="mt-1.5">
                        <CopyField label="Unit link" value={unit.join_link} />
                    </div>
                    <p className="mt-4 text-xs font-semibold text-ink">Code</p>
                    <div className="mt-1.5">
                        <CopyField label="Unit code" value={unit.code} />
                    </div>
                </>
            )}
        </Modal>
    );
}