/**
 * Google Maps & Registered Address Precision Geocoding Service
 *
 * Supports:
 * 1. Official Google Maps JS SDK (v=weekly, loading=async) & Places API (New):
 *    `AutocompleteSuggestion` + `Place.fetchFields()` + `Geocoder` (with automatic
 *    fallback to Legacy `AutocompleteService` / `PlacesService` for older keys).
 * 2. Direct Google Maps URLs (`@lat,lng`, `?q=lat,lng`, `!3dlat!4dlng`), GPS coordinates,
 *    and Google Plus Codes / Open Location Codes (full & short recovered codes).
 * 3. Parallel live zero-key search across Photon + OpenStreetMap Nominatim (viewbox + progressive
 *    relaxation) + Live OSM Overpass API for newly mapped buildings, apartments & shops.
 */

export interface ResolvedAddress {
  formattedAddress: string;
  name: string;
  street: string;
  area: string;
  city: string;
  state: string;
  pincode: string;
  country: string;
  lat: number;
  lng: number;
  source:
    | 'google_places'
    | 'google_geocoder'
    | 'google_link'
    | 'plus_code'
    | 'overpass_live'
    | 'osm_nominatim'
    | 'photon'
    | 'gps';
  googleMapsUrl: string;
  placeId?: string;
}

export interface PlaceSuggestion {
  id: string;
  mainText: string;
  secondaryText: string;
  formattedAddress: string;
  lat?: number;
  lng?: number;
  placeId?: string;
  area?: string;
  city?: string;
  state?: string;
  pincode?: string;
  street?: string;
  distanceKm?: number;
  source: 'google_places' | 'google_link' | 'plus_code' | 'overpass_live' | 'photon' | 'osm_nominatim';
  // Optional reference to Google Places (New) PlacePrediction instance
  _placePrediction?: any;
}

export const getConfiguredGoogleMapsApiKey = (): string => {
  const stored = typeof window !== 'undefined' ? localStorage.getItem('pickit_google_maps_api_key') : null;
  const envKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
  return (stored || envKey || '').trim();
};

export const setConfiguredGoogleMapsApiKey = (key: string) => {
  if (typeof window === 'undefined') return;
  if (key.trim()) {
    localStorage.setItem('pickit_google_maps_api_key', key.trim());
  } else {
    localStorage.removeItem('pickit_google_maps_api_key');
  }
  googleMapsScriptPromise = null;
};

export const buildGoogleMapsPlaceUrl = (lat: number, lng: number, label?: string): string => {
  if (label) {
    return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
  }
  return `https://www.google.com/maps?q=${lat},${lng}`;
};

export const buildGoogleMapsSearchQueryUrl = (query: string): string => {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
};

