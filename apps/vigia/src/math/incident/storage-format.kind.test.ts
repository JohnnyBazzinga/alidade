// The kind of Incident a saved state holds (Req 17.12, 2026-12-02): the device store writes and
// reads device Incidents only, as before; a simulated phone's store writes and reads simulated
// ones only, so that its state can come back after a reload of the Simulator and no simulated
// smoke can reach the phone's own saved state.

import { describe, expect, it } from 'vitest';
import { defaultParameters } from '../parameters';
import {
  canonicalOf,
  INCIDENT_ID,
  SIMULATION_INCIDENT_ID,
} from '../../test-support/incident-fixtures';
import { START_UTC_MS } from '../../test-support/fake-environment';
import type { Incident, VigiaState } from './incident-state';
import { parseStoredState, serialiseState } from './storage-format';

const parameters = defaultParameters();

function stateOf(incidentId: string): VigiaState {
  const { sighting, code } = canonicalOf(1, incidentId, { timeUtcMs: START_UTC_MS - 60_000 });
  const incident: Incident = {
    incidentId,
    createdUtcMs: START_UTC_MS - 120_000,
    creation: 'created',
    formerIds: [],
    entries: [{ sighting, code, hidden: false, shared: [] }],
    conflicts: [],
  };
  return { incidents: [incident], openIncidentId: incidentId };
}

describe('the kind of the saved Incidents', () => {
  it('a simulated state written as `simulation` is read back as `simulation`', () => {
    const text = serialiseState(stateOf(SIMULATION_INCIDENT_ID), START_UTC_MS, 'any');
    const parsed = parseStoredState(text, START_UTC_MS, parameters, 'any');
    expect(parsed.ok && parsed.value.kind === 'loaded' && parsed.value.state.openIncidentId).toBe(
      SIMULATION_INCIDENT_ID,
    );
  });

  it('by default a simulated Incident is not written, as before', () => {
    const text = serialiseState(stateOf(SIMULATION_INCIDENT_ID), START_UTC_MS);
    expect(JSON.parse(text)).toMatchObject({ incidents: [], openIncidentId: null });
  });

  it('a device store does not read a simulated Incident, and a simulated one does not read a device one', () => {
    const simulated = serialiseState(stateOf(SIMULATION_INCIDENT_ID), START_UTC_MS, 'any');
    const device = serialiseState(stateOf(INCIDENT_ID), START_UTC_MS, 'device');
    const asDevice = parseStoredState(simulated, START_UTC_MS, parameters);
    expect(
      asDevice.ok && asDevice.value.kind === 'loaded' && asDevice.value.state.incidents,
    ).toEqual([]);
    const asSimulation = parseStoredState(device, START_UTC_MS, parameters, 'simulation');
    expect(
      asSimulation.ok && asSimulation.value.kind === 'loaded' && asSimulation.value.state.incidents,
    ).toEqual([]);
  });
});
