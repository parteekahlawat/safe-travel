export const BANGALORE_CENTER = { lat: 12.9716, lng: 77.5946 };
export const BANGALORE_BOUNDS = [
  [12.75, 77.35],
  [13.2, 77.85],
];
export const DEFAULT_ZOOM = 13;

export function distanceKm(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function toRad(deg) {
  return (deg * Math.PI) / 180;
}

function parseWkbHexPoint(hex) {
  // WKB hex for POINT with SRID 4326: 0101000020E6100000 + 16 hex chars (lng) + 16 hex chars (lat)
  const sridHeader = /^0101000020e6100000/i;
  if (!sridHeader.test(hex) || hex.length !== 50) return null;
  const buf = new Uint8Array(16);
  for (let i = 0; i < 16; i++) {
    buf[i] = parseInt(hex.substr(18 + i * 2, 2), 16);
  }
  const dv = new DataView(buf.buffer);
  const lng = dv.getFloat64(0, true);
  const lat = dv.getFloat64(8, true);
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
  return { lat, lng };
}

export function parseLocation(geography) {
  if (!geography) return null;
  if (typeof geography === "string") {
    const match = geography.match(/POINT\(([-\d.]+) ([-\d.]+)\)/);
    if (match) return { lng: parseFloat(match[1]), lat: parseFloat(match[2]) };
    const wkb = parseWkbHexPoint(geography);
    if (wkb) return wkb;
  }
  if (geography.coordinates) {
    return { lng: geography.coordinates[0], lat: geography.coordinates[1] };
  }
  return null;
}