export const buildGoogleMapsDirectionsUrl = (
  originLat: number,
  originLng: number,
  destLat: number,
  destLng: number
): string => {
  return `https://www.google.com/maps/dir/?api=1&origin=${originLat},${originLng}&destination=${destLat},${destLng}&travelmode=driving`;
};

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (v: number) => (v * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// =========================================================================
// Google Plus Code (Open Location Code) Pure TypeScript Codec
// =========================================================================
const OLC_ALPHABET = '23456789CFGHJMPQRVWX';
const OLC_PAIR_RESOLUTIONS = [20, 1, 0.05, 0.0025, 0.000125];

function encodeFullOLC(lat: number, lng: number): string {
  let la = Math.min(Math.max(lat + 90, 0), 179.999999);
  let ln = (((lng + 180) % 360) + 360) % 360;
  let code = '';
  for (let i = 0; i < 5; i++) {
    const res = OLC_PAIR_RESOLUTIONS[i];
    const dLat = Math.floor(la / res);
    const dLng = Math.floor(ln / res);
    la -= dLat * res;
    ln -= dLng * res;
    code += OLC_ALPHABET[dLat] + OLC_ALPHABET[dLng];
    if (i === 3) code += '+';
  }
  return code;
}

function decodeFullOLC(code: string): { lat: number; lng: number } | null {
  const upper = code.toUpperCase().trim();
  const plusIdx = upper.indexOf('+');
  if (plusIdx !== 8) return null;
  const clean = upper.replace(/\+/g, '').replace(/0+$/g, '');
  if (clean.length < 2) return null;

  for (const ch of clean) {
    if (!OLC_ALPHABET.includes(ch)) return null;
  }

  let lat = -90;
  let lng = -180;
  const pairLen = Math.min(clean.length, 10);
  if (pairLen % 2 !== 0) return null;

  for (let i = 0; i < pairLen; i += 2) {
    const res = OLC_PAIR_RESOLUTIONS[i / 2];
    lat += OLC_ALPHABET.indexOf(clean[i]) * res;
    lng += OLC_ALPHABET.indexOf(clean[i + 1]) * res;
  }

  let latH = OLC_PAIR_RESOLUTIONS[pairLen / 2 - 1];
  let lngW = latH;

  if (clean.length > 10) {
    let lr = latH;
    let lw = lngW;
    for (let i = 10; i < Math.min(clean.length, 15); i++) {
      lr /= 5;
      lw /= 4;
      const v = OLC_ALPHABET.indexOf(clean[i]);
      lat += Math.floor(v / 4) * lr;
      lng += (v % 4) * lw;
    }
    latH = lr;
    lngW = lw;
  }

  return { lat: lat + latH / 2, lng: lng + lngW / 2 };
}

function decodePlusCode(
  rawCode: string,
  refLat: number,
  refLng: number
): { lat: number; lng: number; isFull: boolean } | null {
  const upper = rawCode.toUpperCase().trim();
  const plusIdx = upper.indexOf('+');
  if (plusIdx < 2 || plusIdx > 8 || plusIdx % 2 !== 0) return null;

  const withoutPlus = upper.replace(/\+/g, '');
  if (withoutPlus.length < 4) return null;
  for (const ch of withoutPlus) {
    if (ch !== '0' && !OLC_ALPHABET.includes(ch)) return null;
  }

  if (plusIdx === 8) {
    const full = decodeFullOLC(upper);
    return full ? { ...full, isFull: true } : null;
  }

  const padLen = 8 - plusIdx;
  const refPrefix = encodeFullOLC(refLat, refLng).replace('+', '').slice(0, padLen);
  const recovered = refPrefix + upper;
  const decoded = decodeFullOLC(recovered);
  if (!decoded) return null;

  const res = OLC_PAIR_RESOLUTIONS[padLen / 2 - 1];
  const half = res / 2;
  if (refLat + half < decoded.lat) decoded.lat -= res;
  else if (refLat - half > decoded.lat) decoded.lat += res;
  if (refLng + half < decoded.lng) decoded.lng -= res;
  else if (refLng - half > decoded.lng) decoded.lng += res;

  return { ...decoded, isFull: false };
}

/**
 * Parse raw GPS coordinates (`12.9716, 77.6412`), pasted Google Maps URLs, or Google Plus Codes
 */
async function tryParseDirectLocationQuery(
  query: string,
  biasLat: number,
  biasLng: number
): Promise<PlaceSuggestion | null> {
  const trimmed = query.trim();

  // 1. Pasted Google Maps URL containing coordinates (@lat,lng | !3dlat!4dlng | ?q=lat,lng | ll=lat,lng)
  if (/google\.com\/maps|maps\.google|goo\.gl\/maps/i.test(trimmed) || /@[-0-9.]+,[-0-9.]+/.test(trimmed)) {
    const patterns = [
      /!3d(-?\d{1,3}\.\d+)!4d(-?\d{1,3}\.\d+)/,
      /@(-?\d{1,3}\.\d+),(-?\d{1,3}\.\d+)/,
      /[?&](?:q|query|ll|center|destination)=(-?\d{1,3}\.\d+)[,\s]+(-?\d{1,3}\.\d+)/i
    ];
    for (const rx of patterns) {
      const m = trimmed.match(rx);
      if (m) {
        const lat = parseFloat(m[1]);
        const lng = parseFloat(m[2]);
        if (Math.abs(lat) <= 90 && Math.abs(lng) <= 180) {
          return {
            id: `glink-${lat}-${lng}`,
            mainText: 'Google Maps Pinned Location',
            secondaryText: `Extracted exact GPS (${lat.toFixed(6)}, ${lng.toFixed(6)}) from Google Maps URL`,
            formattedAddress: `Pinned Google Maps Location (${lat.toFixed(6)}, ${lng.toFixed(6)})`,
            lat,
            lng,
            distanceKm: haversineKm(biasLat, biasLng, lat, lng),
            source: 'google_link'
          };
        }
      }
    }
  }

  // 2. Direct "lat, lng" coordinates
  const coordMatch = trimmed.match(/^(-?\d{1,2}\.\d{3,})[,\s]+(-?\d{1,3}\.\d{3,})$/);
  if (coordMatch) {
    const lat = parseFloat(coordMatch[1]);
    const lng = parseFloat(coordMatch[2]);
    if (Math.abs(lat) <= 90 && Math.abs(lng) <= 180) {
      return {
        id: `coord-${lat}-${lng}`,
        mainText: `GPS Coordinates (${lat.toFixed(5)}, ${lng.toFixed(5)})`,
        secondaryText: 'Exact Latitude & Longitude coordinate pin',
        formattedAddress: `GPS Location (${lat.toFixed(6)}, ${lng.toFixed(6)})`,
        lat,
        lng,
        distanceKm: haversineKm(biasLat, biasLng, lat, lng),
        source: 'google_link'
      };
    }
  }

  // 3. Google Plus Code (e.g. "7J4VXJFR+9H" or "XJFR+9H Bengaluru")
  const plusMatch = trimmed.match(/\b([23456789CFGHJMPQRVWX0]{2,8}\+[23456789CFGHJMPQRVWX]{2,5})\b(?:\s+(.+))?/i);
  if (plusMatch) {
    const codeToken = plusMatch[1].toUpperCase();
    const localityHint = (plusMatch[2] || '').trim();
    let refLat = biasLat;
    let refLng = biasLng;

    // If user typed a short Plus Code + city/locality (e.g. "W94P+XW Hyderabad"), resolve locality center first
    if (codeToken.indexOf('+') < 8 && localityHint.length >= 2) {
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(localityHint)}&limit=1`,
          { headers: { Accept: 'application/json' } }
        );
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data) && data[0]) {
            refLat = parseFloat(data[0].lat);
            refLng = parseFloat(data[0].lon);
          }
        }
      } catch {
        // fall back to biasLat, biasLng
      }
    }

    const decoded = decodePlusCode(codeToken, refLat, refLng);
    if (decoded) {
      return {
        id: `olc-${codeToken}-${decoded.lat.toFixed(5)}`,
        mainText: `Plus Code: ${codeToken}${localityHint ? ` (${localityHint})` : ''}`,
        secondaryText: `Decoded Google Plus Code (${decoded.lat.toFixed(6)}, ${decoded.lng.toFixed(6)})`,
        formattedAddress: `${codeToken} (${decoded.lat.toFixed(6)}, ${decoded.lng.toFixed(6)})`,
        lat: decoded.lat,
        lng: decoded.lng,
        distanceKm: haversineKm(biasLat, biasLng, decoded.lat, decoded.lng),
        source: 'plus_code'
      };
    }
  }

  return null;
}

// =========================================================================
// Google Maps JS SDK v=weekly + importLibrary Async Bootstrap
// =========================================================================
let googleMapsScriptPromise: Promise<boolean> | null = null;
let googlePlacesNewModule: any = null;
let googleGeocodingModule: any = null;
let currentSessionToken: any = null;

/**
 * Dynamically load Google Maps JavaScript SDK (latest weekly channel, loading=async)
 */
export const loadGoogleMapsSDK = async (): Promise<boolean> => {
  const apiKey = getConfiguredGoogleMapsApiKey();
  if (!apiKey || apiKey === 'your-google-maps-api-key-here') return false;

  if (typeof window === 'undefined') return false;
  if ((window as any).google?.maps?.importLibrary || (window as any).google?.maps?.places) {
    return true;
  }

  if (googleMapsScriptPromise) return googleMapsScriptPromise;

  googleMapsScriptPromise = new Promise((resolve) => {
    const existing = document.getElementById('pickit-gmaps-script');
    if (existing) {
      resolve(Boolean((window as any).google?.maps));
      return;
    }

    const script = document.createElement('script');
    script.id = 'pickit-gmaps-script';
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(
      apiKey
    )}&v=weekly&loading=async&libraries=places,marker,geocoding`;
    script.async = true;
    script.defer = true;

    script.onload = async () => {
      try {
        if ((window as any).google?.maps?.importLibrary) {
          googlePlacesNewModule = await (window as any).google.maps.importLibrary('places');
          googleGeocodingModule = await (window as any).google.maps.importLibrary('geocoding');
        }
      } catch {
        // Fallback to global namespaces if importLibrary throws
      }
      resolve(Boolean((window as any).google?.maps));
    };
    script.onerror = () => {
      googleMapsScriptPromise = null;
      resolve(false);
    };

    document.head.appendChild(script);
  });

  return googleMapsScriptPromise;
};

