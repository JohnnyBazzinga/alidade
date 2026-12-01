// The root of the page (design §9, §10; Req 13.1): the phone's own App, or the Simulation shell.
// The page starts in Simulation mode when the browser has no orientation event, and offers the
// simulation on a visible control when it has.

import type { TapGuard } from '@alidade/ui';
import { useState } from 'react';
import { App } from '../App';
import type { NoniusEnvironment, NoniusMode } from './environment';
import { ModeControl } from './ModeControl';
import { SimulationShell, type SimulationShellProps } from './simulation/SimulationShell';
import { createNoniusStore } from './store';
import { simulatorRequested } from '../math/start-mode';

export interface RootProps {
  readonly startMode: NoniusMode;
  /** From Sensors' `browserEnvironment()`: the mode control is shown only then (Req 13.1). */
  readonly hasDeviceOrientation: boolean;
  /** The environment of the phone itself; its store is made when the page enters device mode. */
  readonly deviceEnvironment: NoniusEnvironment;
  readonly simulation: Omit<SimulationShellProps, 'hasDeviceOrientation' | 'onModeChange'>;
  /** Ignores the tap that follows a change of view by a moment, in both modes (Req 4.18). */
  readonly tapGuard?: TapGuard;
}

/**
 * Simulation mode without the browser's orientation event (a feature test made by the caller), and
 * whenever the address asks for it with `?mode=simulator` (Req 13.1 as amended 2026-12-01): a
 * laptop has the event and no sensor.
 */
export function initialMode(input: {
  readonly hasDeviceOrientation: boolean;
  readonly address: string;
}): NoniusMode {
  return input.hasDeviceOrientation && !simulatorRequested(input.address) ? 'device' : 'simulation';
}

function DevicePage(props: {
  readonly environment: NoniusEnvironment;
  readonly hasDeviceOrientation: boolean;
  readonly onModeChange: (mode: NoniusMode) => void;
  readonly tapGuard: TapGuard | undefined;
}) {
  const [store] = useState(() => createNoniusStore(props.environment));
  return (
    <App
      environment={props.environment}
      store={store}
      {...(props.hasDeviceOrientation
        ? { modeControl: <ModeControl mode="device" onModeChange={props.onModeChange} /> }
        : {})}
      {...(props.tapGuard === undefined ? {} : { tapGuard: props.tapGuard })}
    />
  );
}

export function Root({
  startMode,
  hasDeviceOrientation,
  deviceEnvironment,
  simulation,
  tapGuard,
}: RootProps) {
  const [mode, setMode] = useState<NoniusMode>(startMode);
  return mode === 'device' ? (
    <DevicePage
      environment={deviceEnvironment}
      hasDeviceOrientation={hasDeviceOrientation}
      onModeChange={setMode}
      tapGuard={tapGuard}
    />
  ) : (
    <SimulationShell
      {...simulation}
      {...(tapGuard === undefined ? {} : { tapGuard })}
      hasDeviceOrientation={hasDeviceOrientation}
      onModeChange={setMode}
    />
  );
}
