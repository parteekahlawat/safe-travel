"use client";
import { useEffect, useMemo, useRef } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Circle,
  useMap,
  Polyline,
} from "react-leaflet";
import L from "leaflet";
import { BANGALORE_CENTER, BANGALORE_BOUNDS, DEFAULT_ZOOM } from "@/lib/geo";
import { parseLocation } from "@/lib/geo";

const REPORT_CONF = {
  checkpoint: { label: "CP", color: "#dc2626" },
  patrol: { label: "P", color: "#ea580c" },
  speed_trap: { label: "ST", color: "#ca8a04" },
  drunk_driving: { label: "DK", color: "#be123c" },
  camera_van: { label: "CV", color: "#9f1239" },
};

const CAMERA_CONF = {
  speed: { label: "SC", color: "#d97706" },
  red_light: { label: "RL", color: "#c2410c" },
  anpr: { label: "AN", color: "#b45309" },
  cctv: { label: "CC", color: "#64748b" },
};

function createPinIcon(label, color, pulse = false) {
  const pulseHtml = pulse
    ? `<div style="
        position:absolute;
        top:-4px; left:-4px;
        width:44px; height:44px;
        border-radius:50%;
        background:${color};
        opacity:0.25;
        animation: dangerPulse 2s ease-in-out infinite;
        z-index:0;
      "></div>`
    : "";

  return L.divIcon({
    className: "custom-marker",
    html: `<div style="position:relative; width:36px; height:44px;">
      ${pulseHtml}
      <div style="
        position:relative;
        width:36px; height:36px;
        background:${color};
        border-radius:50% 50% 50% 4px;
        border:3px solid white;
        display:flex; align-items:center; justify-content:center;
        box-shadow: 0 3px 8px rgba(0,0,0,0.4);
        z-index:1;
      ">
        <span style="
          color:white;
          font-size:11px;
          font-weight:800;
          font-family:Arial,sans-serif;
          letter-spacing:0.5px;
          text-shadow: 0 1px 2px rgba(0,0,0,0.3);
        ">${label}</span>
      </div>
      <div style="
        position:absolute;
        bottom:0; left:50%;
        transform:translateX(-50%);
        width:0; height:0;
        border-left:6px solid transparent;
        border-right:6px solid transparent;
        border-top:8px solid ${color};
        z-index:1;
      "></div>
    </div>`,
    iconSize: [36, 44],
    iconAnchor: [18, 44],
  });
}

const userIcon = L.divIcon({
  className: "user-marker",
  html: `<div style="
    width: 16px;
    height: 16px;
    background: #3b82f6;
    border-radius: 50%;
    border: 3px solid white;
    box-shadow: 0 0 0 2px #3b82f6, 0 2px 8px rgba(59,130,246,0.5);
  "></div>`,
  iconSize: [16, 16],
  iconAnchor: [8, 8],
});

const dragPinIcon = L.divIcon({
  className: "custom-marker",
  html: `<div style="
    width: 36px;
    height: 36px;
    background: #dc2626;
    border-radius: 50% 50% 50% 0;
    border: 3px solid white;
    transform: rotate(-45deg);
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow: 0 3px 10px rgba(0,0,0,0.4);
  "><div style="
    transform: rotate(45deg);
    font-size: 14px;
    color: white;
    font-weight: bold;
  ">+</div></div>`,
  iconSize: [36, 36],
  iconAnchor: [18, 36],
});