async function getPlacesLibrary(): Promise<any> {
  if (googlePlacesNewModule) return googlePlacesNewModule;
  const g = (window as any).google;
  if (g?.maps?.importLibrary) {
    try {
      googlePlacesNewModule = await g.maps.importLibrary('places');
      return googlePlacesNewModule;
    } catch {
      return g.maps.places || null;
    }
  }
  return g?.maps?.places || null;
}

// =========================================================================
// Live OpenStreetMap Builders: Photon + Nominatim + Overpass + Relaxation
// =========================================================================
function simplifyBuildingQuery(raw: string): string | null {
  const cleaned = raw
    .replace(/\b(?:flat|apt|apartment|floor|flr|unit|shop|door|plot|room|block|phase|sector|tower|wing)\s*(?:no\.?|#|:)?\s*[a-z0-9-]+\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (cleaned.length >= 3 && cleaned.toLowerCase() !== raw.trim().toLowerCase()) {
    return cleaned;
  }
  return null;
}

async function searchPhoton(clean: string, biasLat?: number, biasLng?: number): Promise<PlaceSuggestion[]> {
  try {
    const biasParams =
      biasLat !== undefined && biasLng !== undefined ? `&lat=${biasLat}&lon=${biasLng}` : '';
    const photonUrl = `https://photon.komoot.io/api/?q=${encodeURIComponent(clean)}${biasParams}&limit=10`;
    const res = await fetch(photonUrl, { signal: AbortSignal.timeout(4500) });
    if (!res.ok) return [];
    const json = await res.json();
    if (!Array.isArray(json.features)) return [];

    return json.features.map((f: any, idx: number) => {
      const p = f.properties || {};
      const [lng, lat] = f.geometry?.coordinates || [0, 0];
      const mainText =
        p.name ||
        [p.housenumber, p.street].filter(Boolean).join(' ') ||
        p.locality ||
        p.district ||
        p.city ||
        clean;
      const secondaryParts = [
        p.housenumber && p.street ? `${p.housenumber}, ${p.street}` : p.street,
        p.district || p.suburb || p.locality,
        p.city || p.town || p.village || p.county,
        p.state,
        p.postcode,
        p.country
      ].filter(Boolean);
      const uniqueSecondary = Array.from(new Set(secondaryParts)).join(', ');
      const formattedAddress =
        mainText && !uniqueSecondary.toLowerCase().startsWith(mainText.toLowerCase())
          ? `${mainText}, ${uniqueSecondary}`
          : uniqueSecondary || mainText;

      return {
        id: `photon-${p.osm_id || idx}-${lat.toFixed(4)}`,
        mainText,
        secondaryText: uniqueSecondary || formattedAddress,
        formattedAddress,
        lat,
        lng,
        street: [p.housenumber, p.street].filter(Boolean).join(' '),
        area: p.district || p.suburb || p.locality || p.city || 'Local Area',
        city: p.city || p.town || p.county || p.state || 'Bengaluru',
        state: p.state || '',
        pincode: p.postcode || '',
        distanceKm:
          biasLat !== undefined && biasLng !== undefined ? haversineKm(biasLat, biasLng, lat, lng) : undefined,
        source: 'photon' as const
      };
    });
  } catch {
    return [];
  }
}

async function searchNominatim(
  clean: string,
  biasLat?: number,
  biasLng?: number,
  bounded = false
): Promise<PlaceSuggestion[]> {
  try {
    let viewboxParam = '';
    if (biasLat !== undefined && biasLng !== undefined) {
      const delta = 0.55; // ~60 km regional box bias
      viewboxParam = `&viewbox=${biasLng - delta},${biasLat + delta},${biasLng + delta},${biasLat - delta}${
        bounded ? '&bounded=1' : ''
      }`;
    }
    const nomUrl = `https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(
      clean
    )}&addressdetails=1&namedetails=1&extratags=1${viewboxParam}&limit=10`;
    const res = await fetch(nomUrl, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(4500)
    });
    if (!res.ok) return [];
    const list = await res.json();
    if (!Array.isArray(list)) return [];

    return list.map((item: any) => {
      const addr = item.address || {};
      const nd = item.namedetails || {};
      const mainText =
        item.name ||
        nd.name ||
        nd['name:en'] ||
        addr.amenity ||
        addr.shop ||
        addr.building ||
        addr.residential ||
        addr.road ||
        item.display_name.split(',')[0];
      const area =
        addr.suburb || addr.neighbourhood || addr.residential || addr.quarter || addr.village || '';
      const city = addr.city || addr.town || addr.state_district || addr.county || '';
      const lat = parseFloat(item.lat);
      const lng = parseFloat(item.lon);

      return {
        id: `nom-${item.place_id}`,
        mainText,
        secondaryText: item.display_name,
        formattedAddress: item.display_name,
        lat,
        lng,
        street: [addr.house_number, addr.road].filter(Boolean).join(' '),
        area: area || city || 'Local Area',
        city: city || addr.state || 'Bengaluru',
        state: addr.state || '',
        pincode: addr.postcode || '',
        distanceKm:
          biasLat !== undefined && biasLng !== undefined ? haversineKm(biasLat, biasLng, lat, lng) : undefined,
        source: 'osm_nominatim' as const
      };
    });
  } catch {
    return [];
  }
}

