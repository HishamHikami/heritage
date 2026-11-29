import * as Location from 'expo-location';
import { useEffect, useState } from 'react';

export type PlayerLocation = {
  latitude: number;
  longitude: number;
  accuracy: number | null;
  /** metres per second, as reported by the device (null if unknown) */
  speed: number | null;
  timestamp: number;
};

type State =
  | { status: 'requesting' }
  | { status: 'denied' }
  | { status: 'error'; message: string }
  | { status: 'tracking'; location: PlayerLocation | null };

/** Foreground GPS tracking. Positions are for display; the server re-checks everything that matters. */
export function usePlayerLocation(): State {
  const [state, setState] = useState<State>({ status: 'requesting' });

  useEffect(() => {
    let sub: Location.LocationSubscription | null = null;
    let cancelled = false;

    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (cancelled) return;
      if (status !== 'granted') {
        setState({ status: 'denied' });
        return;
      }
      setState({ status: 'tracking', location: null });
      try {
        sub = await Location.watchPositionAsync(
          { accuracy: Location.Accuracy.High, distanceInterval: 5, timeInterval: 3000 },
          (loc) => {
            if (cancelled) return;
            setState({
              status: 'tracking',
              location: {
                latitude: loc.coords.latitude,
                longitude: loc.coords.longitude,
                accuracy: loc.coords.accuracy,
                speed: loc.coords.speed != null && loc.coords.speed >= 0 ? loc.coords.speed : null,
                timestamp: loc.timestamp,
              },
            });
          },
          (reason) => !cancelled && setState({ status: 'error', message: String(reason) }),
        );
        if (cancelled) sub.remove();
      } catch (e) {
        if (!cancelled) setState({ status: 'error', message: e instanceof Error ? e.message : String(e) });
      }
    })();

    return () => {
      cancelled = true;
      sub?.remove();
    };
  }, []);

  return state;
}
