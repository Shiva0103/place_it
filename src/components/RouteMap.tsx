import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import { generateRoutePoints, calculateDistanceKm, formatDistance, estimateTravelTimeMinutes } from '../utils/distance';
import { Navigation, Store, MapPin, Bike, ExternalLink } from 'lucide-react';

interface RouteMapProps {
  shopName: string;
  shopAddress: string;
  shopCoords: [number, number];
  customerName: string;
  customerAddress: string;
  customerCoords: [number, number];
  deliveryStatus?: string;
  height?: string;
}

export const RouteMap: React.FC<RouteMapProps> = ({
  shopName,
  shopAddress,
  shopCoords,
  customerName,
  customerAddress,
  customerCoords,
  deliveryStatus = 'out_for_delivery',
  height = '320px'
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);

  const distanceKm = calculateDistanceKm(
    shopCoords[0],
    shopCoords[1],
    customerCoords[0],
    customerCoords[1]
  );
  const travelMinutes = estimateTravelTimeMinutes(distanceKm);

  useEffect(() => {
    if (!mapContainerRef.current) return;

    // Clean up existing map instance if any
    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      mapInstanceRef.current = null;
    }

    // Initialize Map
    const map = L.map(mapContainerRef.current, {
      zoomControl: true,
      attributionControl: false
    });
    mapInstanceRef.current = map;

    // Localized Google Maps street layer with clean high-zoom upscaling
    L.tileLayer('https://mt{s}.google.com/vt/lyrs=m&hl=en&gl=IN&x={x}&y={y}&z={z}', {
      subdomains: ['0', '1', '2', '3'],
      maxNativeZoom: 20,
      maxZoom: 22
    }).addTo(map);

    // Custom Shop Pin Icon (Emerald Green)
    const shopIcon = L.divIcon({
      className: 'custom-map-marker',
      html: `
        <div style="background-color: #059669; color: white; width: 38px; height: 38px; border-radius: 50%; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 10px rgba(0,0,0,0.3); border: 3px solid white; transform: translate(-50%, -50%);">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <path d="m2 7 4.41-4.41A2 2 0 0 1 7.83 2h8.34a2 2 0 0 1 1.42.59L22 7"/>
            <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/>
            <path d="M15 22v-4a2 2 0 0 0-2-2h-2a2 2 0 0 0-2 2v4"/>
            <path d="M2 7h20"/>
            <path d="M22 7v3a2 2 0 0 1-2 2v0a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 16 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 12 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 8 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 4 12v0a2 2 0 0 1-2-2V7"/>
          </svg>
        </div>
      `,
      iconSize: [38, 38]
    });

    // Custom Customer Pin Icon (Rose Red)
    const customerIcon = L.divIcon({
      className: 'custom-map-marker',
      html: `
        <div style="background-color: #e11d48; color: white; width: 38px; height: 38px; border-radius: 50%; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 10px rgba(0,0,0,0.3); border: 3px solid white; transform: translate(-50%, -50%);">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/>
            <circle cx="12" cy="10" r="3"/>
          </svg>
        </div>
      `,
      iconSize: [38, 38]
    });

    // Shop Marker
    const shopMarker = L.marker(shopCoords, { icon: shopIcon }).addTo(map);
    shopMarker.bindPopup(`
      <div style="font-family: inherit; min-width: 170px;">
        <span style="background: #dcfce7; color: #166534; font-size: 10px; font-weight: 700; padding: 2px 6px; border-radius: 4px; text-transform: uppercase;">PICKUP STORE</span>
        <h4 style="font-size: 14px; font-weight: 700; margin: 4px 0 2px; color: #0f172a;">${shopName}</h4>
        <p style="font-size: 11px; margin: 0; color: #64748b; line-height: 1.3;">${shopAddress}</p>
      </div>
    `);

    // Customer Marker
    const customerMarker = L.marker(customerCoords, { icon: customerIcon }).addTo(map);
    customerMarker.bindPopup(`
      <div style="font-family: inherit; min-width: 170px;">
        <span style="background: #ffe4e6; color: #9f1239; font-size: 10px; font-weight: 700; padding: 2px 6px; border-radius: 4px; text-transform: uppercase;">DELIVERY DROP</span>
        <h4 style="font-size: 14px; font-weight: 700; margin: 4px 0 2px; color: #0f172a;">${customerName}</h4>
        <p style="font-size: 11px; margin: 0; color: #64748b; line-height: 1.3;">${customerAddress}</p>
      </div>
    `);

    // Generate Route Waypoints and Polyline
    const routePoints = generateRoutePoints(shopCoords, customerCoords);

    // Glowing background route line
    L.polyline(routePoints, {
      color: '#3b82f6',
      weight: 8,
      opacity: 0.35,
      lineCap: 'round',
      lineJoin: 'round'
    }).addTo(map);

    // Main route path line (Dashed or Solid)
    L.polyline(routePoints, {
      color: '#2563eb',
      weight: 4,
      opacity: 0.95,
      dashArray: deliveryStatus === 'delivered' ? undefined : '7, 7',
      lineCap: 'round',
      lineJoin: 'round'
    }).addTo(map);

    // If out for delivery, show Rider location on map (near middle of route)
    if (deliveryStatus === 'out_for_delivery') {
      const midPoint = routePoints[1] || routePoints[0];
      const bikeIcon = L.divIcon({
        className: 'rider-marker',
        html: `
          <div style="background-color: #2563eb; color: white; width: 34px; height: 34px; border-radius: 50%; display: flex; align-items: center; justify-content: center; box-shadow: 0 0 0 5px rgba(37, 99, 235, 0.3); border: 2.5px solid white; transform: translate(-50%, -50%);">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="18.5" cy="17.5" r="3.5"/>
              <circle cx="5.5" cy="17.5" r="3.5"/>
              <circle cx="15" cy="5" r="1"/>
              <path d="M12 17.5V14l-3-3 4-3 2 3h2"/>
            </svg>
          </div>
        `,
        iconSize: [34, 34]
      });

      const riderMarker = L.marker(midPoint, { icon: bikeIcon }).addTo(map);
      riderMarker.bindPopup(`
        <div style="font-family: inherit;">
          <h4 style="font-size: 13px; font-weight: 700; margin: 0 0 2px; color: #2563eb;">Delivery Partner Live</h4>
          <p style="font-size: 11px; margin: 0; color: #64748b;">En route to delivery address (${travelMinutes} mins remaining)</p>
        </div>
      `);
    }

    // Auto-fit bounds so both shop and customer are visible with nice padding
    const bounds = L.latLngBounds([shopCoords, customerCoords]);
    map.fitBounds(bounds, { padding: [40, 40] });

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, [shopCoords, customerCoords, shopName, customerName, deliveryStatus]);

  // Google Maps turn-by-turn navigation URL
  const googleMapsNavUrl = `https://www.google.com/maps/dir/?api=1&origin=${shopCoords[0]},${shopCoords[1]}&destination=${customerCoords[0]},${customerCoords[1]}&travelmode=driving`;

  return (
    <div className="flex flex-col rounded-2xl overflow-hidden border border-slate-200 bg-white shadow-sm">
      {/* Route Header Info Card */}
      <div className="bg-slate-900 text-white p-3.5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-500/20 text-blue-400 flex items-center justify-center font-bold">
            <Navigation className="w-5 h-5 text-blue-400 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs uppercase tracking-wider font-semibold text-slate-400">Route Distance</span>
              <span className="bg-emerald-500/20 text-emerald-300 text-[10px] font-bold px-1.5 py-0.5 rounded">FASTEST PATH</span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-xl font-bold text-white">{formatDistance(distanceKm)}</span>
              <span className="text-xs text-slate-300">~{travelMinutes} mins travel time</span>
            </div>
          </div>
        </div>

        {/* Turn by turn Google Maps launcher */}
        <a
          href={googleMapsNavUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-500 active:scale-95 text-white px-3 py-2 rounded-xl text-xs font-semibold shadow-md transition-all"
        >
          <span>Start Nav</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>

      {/* Interactive Leaflet Map */}
      <div
        ref={mapContainerRef}
        style={{ height, width: '100%' }}
        className="relative z-10"
      />

      {/* Waypoint details bar */}
      <div className="p-3 bg-slate-50 border-t border-slate-100 flex flex-col gap-2 text-xs">
        {/* Pickup */}
        <div className="flex items-start gap-2.5">
          <div className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5">
            <Store className="w-3 h-3" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-900 truncate">Pickup: {shopName}</span>
              <span className="text-[10px] text-emerald-600 font-medium">Store</span>
            </div>
            <p className="text-slate-500 truncate text-[11px]">{shopAddress}</p>
          </div>
        </div>

        {/* Divider dot */}
        <div className="w-0.5 h-2 bg-slate-300 ml-2.5"></div>

        {/* Dropoff */}
        <div className="flex items-start gap-2.5">
          <div className="w-5 h-5 rounded-full bg-rose-100 text-rose-700 flex items-center justify-center shrink-0 mt-0.5">
            <MapPin className="w-3 h-3" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-900 truncate">Drop: {customerName}</span>
              <span className="text-[10px] text-rose-600 font-medium">Customer</span>
            </div>
            <p className="text-slate-500 truncate text-[11px]">{customerAddress}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