function timeAgo(dateStr) {
  const mins = Math.floor((Date.now() - new Date(dateStr).getTime()) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  return `${Math.floor(mins / 60)}h ${mins % 60}m ago`;
}

function timeLeft(expiresStr) {
  const mins = Math.floor(
    (new Date(expiresStr).getTime() - Date.now()) / 60000
  );
  if (mins <= 0) return "expired";
  if (mins < 60) return `${mins}m left`;
  return `${Math.floor(mins / 60)}h ${mins % 60}m left`;
}

function geoToPositions(geometry) {
  if (!geometry?.coordinates) return [];
  const coords = geometry.coordinates;
  const positions = [];
  for (let i = 0; i < coords.length; i++) {
    const [lng, lat] = coords[i];
    if (i > 0) {
      const [prevLng, prevLat] = coords[i - 1];
      const dLat = Math.abs(lat - prevLat);
      const dLng = Math.abs(lng - prevLng);
      const gapDeg = Math.sqrt(dLat * dLat + dLng * dLng);
      if (gapDeg > 0.005) {
        positions.push(null);
      }
    }
    positions.push([lat, lng]);
  }
  return positions;
}

function RoutePolyline({ geometry, color, weight, opacity, dashArray }) {
  const positions = useMemo(() => geoToPositions(geometry), [geometry]);
  const segments = useMemo(() => {
    const segs = [];
    let current = [];
    for (const p of positions) {
      if (p === null) {
        if (current.length > 1) segs.push(current);
        current = [];
      } else {
        current.push(p);
      }
    }
    if (current.length > 1) segs.push(current);
    return segs;
  }, [positions]);

  return segments.map((seg, i) => (
    <Polyline
      key={i}
      positions={seg}
      pathOptions={{ color, weight, opacity, dashArray }}
    />
  ));
}

function FitRouteBounds({ bbox }) {
  const map = useMap();
  useEffect(() => {
    if (bbox && bbox.length === 4) {
      map.fitBounds(
        [
          [bbox[1], bbox[0]],
          [bbox[3], bbox[2]],
        ],
        { padding: [60, 60] }
      );
    }
  }, [bbox, map]);
  return null;
}

function DraggablePin({ position, onDragEnd }) {
  const markerRef = useRef(null);

  const eventHandlers = useMemo(
    () => ({
      dragend() {
        const marker = markerRef.current;
        if (marker) {
          const latlng = marker.getLatLng();
          onDragEnd({ lat: latlng.lat, lng: latlng.lng });
        }
      },
    }),
    [onDragEnd]
  );

  return (
    <Marker
      position={[position.lat, position.lng]}
      icon={dragPinIcon}
      draggable={true}
      ref={markerRef}
      eventHandlers={eventHandlers}
    >
      <Popup>Drag me to the police location</Popup>
    </Marker>
  );
}

export default function MapView({
  userPosition,
  reports,
  cameras,
  hotspots,
  normalRoute,
  safeRoute,
  activeRoute,
  onVote,
  showCameras = true,
  showHotspots = true,
  pickingLocation = false,
  pinPosition,
  onPinDrag,
}) {
  return (
    <MapContainer
      center={[BANGALORE_CENTER.lat, BANGALORE_CENTER.lng]}
      zoom={DEFAULT_ZOOM}
      maxBounds={BANGALORE_BOUNDS}
      minZoom={11}
      className="h-full w-full z-0"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />

      {userPosition && (
        <>
          <Marker
            position={[userPosition.lat, userPosition.lng]}
            icon={userIcon}
          >
            <Popup>You are here</Popup>
          </Marker>
          <Circle
            center={[userPosition.lat, userPosition.lng]}
            radius={100}
            pathOptions={{
              color: "#3b82f6",
              fillColor: "#3b82f6",
              fillOpacity: 0.1,
              weight: 1,
            }}
          />
        </>
      )}

      {pickingLocation && pinPosition && (
        <DraggablePin position={pinPosition} onDragEnd={onPinDrag} />
      )}

      {/* Active report danger zones - red glow */}
      {reports.map((report) => {
        const loc = parseLocation(report.location);
        if (!loc) return null;
        return (
          <Circle
            key={`zone-report-${report.id}`}
            center={[loc.lat, loc.lng]}
            radius={150}
            pathOptions={{
              color: "#ef4444",
              fillColor: "#ef4444",
              fillOpacity: 0.12,
              weight: 1,
              opacity: 0.3,
              dashArray: "4",
            }}
          />
        );
      })}

      {reports.map((report) => {
        const loc = parseLocation(report.location);
        if (!loc) return null;
        const conf = REPORT_CONF[report.report_type] || REPORT_CONF.patrol;
        return (
          <Marker
            key={report.id}
            position={[loc.lat, loc.lng]}
            icon={createPinIcon(conf.label, conf.color, true)}
          >
            <Popup>
              <div className="text-sm min-w-[180px]">
                <div className="font-bold capitalize mb-1">
                  {report.report_type.replace("_", " ")}
                </div>
                {report.description && (
                  <p className="text-gray-600 mb-1">{report.description}</p>
                )}
                <div className="text-xs text-gray-500 mb-2">
                  {timeAgo(report.created_at)} &middot;{" "}
                  {timeLeft(report.expires_at)}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => onVote(report.id, "up")}
                    className="px-2 py-1 bg-green-100 text-green-700 rounded text-xs hover:bg-green-200"
                  >
                    +{report.upvotes}
                  </button>
                  <button
                    onClick={() => onVote(report.id, "down")}
                    className="px-2 py-1 bg-red-100 text-red-700 rounded text-xs hover:bg-red-200"
                  >
                    -{report.downvotes}
                  </button>
                </div>
              </div>
            </Popup>
          </Marker>
        );
      })}

      {/* Camera icons */}
      {showCameras &&
        cameras.map((camera) => {
          const loc = parseLocation(camera.location);
          if (!loc) return null;
          const conf =
            CAMERA_CONF[camera.camera_type] || CAMERA_CONF.cctv;
          return (
            <Marker
              key={`cam-${camera.id}`}
              position={[loc.lat, loc.lng]}
              icon={createPinIcon(conf.label, conf.color)}
            >
              <Popup>
                <div className="text-sm">
                  <div className="font-bold">{camera.name}</div>
                  <div className="text-xs text-gray-500 capitalize">
                    {camera.camera_type.replace("_", " ")}
                    {camera.speed_limit && ` | ${camera.speed_limit} km/h`}
                  </div>
                  {camera.area && (
                    <div className="text-xs text-gray-400">{camera.area}</div>
                  )}
                </div>
              </Popup>
            </Marker>
          );
        })}

      {/* Hotspot icons */}
      {showHotspots &&
        hotspots.map((hotspot) => {
          const loc = parseLocation(hotspot.location);
          if (!loc) return null;
          return (
            <Marker
              key={`hot-${hotspot.id}`}
              position={[loc.lat, loc.lng]}
              icon={createPinIcon("HP", "#ea580c")}
            >
              <Popup>
                <div className="text-sm">
                  <div className="font-bold">{hotspot.name}</div>
                  {hotspot.typical_times && (
                    <div className="text-xs text-gray-500">
                      {hotspot.typical_times}
                    </div>
                  )}
                  <div className="text-xs text-gray-400 capitalize">
                    {hotspot.enforcement_type} | {hotspot.frequency}
                  </div>
                </div>
              </Popup>
            </Marker>
          );
        })}

      {/* Show inactive route as faded line */}
      {normalRoute && safeRoute && activeRoute === safeRoute && (
        <RoutePolyline
          geometry={normalRoute.geometry}
          color="#9ca3af" weight={3} opacity={0.3} dashArray="6"
        />
      )}
      {normalRoute && safeRoute && activeRoute === normalRoute && (
        <RoutePolyline
          geometry={safeRoute.geometry}
          color="#86efac" weight={3} opacity={0.3} dashArray="6"
        />
      )}

      {/* Active route as bold line */}
      {activeRoute && (
        <>
          <RoutePolyline
            geometry={activeRoute.geometry}
            color={activeRoute === safeRoute ? "#15803d" : "#374151"}
            weight={8} opacity={0.3}
          />
          <RoutePolyline
            geometry={activeRoute.geometry}
            color={activeRoute === safeRoute ? "#22c55e" : "#3b82f6"}
            weight={5} opacity={0.9}
          />
          <FitRouteBounds bbox={activeRoute.bbox} />
        </>
      )}

      {/* Show only normal route when no safe route */}
      {normalRoute && !safeRoute && !activeRoute && (
        <RoutePolyline
          geometry={normalRoute.geometry}
          color="#3b82f6" weight={5} opacity={0.8}
        />
      )}
    </MapContainer>
  );
}
