import { NextResponse } from "next/server";

const ORS_BASE = "https://api.openrouteservice.org/v2";

export async function POST(request) {
  const body = await request.json();
  const { start, end, avoid_polygons } = body;

  const orsBody = {
    coordinates: [
      [start.lng, start.lat],
      [end.lng, end.lat],
    ],
  };

  if (avoid_polygons && avoid_polygons.length > 0) {
    orsBody.options = {
      avoid_polygons: {
        type: "MultiPolygon",
        coordinates: avoid_polygons,
      },
    };
  }

  const res = await fetch(`${ORS_BASE}/directions/driving-car/geojson`, {
    method: "POST",
    headers: {
      Authorization: process.env.NEXT_PUBLIC_ORS_API_KEY,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(orsBody),
  });

  if (!res.ok) {
    const errorText = await res.text();
    return NextResponse.json(
      { error: `Routing failed: ${errorText}` },
      { status: res.status }
    );
  }

  const data = await res.json();
  return NextResponse.json(data);
}
