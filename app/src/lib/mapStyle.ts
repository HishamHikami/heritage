import type { MapStyleElement } from 'react-native-maps';

// Warm, desert-toned Google Maps style: sandy land, terracotta roads,
// muted greens, hidden business POIs so heritage spots stand out.
export const desertMapStyle: MapStyleElement[] = [
  { elementType: 'geometry', stylers: [{ color: '#f1e3c8' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#6e5844' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#f8efdf' }] },
  { featureType: 'administrative', elementType: 'geometry.stroke', stylers: [{ color: '#c9a77a' }] },
  { featureType: 'administrative.neighborhood', elementType: 'labels.text.fill', stylers: [{ color: '#8a6a4a' }] },
  { featureType: 'landscape.man_made', elementType: 'geometry', stylers: [{ color: '#ead6b4' }] },
  { featureType: 'landscape.natural', elementType: 'geometry', stylers: [{ color: '#efdcbc' }] },
  { featureType: 'poi', elementType: 'geometry', stylers: [{ color: '#e6cfa6' }] },
  { featureType: 'poi.business', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi', elementType: 'labels.icon', stylers: [{ saturation: -60 }, { lightness: 10 }] },
  { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: '#c9d1a0' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#fbf3e4' }] },
  { featureType: 'road', elementType: 'geometry.stroke', stylers: [{ color: '#e2c79c' }] },
  { featureType: 'road.arterial', elementType: 'geometry', stylers: [{ color: '#f6e2c0' }] },
  { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#e3b27a' }] },
  { featureType: 'road.highway', elementType: 'geometry.stroke', stylers: [{ color: '#c9864a' }] },
  { featureType: 'road', elementType: 'labels.icon', stylers: [{ visibility: 'off' }] },
  { featureType: 'transit', stylers: [{ visibility: 'off' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#a9c6c0' }] },
  { featureType: 'water', elementType: 'labels.text.fill', stylers: [{ color: '#5d7f78' }] },
];