/**
 * Live Overpass API query: finds brand-new buildings, apartments, complexes & POIs
 * mapped on OpenStreetMap before Photon/Nominatim search indexes update.
 */
async function searchOverpassLiveBuildings(
  clean: string,
  biasLat: number,
  biasLng: number
): Promise<PlaceSuggestion[]> {
  // Only take primary building/place words to keep regex safe and fast
  const primary = clean.split(',')[0].trim();
  if (primary.length < 3) return [];
  const escaped = primary.replace(/[.*+?^${}()|[\]\\"]/g, '\\$&').replace(/\s+/g, '.*');

  const overpassQuery = `[out:json][timeout:4];(
    nwr["name"~"${escaped}",i](around:35000,${biasLat},${biasLng});
    nwr["addr:housename"~"${escaped}",i](around:35000,${biasLat},${biasLng});
    nwr["alt_name"~"${escaped}",i](around:35000,${biasLat},${biasLng});
  );out center 8;`;

  try {
    const res = await fetch('https://overpass-api.de/api/interpreter', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
      body: `data=${encodeURIComponent(overpassQuery)}`,
      signal: AbortSignal.timeout(4000)
    });
    if (!res.ok) return [];
    const data = await res.json();
    const elements: any[] = data?.elements || [];

    return elements
      .filter((el) => (el.lat || el.center?.lat) && (el.lon || el.center?.lon))
      .map((el) => {
        const lat = Number(el.lat || el.center.lat);
        const lng = Number(el.lon || el.center.lon);
        const tags = el.tags || {};
        const name = tags.name || tags['addr:housename'] || tags.alt_name || primary;
        const street = [tags['addr:housenumber'], tags['addr:street']].filter(Boolean).join(' ');
        const area = tags['addr:suburb'] || tags['addr:neighbourhood'] || tags['addr:locality'] || '';
        const city = tags['addr:city'] || '';
        const pincode = tags['addr:postcode'] || '';
        const kind = tags.building || tags.shop || tags.amenity || tags.office || tags.landuse || 'Place';
        const addrParts = [name, street, area, city, pincode].filter(Boolean);

        return {
          id: `overpass-${el.type}-${el.id}`,
          mainText: name,
          secondaryText: `${kind.toUpperCase()} • ${addrParts.join(', ') || `${lat.toFixed(5)}, ${lng.toFixed(5)}`}`,
          formattedAddress: addrParts.join(', ') || name,
          lat,
          lng,
          street,
          area: area || city || 'Nearby Area',
          city: city || 'Local City',
          pincode,
          distanceKm: haversineKm(biasLat, biasLng, lat, lng),
          source: 'overpass_live' as const
        };
      });
  } catch {
    return [];
  }
}

function mergeAndRankSuggestions(items: PlaceSuggestion[]): PlaceSuggestion[] {
  const deduped: PlaceSuggestion[] = [];
  for (const item of items) {
    if (!item.mainText) continue;
    const isDup = deduped.some((existing) => {
      if (
        item.lat !== undefined &&
        item.lng !== undefined &&
        existing.lat !== undefined &&
        existing.lng !== undefined
      ) {
        const dist = haversineKm(item.lat, item.lng, existing.lat, existing.lng);
        const sameName =
          existing.mainText.toLowerCase().trim() === item.mainText.toLowerCase().trim();
        if (dist < 0.08 && sameName) return true;
        if (dist < 0.025) return true;
      }
      return existing.id === item.id;
    });
    if (!isDup) deduped.push(item);
  }

  return deduped
    .sort((a, b) => {
      const priority = (s: PlaceSuggestion) =>
        s.source === 'google_link' || s.source === 'plus_code'
          ? 0
          : s.source === 'google_places'
          ? 1
          : 2;
      const pDiff = priority(a) - priority(b);
      if (pDiff !== 0) return pDiff;
      return (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999);
    })
    .slice(0, 10);
}

/**
 * Search registered addresses, latest buildings, apartments, shops, Plus Codes & Google Maps links.
 * Uses Google Places API (New) when configured, otherwise runs parallel multi-engine zero-key search.
 */
export async function searchRegisteredPlaces(
  query: string,
  biasLat = 12.9716,
  biasLng = 77.6412
): Promise<PlaceSuggestion[]> {
  const clean = query.trim();
  if (clean.length < 2) return [];

  // 0. Check direct Google Maps links, raw GPS coordinates, or Google Plus Codes
  const direct = await tryParseDirectLocationQuery(clean, biasLat, biasLng);
  if (direct) {
    return [direct];
  }

  // 1. Official Google Places API (New) -> fallback to Legacy AutocompleteService if configured
  try {
    const gmapsReady = await loadGoogleMapsSDK();
    if (gmapsReady) {
      const placesLib = await getPlacesLibrary();

      // 1A. Modern Places API (New): AutocompleteSuggestion + AutocompleteSessionToken
      if (placesLib?.AutocompleteSuggestion?.fetchAutocompleteSuggestions) {
        if (!currentSessionToken && placesLib.AutocompleteSessionToken) {
          currentSessionToken = new placesLib.AutocompleteSessionToken();
        }
        const request: any = {
          input: clean,
          sessionToken: currentSessionToken || undefined,
          locationBias: {
            center: { lat: biasLat, lng: biasLng },
            radius: 50000.0
          }
        };
        const { suggestions } = await placesLib.AutocompleteSuggestion.fetchAutocompleteSuggestions(request);
        if (Array.isArray(suggestions) && suggestions.length > 0) {
          return suggestions
            .filter((s: any) => s.placePrediction)
            .slice(0, 8)
            .map((s: any) => {
              const pred = s.placePrediction;
              return {
                id: pred.placeId,
                placeId: pred.placeId,
                mainText: pred.mainText?.text || pred.text?.text?.split(',')[0] || clean,
                secondaryText: pred.secondaryText?.text || pred.text?.text || '',
                formattedAddress: pred.text?.text || pred.mainText?.text || clean,
                source: 'google_places' as const,
                _placePrediction: pred
              };
            });
        }
      }

      // 1B. Legacy AutocompleteService fallback (for older Google API keys)
      if ((window as any).google?.maps?.places?.AutocompleteService) {
        const legacyPreds = await new Promise<PlaceSuggestion[] | null>((resolve) => {
          const service = new (window as any).google.maps.places.AutocompleteService();
          service.getPlacePredictions(
            {
              input: clean,
              locationBias: {
                center: { lat: biasLat, lng: biasLng },
                radius: 50000
              }
            },
            (predictions: any[], status: string) => {
              if (status === 'OK' && Array.isArray(predictions) && predictions.length > 0) {
                resolve(
                  predictions.slice(0, 8).map((p) => ({
                    id: p.place_id,
                    placeId: p.place_id,
                    mainText: p.structured_formatting?.main_text || p.description.split(',')[0],
                    secondaryText: p.structured_formatting?.secondary_text || p.description,
                    formattedAddress: p.description,
                    source: 'google_places' as const
                  }))
                );
              } else {
                resolve(null);
              }
            }
          );
        });
        if (legacyPreds && legacyPreds.length > 0) {
          return legacyPreds;
        }
      }
    }
  } catch {
    // Graceful fallback to open live geocoders
  }

  // 2. Parallel Multi-Engine Search: Photon + Nominatim Local Bounded + Nominatim Global
  const [photonRes, nomRes] = await Promise.all([
    searchPhoton(clean, biasLat, biasLng),
    searchNominatim(clean, biasLat, biasLng, false)
  ]);

  let combined = mergeAndRankSuggestions([...photonRes, ...nomRes]);

  // 3. If < 3 results and query >= 3 chars, query Live OSM Overpass for newly mapped buildings & shops
  if (combined.length < 3 && clean.length >= 3) {
    const overpassRes = await searchOverpassLiveBuildings(clean, biasLat, biasLng);
    combined = mergeAndRankSuggestions([...combined, ...overpassRes]);
  }

  // 4. Progressive relaxation (strip flat/floor/tower/block prefixes if exact match returned nothing)
  if (combined.length === 0) {
    const simplified = simplifyBuildingQuery(clean);
    if (simplified) {
      const [pRel, nRel, ovRel] = await Promise.all([
        searchPhoton(simplified, biasLat, biasLng),
        searchNominatim(simplified, biasLat, biasLng, false),
        searchOverpassLiveBuildings(simplified, biasLat, biasLng)
      ]);
      combined = mergeAndRankSuggestions([...pRel, ...nRel, ...ovRel]);
    }
  }

  return combined;
}

/**
 * Resolve a selected place suggestion into full address components & exact coordinates
 */
export async function resolvePlaceSuggestion(suggestion: PlaceSuggestion): Promise<ResolvedAddress> {
  // 1. Google Places API (New): PlacePrediction.toPlace().fetchFields()
  if (suggestion.source === 'google_places') {
    try {
      const placesLib = await getPlacesLibrary();
      let placeObj = suggestion._placePrediction?.toPlace?.() || null;
      if (!placeObj && suggestion.placeId && placesLib?.Place) {
        placeObj = new placesLib.Place({ id: suggestion.placeId });
      }

      if (placeObj?.fetchFields) {
        await placeObj.fetchFields({
          fields: ['displayName', 'formattedAddress', 'location', 'addressComponents']
        });
        // Reset session token after billable detail lookup
        currentSessionToken = null;

        if (placeObj.location) {
          const lat =
            typeof placeObj.location.lat === 'function' ? placeObj.location.lat() : placeObj.location.lat;
          const lng =
            typeof placeObj.location.lng === 'function' ? placeObj.location.lng() : placeObj.location.lng;
          const comps: any[] = placeObj.addressComponents || [];
          const findComp = (types: string[]) =>
            comps.find((c) => types.some((t) => c.types?.includes(t)))?.longText ||
            comps.find((c) => types.some((t) => c.types?.includes(t)))?.long_name ||
            '';

          const streetNum = findComp(['street_number']);
          const route = findComp(['route']);
          const area =
            findComp(['sublocality_level_1', 'sublocality', 'neighborhood']) || findComp(['locality']);
          const city = findComp(['locality', 'administrative_area_level_2']);
          const state = findComp(['administrative_area_level_1']);
          const pincode = findComp(['postal_code']);
          const country = findComp(['country']);

          const formattedAddress = placeObj.formattedAddress || suggestion.formattedAddress;
          return {
            formattedAddress,
            name: placeObj.displayName || suggestion.mainText,
            street: [streetNum, route].filter(Boolean).join(' '),
            area: area || city || 'Local Area',
            city: city || state || 'Bengaluru',
            state,
            pincode,
            country: country || 'India',
            lat,
            lng,
            placeId: suggestion.placeId,
            source: 'google_places',
            googleMapsUrl: buildGoogleMapsPlaceUrl(lat, lng, formattedAddress)
          };
        }
      }
    } catch {
      // Fall through to legacy PlacesService or fallback
    }

    // 2. Legacy PlacesService fallback
    if (suggestion.placeId && (window as any).google?.maps?.places?.PlacesService) {
      try {
        const resolved = await new Promise<ResolvedAddress | null>((resolve) => {
          const div = document.createElement('div');
          const service = new (window as any).google.maps.places.PlacesService(div);
          service.getDetails(
            {
              placeId: suggestion.placeId,
              fields: ['name', 'formatted_address', 'geometry', 'address_components']
            },
            (place: any, status: string) => {
              if (status === 'OK' && place?.geometry?.location) {
                const lat = place.geometry.location.lat();
                const lng = place.geometry.location.lng();
                const comps: any[] = place.address_components || [];
                const findComp = (types: string[]) =>
                  comps.find((c) => types.some((t) => c.types.includes(t)))?.long_name || '';

                const streetNum = findComp(['street_number']);
                const route = findComp(['route']);
                const area =
                  findComp(['sublocality_level_1', 'sublocality', 'neighborhood']) ||
                  findComp(['locality']);
                const city = findComp(['locality', 'administrative_area_level_2']);
                const state = findComp(['administrative_area_level_1']);
                const pincode = findComp(['postal_code']);
                const country = findComp(['country']);

                resolve({
                  formattedAddress: place.formatted_address || suggestion.formattedAddress,
                  name: place.name || suggestion.mainText,
                  street: [streetNum, route].filter(Boolean).join(' '),
                  area: area || city || 'Local Area',
                  city: city || state || 'Bengaluru',
                  state,
                  pincode,
                  country,
                  lat,
                  lng,
                  placeId: suggestion.placeId,
                  source: 'google_places',
                  googleMapsUrl: buildGoogleMapsPlaceUrl(lat, lng, place.formatted_address)
                });
              } else {
                resolve(null);
              }
            }
          );
        });
        if (resolved) return resolved;
      } catch {
        // Fallback below
      }
    }
  }

  // 3. Direct coordinate / Plus Code / Google Link: enrich via reverse geocoding!
  if ((suggestion.source === 'google_link' || suggestion.source === 'plus_code') && suggestion.lat && suggestion.lng) {
    const rev = await reverseGeocodeCoordinates(suggestion.lat, suggestion.lng);
    return {
      ...rev,
      name: suggestion.source === 'plus_code' ? suggestion.mainText : rev.name,
      source: suggestion.source
    };
  }

  const lat = suggestion.lat || 12.9716;
  const lng = suggestion.lng || 77.6412;

  return {
    formattedAddress: suggestion.formattedAddress,
    name: suggestion.mainText,
    street: suggestion.street || '',
    area: suggestion.area || 'Local Area',
    city: suggestion.city || 'Bengaluru',
    state: suggestion.state || '',
    pincode: suggestion.pincode || '',
    country: 'India',
    lat,
    lng,
    source:
      suggestion.source === 'overpass_live'
        ? 'overpass_live'
        : suggestion.source === 'photon'
        ? 'photon'
        : 'osm_nominatim',
    googleMapsUrl: buildGoogleMapsPlaceUrl(lat, lng, suggestion.formattedAddress)
  };
}

/**
 * Reverse geocode exact GPS coordinates [lat, lng] to registered street address, building, area & pincode
 */
export async function reverseGeocodeCoordinates(lat: number, lng: number): Promise<ResolvedAddress> {
  // 1. Try Official Google Maps Geocoder if API key is configured
  try {
    const gmapsReady = await loadGoogleMapsSDK();
    if (gmapsReady) {
      let GeocoderClass = googleGeocodingModule?.Geocoder || (window as any).google?.maps?.Geocoder;
      if (!GeocoderClass && (window as any).google?.maps?.importLibrary) {
        const mod = await (window as any).google.maps.importLibrary('geocoding');
        googleGeocodingModule = mod;
        GeocoderClass = mod?.Geocoder;
      }
      if (GeocoderClass) {
        const gRes = await new Promise<ResolvedAddress | null>((resolve) => {
          const geocoder = new GeocoderClass();
          geocoder.geocode({ location: { lat, lng } }, (results: any[], status: string) => {
            if (status === 'OK' && Array.isArray(results) && results[0]) {
              const top = results[0];
              const comps: any[] = top.address_components || [];
              const findComp = (types: string[]) =>
                comps.find((c) => types.some((t) => c.types.includes(t)))?.long_name || '';

              const premise = findComp(['premise', 'point_of_interest', 'establishment']);
              const streetNum = findComp(['street_number']);
              const route = findComp(['route']);
              const area = findComp(['sublocality_level_1', 'sublocality', 'neighborhood']);
              const city = findComp(['locality', 'administrative_area_level_2']);
              const state = findComp(['administrative_area_level_1']);
              const pincode = findComp(['postal_code']);
              const country = findComp(['country']);

              resolve({
                formattedAddress: top.formatted_address,
                name: premise || route || area || 'Selected Pin',
                street: [streetNum, route].filter(Boolean).join(' '),
                area: area || city || 'Local Area',
                city: city || state || 'Bengaluru',
                state,
                pincode,
                country,
                lat,
                lng,
                source: 'google_geocoder',
                googleMapsUrl: buildGoogleMapsPlaceUrl(lat, lng, top.formatted_address)
              });
            } else {
              resolve(null);
            }
          });
        });

        if (gRes) return gRes;
      }
    }
  } catch {
    // Fallback to Nominatim / Photon
  }

  // 2. OpenStreetMap Nominatim Reverse Geocode
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&addressdetails=1&zoom=18&namedetails=1`;
    const res = await fetch(url, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(4500)
    });
    if (res.ok) {
      const data = await res.json();
      const addr = data.address || {};
      const building =
        data.name ||
        addr.amenity ||
        addr.shop ||
        addr.building ||
        addr.office ||
        addr.house_name ||
        addr.house_number ||
        '';
      const road = addr.road || addr.pedestrian || addr.residential || '';
      const area =
        addr.suburb || addr.neighbourhood || addr.quarter || addr.city_district || addr.village || '';
      const city = addr.city || addr.town || addr.state_district || addr.county || 'Bengaluru';
      const state = addr.state || '';
      const pincode = addr.postcode || '';
      const country = addr.country || 'India';

      const cleanParts = [
        building,
        road,
        area,
        city,
        pincode ? `${state} ${pincode}`.trim() : state
      ].filter(Boolean);

      const formattedAddress =
        cleanParts.length > 0 ? Array.from(new Set(cleanParts)).join(', ') : data.display_name;

      return {
        formattedAddress: formattedAddress || `Lat: ${lat.toFixed(6)}, Lng: ${lng.toFixed(6)}`,
        name: building || road || area || 'Pinned Location',
        street: [building, road].filter(Boolean).join(', '),
        area: area || city || 'Local Area',
        city,
        state,
        pincode,
        country,
        lat,
        lng,
        source: 'osm_nominatim',
        googleMapsUrl: buildGoogleMapsPlaceUrl(lat, lng, formattedAddress)
      };
    }
  } catch {
    // Try Photon reverse
  }

  // 3. Photon Reverse Fallback
  try {
    const pUrl = `https://photon.komoot.io/reverse?lat=${lat}&lon=${lng}`;
    const res = await fetch(pUrl, { signal: AbortSignal.timeout(3500) });
    if (res.ok) {
      const json = await res.json();
      const f = json.features?.[0];
      if (f) {
        const p = f.properties || {};
        const name = p.name || p.street || p.district || 'Pinned Location';
        const area = p.district || p.suburb || p.locality || '';
        const city = p.city || p.state || 'Bengaluru';
        const formattedAddress = [p.name, p.street, area, city, p.postcode].filter(Boolean).join(', ');
        return {
          formattedAddress: formattedAddress || `Pinned Location (${lat.toFixed(6)}, ${lng.toFixed(6)})`,
          name,
          street: p.street || '',
          area: area || city,
          city,
          state: p.state || '',
          pincode: p.postcode || '',
          country: p.country || 'India',
          lat,
          lng,
          source: 'photon',
          googleMapsUrl: buildGoogleMapsPlaceUrl(lat, lng, formattedAddress)
        };
      }
    }
  } catch {
    // Coordinate fallback
  }

  return {
    formattedAddress: `Pinned Location (${lat.toFixed(6)}, ${lng.toFixed(6)})`,
    name: 'Pinned Location',
    street: '',
    area: 'Selected Area',
    city: 'Bengaluru',
    state: '',
    pincode: '',
    country: 'India',
    lat,
    lng,
    source: 'gps',
    googleMapsUrl: buildGoogleMapsPlaceUrl(lat, lng)
  };
}
