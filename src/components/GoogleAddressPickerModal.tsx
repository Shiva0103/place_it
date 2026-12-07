import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  PlaceSuggestion,
  ResolvedAddress,
  searchRegisteredPlaces,
  resolvePlaceSuggestion,
  reverseGeocodeCoordinates,
  buildGoogleMapsPlaceUrl,
  buildGoogleMapsSearchQueryUrl,
  getConfiguredGoogleMapsApiKey,
  loadGoogleMapsSDK
} from '../services/geocoding';
import {
  X,
  Search,
  MapPin,
  Navigation,
  Check,
  ExternalLink,
  Layers,
  Loader2,
  Building2,
  Sparkles
} from 'lucide-react';

interface GoogleAddressPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (resolved: ResolvedAddress) => void;
  initialLat?: number;
  initialLng?: number;
  initialAddress?: string;
  title?: string;
  subtitle?: string;
}

type MapStyleType = 'google_streets' | 'google_hybrid' | 'esri_satellite' | 'osm';

export const GoogleAddressPickerModal: React.FC<GoogleAddressPickerModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  initialLat = 12.9716,
  initialLng = 77.6412,
  initialAddress = '',
  title = 'Pin Exact Registered Location',
  subtitle = 'Search building, apartment, shop, Plus Code, or paste Google Maps link'
}) => {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const googleMapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const googleMapRef = useRef<any>(null);
  const googleMarkerRef = useRef<any>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [isReversing, setIsReversing] = useState(false);
  const [isDetectingGPS, setIsDetectingGPS] = useState(false);
  const [mapStyle, setMapStyle] = useState<MapStyleType>('google_streets');
  const [useOfficialGoogleMap, setUseOfficialGoogleMap] = useState(false);
  const [hasGoogleKey, setHasGoogleKey] = useState(false);

  const [lat, setLat] = useState<number>(initialLat);
  const [lng, setLng] = useState<number>(initialLng);
  const coordsRef = useRef<{ lat: number; lng: number }>({ lat: initialLat, lng: initialLng });
  const [unitPrefix, setUnitPrefix] = useState<string>('');
  const [resolved, setResolved] = useState<ResolvedAddress>({
    formattedAddress: initialAddress || 'Selected Location',
    name: initialAddress.split(',')[0] || 'Selected Pin',
    street: '',
    area: 'Indiranagar',
    city: 'Bengaluru',
    state: 'Karnataka',
    pincode: '',
    country: 'India',
    lat: initialLat,
    lng: initialLng,
    source: 'gps',
    googleMapsUrl: buildGoogleMapsPlaceUrl(initialLat, initialLng, initialAddress)
  });

  useEffect(() => {
    coordsRef.current = { lat, lng };
  }, [lat, lng]);

  // Sync props when modal opens & check official Google Maps SDK availability
  useEffect(() => {
    if (!isOpen) return;
    const startLat = initialLat && !isNaN(initialLat) ? initialLat : 12.9716;
    const startLng = initialLng && !isNaN(initialLng) ? initialLng : 77.6412;
    setLat(startLat);
    setLng(startLng);
    coordsRef.current = { lat: startLat, lng: startLng };
    setSearchQuery('');
    setSuggestions([]);
    setHasSearched(false);
    setUnitPrefix('');

    const apiKey = getConfiguredGoogleMapsApiKey();
    setHasGoogleKey(Boolean(apiKey));
    if (apiKey) {
      loadGoogleMapsSDK().then((ready) => {
        setHasGoogleKey(ready);
        if (ready) setUseOfficialGoogleMap(true);
      });
    } else {
      setUseOfficialGoogleMap(false);
    }

    if (initialAddress) {
      setResolved((prev) => ({
        ...prev,
        formattedAddress: initialAddress,
        lat: startLat,
        lng: startLng,
        googleMapsUrl: buildGoogleMapsPlaceUrl(startLat, startLng, initialAddress)
      }));
    } else {
      handleReverseGeocode(startLat, startLng);
    }
  }, [isOpen, initialLat, initialLng]);

  const handleReverseGeocode = async (targetLat: number, targetLng: number) => {
    setIsReversing(true);
    try {
      const info = await reverseGeocodeCoordinates(targetLat, targetLng);
      setResolved(info);
    } finally {
      setIsReversing(false);
    }
  };

  const applyTileLayer = (map: L.Map, style: MapStyleType) => {
    if (tileLayerRef.current) {
      tileLayerRef.current.remove();
      tileLayerRef.current = null;
    }

    let layer: L.TileLayer;
    if (style === 'google_streets') {
      layer = L.tileLayer('https://mt{s}.google.com/vt/lyrs=m&hl=en&gl=IN&x={x}&y={y}&z={z}', {
        subdomains: ['0', '1', '2', '3'],
        maxNativeZoom: 20,
        maxZoom: 22
      });
    } else if (style === 'google_hybrid') {
      layer = L.tileLayer('https://mt{s}.google.com/vt/lyrs=y&hl=en&gl=IN&x={x}&y={y}&z={z}', {
        subdomains: ['0', '1', '2', '3'],
        maxNativeZoom: 20,
        maxZoom: 22
      });
    } else if (style === 'esri_satellite') {
      layer = L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        {
          maxNativeZoom: 19,
          maxZoom: 22
        }
      );
    } else {
      layer = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxNativeZoom: 19,
        maxZoom: 22
      });
    }

    layer.addTo(map);
    tileLayerRef.current = layer;
  };

  // Initialize Leaflet Map (Zero-Key & Fallback Mode)
  useEffect(() => {
    if (!isOpen || useOfficialGoogleMap || !mapContainerRef.current) return;

    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      mapInstanceRef.current = null;
    }

    const startLat = coordsRef.current.lat || 12.9716;
    const startLng = coordsRef.current.lng || 77.6412;

    const map = L.map(mapContainerRef.current, {
      center: [startLat, startLng],
      zoom: 17,
      zoomControl: true,
      attributionControl: false
    });
    mapInstanceRef.current = map;

    applyTileLayer(map, mapStyle);

    const pinIcon = L.divIcon({
      className: 'pickit-google-pin',
      html: `
        <div style="display:flex;flex-direction:column;align-items:center;transform:translateY(-18px);">
          <div style="width:36px;height:36px;background:#EA4335;border:3px solid #ffffff;border-radius:50% 50% 50% 0;transform:rotate(-45deg);box-shadow:0 4px 12px rgba(0,0,0,0.4);display:flex;align-items:center;justify-content:center;">
            <div style="width:12px;height:12px;background:#ffffff;border-radius:50%;transform:rotate(45deg);"></div>
          </div>
          <div style="width:10px;height:4px;background:rgba(0,0,0,0.3);border-radius:50%;margin-top:2px;"></div>
        </div>
      `,
      iconSize: [36, 44],
      iconAnchor: [18, 40]
    });

    const marker = L.marker([startLat, startLng], {
      icon: pinIcon,
      draggable: true
    }).addTo(map);
    markerRef.current = marker;

    marker.on('dragend', () => {
      const pos = marker.getLatLng();
      setLat(pos.lat);
      setLng(pos.lng);
      map.panTo([pos.lat, pos.lng]);
      handleReverseGeocode(pos.lat, pos.lng);
    });

    map.on('click', (e: L.LeafletMouseEvent) => {
      const clickedLat = e.latlng.lat;
      const clickedLng = e.latlng.lng;
      marker.setLatLng([clickedLat, clickedLng]);
      setLat(clickedLat);
      setLng(clickedLng);
      map.panTo([clickedLat, clickedLng]);
      handleReverseGeocode(clickedLat, clickedLng);
    });

    setTimeout(() => {
      map.invalidateSize();
    }, 150);

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      tileLayerRef.current = null;
    };
  }, [isOpen, useOfficialGoogleMap]);

  // Switch Leaflet tile layer dynamically
  useEffect(() => {
    if (!mapInstanceRef.current || useOfficialGoogleMap) return;
    applyTileLayer(mapInstanceRef.current, mapStyle);
  }, [mapStyle, useOfficialGoogleMap]);

  // Initialize Official Google Maps SDK Canvas when configured with an API key
  useEffect(() => {
    if (!isOpen || !useOfficialGoogleMap || !googleMapContainerRef.current) return;
    let cancelled = false;

    const mountOfficialMap = async () => {
      const g = (window as any).google;
      if (!g?.maps) return;

      try {
        const mapsLib = g.maps.importLibrary ? await g.maps.importLibrary('maps') : g.maps;
        const MapClass = mapsLib.Map || g.maps.Map;
        if (!MapClass || cancelled || !googleMapContainerRef.current) return;

        const startLat = coordsRef.current.lat || 12.9716;
        const startLng = coordsRef.current.lng || 77.6412;

        const gMap = new MapClass(googleMapContainerRef.current, {
          center: { lat: startLat, lng: startLng },
          zoom: 18,
          mapTypeId: mapStyle === 'google_hybrid' ? 'hybrid' : 'roadmap',
          streetViewControl: false,
          fullscreenControl: false,
          mapTypeControl: false,
          clickableIcons: true
        });
        googleMapRef.current = gMap;

        const gMarker = new g.maps.Marker({
          map: gMap,
          position: { lat: startLat, lng: startLng },
          draggable: true
        });
        googleMarkerRef.current = gMarker;

        gMarker.addListener('dragend', () => {
          const pos = gMarker.getPosition();
          if (!pos) return;
          const nextLat = pos.lat();
          const nextLng = pos.lng();
          setLat(nextLat);
          setLng(nextLng);
          handleReverseGeocode(nextLat, nextLng);
        });

        gMap.addListener('click', async (event: any) => {
          if (!event.latLng) return;
          const nextLat = event.latLng.lat();
          const nextLng = event.latLng.lng();
          gMarker.setPosition({ lat: nextLat, lng: nextLng });
          setLat(nextLat);
          setLng(nextLng);

          if (event.placeId && g.maps.importLibrary) {
            try {
              const placesLib = await g.maps.importLibrary('places');
              if (placesLib?.Place) {
                const p = new placesLib.Place({ id: event.placeId });
                await p.fetchFields({
                  fields: ['displayName', 'formattedAddress', 'location', 'addressComponents']
                });
                const resolvedPlace = await resolvePlaceSuggestion({
                  id: event.placeId,
                  placeId: event.placeId,
                  mainText: p.displayName || 'Google POI',
                  secondaryText: p.formattedAddress || '',
                  formattedAddress: p.formattedAddress || '',
                  source: 'google_places',
                  lat: nextLat,
                  lng: nextLng
                });
                setResolved(resolvedPlace);
                return;
              }
            } catch {
              // Fall back to coordinate reverse geocode
            }
          }
          handleReverseGeocode(nextLat, nextLng);
        });
      } catch {
        setUseOfficialGoogleMap(false);
      }
    };

    mountOfficialMap();

    return () => {
      cancelled = true;
      googleMapRef.current = null;
      googleMarkerRef.current = null;
    };
  }, [isOpen, useOfficialGoogleMap]);

  useEffect(() => {
    if (googleMapRef.current) {
      googleMapRef.current.setMapTypeId(mapStyle === 'google_hybrid' ? 'hybrid' : 'roadmap');
    }
  }, [mapStyle]);

  // Debounced Multi-Engine Places / Buildings / Plus Code / Link Search
  useEffect(() => {
    if (!isOpen) return;
    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      setHasSearched(false);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const results = await searchRegisteredPlaces(
          trimmed,
          coordsRef.current.lat,
          coordsRef.current.lng
        );
        setSuggestions(results);
        setHasSearched(true);
      } finally {
        setIsSearching(false);
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [searchQuery, isOpen]);

  const moveMapPin = (targetLat: number, targetLng: number, zoom = 18) => {
    setLat(targetLat);
    setLng(targetLng);
    if (mapInstanceRef.current && markerRef.current) {
      markerRef.current.setLatLng([targetLat, targetLng]);
      mapInstanceRef.current.setView([targetLat, targetLng], zoom, { animate: true });
    }
    if (googleMapRef.current && googleMarkerRef.current) {
      googleMarkerRef.current.setPosition({ lat: targetLat, lng: targetLng });
      googleMapRef.current.setCenter({ lat: targetLat, lng: targetLng });
      googleMapRef.current.setZoom(zoom);
    }
  };

  const handleSelectSuggestion = async (suggestion: PlaceSuggestion) => {
    setIsSearching(true);
    setSuggestions([]);
    setHasSearched(false);
    try {
      const info = await resolvePlaceSuggestion(suggestion);
      setResolved(info);
      setSearchQuery(info.name || suggestion.mainText);
      moveMapPin(info.lat, info.lng, 18);
    } finally {
      setIsSearching(false);
    }
  };

  const handleDetectExactGPS = () => {
    if (!navigator.geolocation) return;
    setIsDetectingGPS(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const gpsLat = pos.coords.latitude;
        const gpsLng = pos.coords.longitude;
        moveMapPin(gpsLat, gpsLng, 18);
        handleReverseGeocode(gpsLat, gpsLng);
        setIsDetectingGPS(false);
      },
      () => {
        setIsDetectingGPS(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  const handleConfirm = () => {
    const cleanPrefix = unitPrefix.trim();
    const finalFormatted = cleanPrefix
      ? `${cleanPrefix}, ${resolved.formattedAddress}`
      : resolved.formattedAddress;

    onConfirm({
      ...resolved,
      formattedAddress: finalFormatted,
      lat,
      lng,
      googleMapsUrl: buildGoogleMapsPlaceUrl(lat, lng, finalFormatted)
    });
    onClose();
  };

  const getSourceLabel = (source: PlaceSuggestion['source']) => {
    if (source === 'google_places') return 'Google Places';
    if (source === 'google_link') return 'Google Link / GPS';
    if (source === 'plus_code') return 'Plus Code';
    if (source === 'overpass_live') return 'Latest OSM POI';
    if (source === 'photon') return 'Map Index';
    return 'OSM Address';
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[70] bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-150">
      <div className="bg-white w-full max-w-lg rounded-t-3xl sm:rounded-3xl max-h-[95vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="p-3.5 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-rose-500/20 text-rose-400 flex items-center justify-center">
              <MapPin className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h3 className="font-bold text-sm leading-tight">{title}</h3>
                {useOfficialGoogleMap && (
                  <span className="text-[9px] bg-emerald-500/20 text-emerald-300 px-1.5 py-0.2 rounded font-bold">
                    Google Live
                  </span>
                )}
              </div>
              <p className="text-[10px] text-slate-300 leading-tight">{subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Google Maps address picker"
            className="w-8 h-8 rounded-full bg-slate-800 text-slate-300 flex items-center justify-center hover:bg-slate-700"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Autocomplete Search Bar (Supports New Places, Plus Codes, Google Links, Overpass & Nominatim) */}
        <div className="p-3 bg-slate-50 border-b border-slate-200 relative z-30 space-y-1.5">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search building, apartment, shop, Plus Code (XJFR+9H) or paste Google Maps URL..."
              className="w-full text-xs pl-9 pr-8 py-2.5 rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 shadow-xs"
            />
            {isSearching && (
              <Loader2 className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-blue-600 animate-spin" />
            )}
          </div>

          <p className="text-[10px] text-slate-500 flex items-center justify-between gap-1 px-0.5">
            <span>Tip: Paste Google Maps link, GPS coords, or Plus Code for newly built complexes</span>
            {searchQuery.trim().length >= 2 && (
              <a
                href={buildGoogleMapsSearchQueryUrl(searchQuery.trim())}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 font-bold hover:underline shrink-0 inline-flex items-center gap-0.5"
              >
                <span>Google Maps</span>
                <ExternalLink className="w-2.5 h-2.5" />
              </a>
            )}
          </p>

          {/* Suggestions Dropdown */}
          {(suggestions.length > 0 || (hasSearched && !isSearching && searchQuery.trim().length >= 2)) && (
            <div className="absolute left-3 right-3 top-[52px] bg-white border border-slate-200 rounded-2xl shadow-xl max-h-64 overflow-y-auto divide-y divide-slate-100 z-50">
              {suggestions.length === 0 ? (
                <div className="p-3 text-center space-y-2">
                  <p className="text-xs font-bold text-slate-700">
                    No direct open-map match for "{searchQuery.trim()}"
                  </p>
                  <p className="text-[10px] text-slate-500 leading-snug">
                    Find this new building on Google Maps, copy its <strong>Share Link</strong>, <strong>Plus Code</strong> (e.g. <code>7J4VXJFR+9H</code>), or coordinates and paste above — or tap on the map directly.
                  </p>
                  <a
                    href={buildGoogleMapsSearchQueryUrl(searchQuery.trim())}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 text-white text-[11px] font-bold hover:bg-blue-700"
                  >
                    <span>Find on Google Maps App</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              ) : (
                <>
                  {suggestions.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => handleSelectSuggestion(s)}
                      className="w-full text-left p-2.5 hover:bg-blue-50/70 flex items-start gap-2.5 transition"
                    >
                      <MapPin className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1.5">
                          <p className="text-xs font-bold text-slate-900 truncate">{s.mainText}</p>
                          <div className="flex items-center gap-1 shrink-0">
                            {s.distanceKm !== undefined && (
                              <span className="text-[9px] font-mono text-slate-500">
                                {s.distanceKm < 1
                                  ? `${Math.round(s.distanceKm * 1000)}m`
                                  : `${s.distanceKm.toFixed(1)}km`}
                              </span>
                            )}
                            <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-slate-100 text-slate-600">
                              {getSourceLabel(s.source)}
                            </span>
                          </div>
                        </div>
                        <p className="text-[10px] text-slate-500 line-clamp-2 leading-snug">
                          {s.secondaryText}
                        </p>
                      </div>
                    </button>
                  ))}
                  <div className="p-2 bg-slate-50 flex items-center justify-between text-[10px] text-slate-500">
                    <span className="flex items-center gap-1">
                      <Sparkles className="w-3 h-3 text-blue-500" />
                      <span>Can&apos;t see the exact new tower?</span>
                    </span>
                    <a
                      href={buildGoogleMapsSearchQueryUrl(searchQuery.trim())}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 font-bold hover:underline flex items-center gap-0.5"
                    >
                      <span>Open Google Maps</span>
                      <ExternalLink className="w-2.5 h-2.5" />
                    </a>
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        {/* Interactive Map View */}
        <div className="relative w-full h-56 sm:h-64 bg-slate-200 shrink-0">
          {useOfficialGoogleMap ? (
            <div ref={googleMapContainerRef} className="w-full h-full z-10" />
          ) : (
            <div ref={mapContainerRef} className="w-full h-full z-10" />
          )}

          {/* Map Layer Selector */}
          <div className="absolute top-2.5 right-2.5 z-20 flex bg-white/95 backdrop-blur-sm rounded-xl shadow-md border border-slate-200 p-0.5 text-[10px] font-bold gap-0.5">
            {hasGoogleKey && (
              <button
                type="button"
                onClick={() => setUseOfficialGoogleMap(!useOfficialGoogleMap)}
                className={`px-2 py-1 rounded-lg transition ${
                  useOfficialGoogleMap ? 'bg-blue-600 text-white' : 'text-blue-700 hover:bg-blue-50'
                }`}
                title="Switch between Official Google Maps Vector SDK & Multi-Layer View"
              >
                SDK
              </button>
            )}
            <button
              type="button"
              onClick={() => setMapStyle('google_streets')}
              className={`px-2 py-1 rounded-lg transition ${
                mapStyle === 'google_streets' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Google Map
            </button>
            <button
              type="button"
              onClick={() => setMapStyle('google_hybrid')}
              className={`px-2 py-1 rounded-lg transition flex items-center gap-1 ${
                mapStyle === 'google_hybrid' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Layers className="w-3 h-3" /> Hybrid
            </button>
            {!useOfficialGoogleMap && (
              <button
                type="button"
                onClick={() => setMapStyle(mapStyle === 'esri_satellite' ? 'osm' : 'esri_satellite')}
                className={`px-2 py-1 rounded-lg transition ${
                  mapStyle === 'esri_satellite' || mapStyle === 'osm'
                    ? 'bg-emerald-700 text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
                title="Toggle Esri Aerial / OpenStreetMap"
              >
                {mapStyle === 'osm' ? 'OSM' : 'Aerial'}
              </button>
            )}
          </div>

          {/* Floating Exact GPS Button */}
          <button
            type="button"
            onClick={handleDetectExactGPS}
            disabled={isDetectingGPS}
            className="absolute bottom-3 right-2.5 z-20 flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-900 font-bold text-[11px] shadow-lg border border-slate-200 active:scale-95 transition"
          >
            <Navigation className={`w-3.5 h-3.5 text-blue-600 ${isDetectingGPS ? 'animate-spin' : ''}`} />
            <span>{isDetectingGPS ? 'Locating...' : 'Use Exact GPS'}</span>
          </button>

          {/* Drag Hint Pill */}
          <div className="absolute bottom-3 left-2.5 z-20 px-2.5 py-1 rounded-lg bg-slate-900/80 backdrop-blur-sm text-white text-[10px] font-medium pointer-events-none">
            {useOfficialGoogleMap ? 'Tap any POI/building or drag pin' : 'Drag pin or tap map to adjust door'}
          </div>
        </div>

        {/* Selected & Reverse-Geocoded Address Breakdown */}
        <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-white">
          <div className="p-3 rounded-2xl bg-blue-50/70 border border-blue-200 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-2 min-w-0">
                <MapPin className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-blue-700">
                      Registered Address
                    </span>
                    {isReversing && <Loader2 className="w-3 h-3 text-blue-600 animate-spin" />}
                  </div>
                  <p className="text-xs font-bold text-slate-900 leading-snug mt-0.5">
                    {resolved.formattedAddress}
                  </p>
                </div>
              </div>
              <a
                href={buildGoogleMapsPlaceUrl(lat, lng, resolved.formattedAddress)}
                target="_blank"
                rel="noopener noreferrer"
                className="shrink-0 px-2 py-1 rounded-lg bg-white border border-blue-200 text-[10px] font-bold text-blue-700 hover:bg-blue-100 flex items-center gap-1"
              >
                <span>Maps</span>
                <ExternalLink className="w-2.5 h-2.5" />
              </a>
            </div>

            <div className="grid grid-cols-3 gap-1.5 pt-1.5 border-t border-blue-200/70 text-[10px]">
              <div>
                <span className="text-slate-500 block">Area</span>
                <span className="font-bold text-slate-800 truncate block">{resolved.area || 'Local'}</span>
              </div>
              <div>
                <span className="text-slate-500 block">City</span>
                <span className="font-bold text-slate-800 truncate block">{resolved.city || 'Bengaluru'}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Pincode</span>
                <span className="font-bold text-slate-800 font-mono">{resolved.pincode || 'Auto'}</span>
              </div>
            </div>

            <div className="text-[10px] font-mono text-slate-500 flex items-center justify-between pt-1">
              <span>Exact GPS: {lat.toFixed(6)}, {lng.toFixed(6)}</span>
              <span className="text-emerald-700 font-semibold">High Precision Pin</span>
            </div>
          </div>

          {/* Optional Door / Shop No / Floor / Landmark */}
          <div>
            <label className="block text-[11px] font-bold text-slate-800 mb-1 flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-slate-500" />
              <span>Shop No. / Flat / Tower / Landmark (Optional)</span>
            </label>
            <input
              type="text"
              value={unitPrefix}
              onChange={(e) => setUnitPrefix(e.target.value)}
              placeholder="e.g. Tower 3, Flat 302 / Shop No. 4, Near Main Gate"
              className="w-full text-xs p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
        </div>

        {/* Footer Confirm */}
        <div className="p-3.5 border-t border-slate-100 bg-slate-50 flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-2xl border border-slate-300 bg-white text-slate-700 font-bold text-xs"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className="flex-1 py-2.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shadow-lg flex items-center justify-center gap-1.5 active:scale-[0.98] transition"
          >
            <Check className="w-4 h-4 text-emerald-400" />
            <span>Confirm Exact Address & Coordinates</span>
          </button>
        </div>
      </div>
    </div>
  );
};
