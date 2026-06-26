import { getSupabase } from "@/lib/supabase-server";
import { NextResponse } from "next/server";

export async function GET(request) {
  const supabase = getSupabase();
  if (!supabase) return NextResponse.json([], { status: 200 });

  const { searchParams } = new URL(request.url);
  const lat = parseFloat(searchParams.get("lat") || "12.9716");
  const lng = parseFloat(searchParams.get("lng") || "77.5946");
  const radius = parseFloat(searchParams.get("radius") || "5000");

  const { data, error } = await supabase.rpc("get_nearby_reports", {
    lat,
    lng,
    radius_meters: radius,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data);
}

export async function POST(request) {
  const supabase = getSupabase();
  if (!supabase)
    return NextResponse.json({ error: "Not configured" }, { status: 503 });

  const body = await request.json();
  const { reporter_id, lat, lng, report_type, description } = body;

  const { data, error } = await supabase
    .from("reports")
    .insert({
      reporter_id,
      location: `POINT(${lng} ${lat})`,
      report_type,
      description: description || null,
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data, { status: 201 });
}
