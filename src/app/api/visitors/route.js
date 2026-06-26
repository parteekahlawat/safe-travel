import { getSupabase } from "@/lib/supabase-server";
import { NextResponse } from "next/server";

export async function POST(request) {
  const supabase = getSupabase();
  if (!supabase) return NextResponse.json({ ok: false }, { status: 200 });

  try {
    const body = await request.json();
    const {
      fingerprint,
      lat,
      lng,
      userAgent,
      platform,
      language,
      screenWidth,
      screenHeight,
      deviceMemory,
      hardwareConcurrency,
      connectionType,
      timezone,
      referrer,
    } = body;

    if (!fingerprint || !lat || !lng) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const location = `POINT(${lng} ${lat})`;

    const { data: existing } = await supabase
      .from("visitors")
      .select("id, visits")
      .eq("fingerprint", fingerprint)
      .single();

    if (existing) {
      await supabase
        .from("visitors")
        .update({
          location,
          last_seen: new Date().toISOString(),
          visits: (existing.visits || 1) + 1,
          user_agent: userAgent,
          connection_type: connectionType,
        })
        .eq("id", existing.id);
    } else {
      await supabase.from("visitors").insert({
        fingerprint,
        location,
        user_agent: userAgent,
        platform,
        language,
        screen_width: screenWidth,
        screen_height: screenHeight,
        device_memory: deviceMemory,
        hardware_concurrency: hardwareConcurrency,
        connection_type: connectionType,
        timezone,
        referrer,
      });
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Failed to track visitor" }, { status: 500 });
  }
}
