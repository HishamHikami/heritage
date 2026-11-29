import * as Linking from 'expo-linking';
import { Redirect } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import MapView, { PROVIDER_GOOGLE } from 'react-native-maps';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAuth } from '@/lib/auth';
import { desertMapStyle } from '@/lib/mapStyle';
import { colors, RIYADH_OLD_CITY } from '@/lib/theme';
import { usePlayerLocation } from '@/lib/usePlayerLocation';

export default function MapScreen() {
  const { user, signOut } = useAuth();
  const loc = usePlayerLocation();
  const mapRef = useRef<MapView>(null);
  const [followPlayer, setFollowPlayer] = useState(true);

  const position = loc.status === 'tracking' ? loc.location : null;

  // Keep the camera on the player until they pan away; the button re-centres.
  useEffect(() => {
    if (position && followPlayer) {
      mapRef.current?.animateCamera(
        { center: { latitude: position.latitude, longitude: position.longitude }, zoom: 17 },
        { duration: 600 },
      );
    }
  }, [position?.latitude, position?.longitude, followPlayer]);

  if (!user) return <Redirect href="/login" />;

  return (
    <View style={styles.screen}>
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        provider={PROVIDER_GOOGLE}
        customMapStyle={desertMapStyle}
        initialRegion={RIYADH_OLD_CITY}
        showsUserLocation
        showsMyLocationButton={false}
        showsCompass={false}
        toolbarEnabled={false}
        onPanDrag={() => setFollowPlayer(false)}
      />

      <SafeAreaView edges={['top']} style={styles.topBar} pointerEvents="box-none">
        <View style={styles.card}>
          <Text style={styles.hello}>Marhaba, {user.display_name}</Text>
          <Text style={styles.status}>{statusLine(loc)}</Text>
        </View>
        <Pressable style={styles.smallButton} onPress={signOut} hitSlop={8}>
          <Text style={styles.smallButtonText}>Log out</Text>
        </Pressable>
      </SafeAreaView>

      {loc.status === 'denied' && (
        <View style={styles.banner}>
          <Text style={styles.bannerText}>Location is off. The game needs it to show where you are.</Text>
          <Pressable onPress={() => Linking.openSettings()}>
            <Text style={styles.bannerLink}>Open settings</Text>
          </Pressable>
        </View>
      )}

      {position && !followPlayer && (
        <Pressable style={styles.recenter} onPress={() => setFollowPlayer(true)}>
          <Text style={styles.recenterText}>◎  Centre on me</Text>
        </Pressable>
      )}
    </View>
  );
}

function statusLine(loc: ReturnType<typeof usePlayerLocation>): string {
  switch (loc.status) {
    case 'requesting':
      return 'Asking for location…';
    case 'denied':
      return 'Location permission denied';
    case 'error':
      return `Location error: ${loc.message}`;
    case 'tracking': {
      if (!loc.location) return 'Finding you…';
      const acc = loc.location.accuracy != null ? `±${Math.round(loc.location.accuracy)} m` : '';
      const kmh = loc.location.speed != null ? ` · ${Math.round(loc.location.speed * 3.6)} km/h` : '';
      return `${loc.location.latitude.toFixed(5)}, ${loc.location.longitude.toFixed(5)} ${acc}${kmh}`;
    }
  }
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.sand },
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  card: {
    flex: 1,
    backgroundColor: colors.white,
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: colors.dune,
  },
  hello: { fontSize: 16, fontWeight: '700', color: colors.ink },
  status: { fontSize: 12, color: colors.inkSoft, marginTop: 2, fontVariant: ['tabular-nums'] },
  smallButton: {
    backgroundColor: colors.white,
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: colors.dune,
  },
  smallButtonText: { color: colors.mudbrick, fontWeight: '600' },
  banner: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 40,
    backgroundColor: colors.ink,
    borderRadius: 14,
    padding: 16,
    gap: 8,
  },
  bannerText: { color: colors.white, fontSize: 15 },
  bannerLink: { color: colors.dune, fontWeight: '700' },
  recenter: {
    position: 'absolute',
    alignSelf: 'center',
    bottom: 40,
    backgroundColor: colors.clay,
    borderRadius: 24,
    paddingVertical: 12,
    paddingHorizontal: 20,
  },
  recenterText: { color: colors.white, fontWeight: '700', fontSize: 15 },
});
