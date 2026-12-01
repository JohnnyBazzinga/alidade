// The one confirmation of "Delete this smoke" (Req 4.16, 2026-12-01), shown in place of the control
// that asked for it, as the confirmation of "Delete everything" is: the question is where the eye
// already is.

import { Icon, ROLE_VARS } from '@alidade/ui';
import { InlineIcon } from './cards/parts';
import { LOOK } from './look';

export interface DeleteSmokeDialogProps {
  /** How many sightings the smoke holds: they go with it. */
  readonly sightingCount: number;
  readonly onConfirm: () => void;
  readonly onCancel: () => void;
}

export function DeleteSmokeDialog({ sightingCount, onConfirm, onCancel }: DeleteSmokeDialogProps) {
  const counted = `${sightingCount} ${sightingCount === 1 ? 'sighting' : 'sightings'}`;
  return (
    <div role="group" data-testid="delete-smoke-dialog" style={LOOK.statusCard('danger')}>
      <p style={{ ...LOOK.alertText, color: ROLE_VARS.dangerInk }}>
        <InlineIcon name="danger" colour={ROLE_VARS.dangerIcon} />
        {`Delete this smoke and its ${counted} from this phone? This cannot be undone.`}
      </p>
      <div style={LOOK.controls}>
        <button type="button" onClick={onConfirm} style={LOOK.dangerButton}>
          <Icon name="trash" />
          Delete this smoke
        </button>
        <button type="button" onClick={onCancel} style={LOOK.button}>
          Keep it
        </button>
      </div>
    </div>
  );
}
