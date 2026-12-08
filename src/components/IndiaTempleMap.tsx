import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import type { Temple, TempleCategory } from '../types/temples';

interface IndiaTempleMapProps {
  temples: Temple[];
  selectedTemple: Temple | null;
  onSelectTemple: (temple: Temple) => void;
  pickMode?: boolean;
  pickedCoords?: { lat: number; lng: number } | null;
  onPickCoords?: (coords: { lat: number; lng: number }) => void;
}

const PIN_HEX: Record<TempleCategory, string> = {
  char_dham: '#f59e0b',
  chota_char_dham: '#eab308',
  jyotirlinga: '#e11d48',
  shakti_peetha: '#9333ea',
  sapta_puri: '#06b6d4',
  famous: '#059669',
};

function getPrimaryCategory(categories: TempleCategory[]): TempleCategory {
  if (categories.includes('char_dham')) return 'char_dham';
  if (categories.includes('jyotirlinga')) return 'jyotirlinga';
  if (categories.includes('shakti_peetha')) return 'shakti_peetha';
  if (categories.includes('chota_char_dham')) return 'chota_char_dham';
  if (categories.includes('sapta_puri')) return 'sapta_puri';
  return 'famous';
}

export const IndiaTempleMap: React.FC<IndiaTempleMapProps> = ({
  temples,
  selectedTemple,
  onSelectTemple,
  pickMode = false,
  pickedCoords,
  onPickCoords,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const pickMarkerRef = useRef<L.CircleMarker | null>(null);
  const pickModeRef = useRef(pickMode);
  const onPickCoordsRef = useRef(onPickCoords);

  pickModeRef.current = pickMode;
  onPickCoordsRef.current = onPickCoords;

  // Initialize map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [22.5937, 78.9629],
      zoom: 5,
    });

    const maptilerKey = import.meta.env.VITE_MAPTILER_KEY as string | undefined;
    const tileUrl = maptilerKey
      ? `https://api.maptiler.com/maps/streets-v2-dark/256/{z}/{x}/{y}.png?key=${maptilerKey}`
      : 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png';

    L.tileLayer(tileUrl, {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(map);

    // Optional Survey-of-India GeoJSON boundary if present in public/data/
    fetch('/data/india-composite.geojson')
      .then((res) => (res.ok ? res.json() : null))
      .then((geojson) => {
        if (geojson && mapRef.current) {
          L.geoJSON(geojson, {
            style: { color: '#f59e0b', weight: 1.5, fillOpacity: 0.03 },
          }).addTo(mapRef.current);
        }
      })
      .catch(() => {
        // Ignore if file is not placed yet
      });

    map.on('click', (e: L.LeafletMouseEvent) => {
      if (pickModeRef.current && onPickCoordsRef.current) {
        onPickCoordsRef.current({
          lat: Number(e.latlng.lat.toFixed(5)),
          lng: Number(e.latlng.lng.toFixed(5)),
        });
      }
    });

    markersLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      markersLayerRef.current = null;
    };
  }, []);

  // Update cursor when pickMode changes
  useEffect(() => {
    if (!containerRef.current) return;
    containerRef.current.style.cursor = pickMode ? 'crosshair' : 'grab';
  }, [pickMode]);

  // Render temple pins
  useEffect(() => {
    const layer = markersLayerRef.current;
    if (!layer) return;
    layer.clearLayers();

    temples.forEach((temple) => {
      const color = PIN_HEX[getPrimaryCategory(temple.categories)];
      const isSelected = selectedTemple?.id === temple.id;

      const marker = L.circleMarker([temple.latitude, temple.longitude], {
        radius: isSelected ? 11 : 8,
        fillColor: color,
        color: isSelected ? '#ffffff' : '#0f172a',
        weight: isSelected ? 3 : 2,
        opacity: 1,
        fillOpacity: 0.95,
      });

      marker.bindTooltip(`${temple.name} (${temple.city}, ${temple.state})`);
      marker.on('click', () => onSelectTemple(temple));
      marker.addTo(layer);
    });
  }, [temples, selectedTemple, onSelectTemple]);

  // Render picked coordinates pin
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (pickMarkerRef.current) {
      pickMarkerRef.current.remove();
      pickMarkerRef.current = null;
    }

    if (pickedCoords) {
      pickMarkerRef.current = L.circleMarker([pickedCoords.lat, pickedCoords.lng], {
        radius: 10,
        fillColor: '#facc15',
        color: '#ffffff',
        weight: 3,
        fillOpacity: 1,
      })
        .bindTooltip(`New Pin: ${pickedCoords.lat}, ${pickedCoords.lng}`)
        .addTo(map);
    }
  }, [pickedCoords]);

  return (
    <div className="relative w-full h-full">
      {pickMode && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-[500] bg-amber-500 text-slate-950 font-semibold px-4 py-2 rounded-full shadow-xl text-sm">
          Click anywhere on the map to drop the temple pin
        </div>
      )}
      <div ref={containerRef} className="w-full h-full z-0" />
    </div>
  );
};