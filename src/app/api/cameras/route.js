import { getSupabase } from "@/lib/supabase-server";
import { NextResponse } from "next/server";

export async function GET(request) {
  const supabase = getSupabase();
  if (!supabase) return NextResponse.json([], { status: 200 });

  const { searchParams } = new URL(request.url);
  const lat = parseFloat(searchParams.get("lat") || "12.9716");
  const lng = parseFloat(searchParams.get("lng") || "77.5946");
  const radius = parseFloat(searchParams.get("radius") || "10000");

  const { data, error } = await supabase.rpc("get_nearby_cameras", {
    lat,
    lng,
    radius_meters: radius,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data);
}
