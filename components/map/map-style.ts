import type { StyleSpecification } from 'maplibre-gl';

export const ISTANBUL_CENTER: [number, number] = [28.9784, 41.0082];

/**
 * Harita altlığı:
 *  - NEXT_PUBLIC_MAPBOX_TOKEN varsa Mapbox'ın koyu stili,
 *  - yoksa OpenFreeMap'in anahtar gerektirmeyen koyu vektör stili.
 * Her ikisi de kesintiye uğrarsa OpenStreetMap raster döşemelerine düşülür.
 */
export function getMapStyle(): string | StyleSpecification {
  const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
  if (token) {
    return `https://api.mapbox.com/styles/v1/mapbox/dark-v11?access_token=${token}`;
  }
  return 'https://tiles.openfreemap.org/styles/dark';
}

/** Vektör stil yüklenemezse kullanılacak, anahtarsız raster altlık */
export const FALLBACK_STYLE: StyleSpecification = {
  version: 8,
  sources: {
    osm: {
      type: 'raster',
      tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
      tileSize: 256,
      attribution: '© OpenStreetMap katkıcıları',
    },
  },
  layers: [
    { id: 'bg', type: 'background', paint: { 'background-color': '#0b1120' } },
    {
      id: 'osm',
      type: 'raster',
      source: 'osm',
      // Açık renkli döşemeleri koyu arayüze yaklaştır
      paint: {
        'raster-opacity': 0.75,
        'raster-saturation': -0.7,
        'raster-brightness-max': 0.65,
        'raster-contrast': 0.1,
      },
    },
  ],
};
