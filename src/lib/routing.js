const ORS_BASE = "https://api.openrouteservice.org/v2";

function haversineKm(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function threatToPolygon(lat, lng, radiusKm = 0.1) {
  const sides = 6;
  const coords = [];
  const latDeg = radiusKm / 111;
  const lngDeg = radiusKm / (111 * Math.cos((lat * Math.PI) / 180));

  for (let i = 0; i <= sides; i++) {
    const angle = (2 * Math.PI * i) / sides;
    coords.push([
      lng + lngDeg * Math.cos(angle),
      lat + latDeg * Math.sin(angle),
    ]);
  }
  return [coords];
}

export async function getRoute(start, end, avoidThreats = []) {
  const apiKey = process.env.NEXT_PUBLIC_ORS_API_KEY;

  const coordinates = [
    [start.lng, start.lat],
    [end.lng, end.lat],
  ];

  const body = {
    coordinates,
    instructions: true,
    language: "en",
    radiuses: [1000, 1000],
  };

  if (avoidThreats.length > 0) {
    const polygons = avoidThreats.map((t) => threatToPolygon(t.lat, t.lng, 0.1));
    body.options = {
      avoid_polygons: {
        type: "MultiPolygon",
        coordinates: polygons,
      },
    };
  }

  const res = await fetch(`${ORS_BASE}/directions/driving-car/geojson`, {
    method: "POST",
    headers: {
      Authorization: apiKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    let msg = `ORS API error: ${res.status}`;
    try {
      const errData = await res.json();
      if (errData.error?.message) msg = errData.error.message;
    } catch {}
    throw new Error(msg);
  }

  const data = await res.json();
  const feature = data.features[0];
  const props = feature.properties;

  const steps = (props.segments || []).flatMap((seg) =>
    (seg.steps || []).map((step) => ({
      instruction: step.instruction,
      distance: step.distance,
      duration: step.duration,
      type: step.type,
      name: step.name || "",
      wayPoints: step.way_points,
    }))
  );

  return {
    geometry: feature.geometry,
    distance: props.summary.distance,
    duration: props.summary.duration,
    steps,
    bbox: feature.bbox,
  };
}

export function findThreatsOnRoute(routeGeometry, threatPoints, thresholdKm = 0.1) {
  const coords = routeGeometry.coordinates;
  return threatPoints.filter((threat) =>
    coords.some(
      (c) => haversineKm(threat.lat, threat.lng, c[1], c[0]) < thresholdKm
    )
  );
}

export function getStepIcon(type) {
  const icons = {
    0: "→",
    1: "→",
    2: "↗",
    3: "↘",
    4: "↖",
    5: "↗",
    6: "↑",
    7: "↺",
    8: "↺",
    9: "↩",
    10: "🏁",
    11: "🚀",
    12: "←",
    13: "→",
  };
  return icons[type] || "→";
}
