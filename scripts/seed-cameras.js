const { createClient } = require("@supabase/supabase-js");

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

const CAMERAS = [
  // ANPR Cameras
  { lat: 13.0358, lng: 77.5970, name: "Hebbal Junction ANPR", camera_type: "anpr", area: "Hebbal" },
  { lat: 13.0102, lng: 77.6498, name: "KR Puram Junction ANPR", camera_type: "anpr", area: "KR Puram" },
  { lat: 12.9170, lng: 77.6227, name: "Silk Board Junction ANPR", camera_type: "anpr", area: "Silk Board" },
  { lat: 13.0527, lng: 77.5887, name: "Kodigehalli ANPR", camera_type: "anpr", area: "Kodigehalli" },
  { lat: 12.9757, lng: 77.6069, name: "MG Road ANPR", camera_type: "anpr", area: "MG Road" },
  { lat: 12.9340, lng: 77.6116, name: "Hosur Road ANPR", camera_type: "anpr", area: "Hosur Road" },
  { lat: 12.9563, lng: 77.7008, name: "ORR Marathahalli ANPR", camera_type: "anpr", area: "Marathahalli" },
  { lat: 12.9784, lng: 77.6408, name: "Indiranagar 100ft Road ANPR", camera_type: "anpr", area: "Indiranagar" },
  { lat: 12.9698, lng: 77.7500, name: "Whitefield ANPR", camera_type: "anpr", area: "Whitefield" },
  { lat: 12.8457, lng: 77.6602, name: "Electronic City Expressway ANPR", camera_type: "anpr", area: "Electronic City" },
  { lat: 12.9540, lng: 77.5650, name: "Balekundri Junction ANPR", camera_type: "anpr", area: "Balekundri" },
  { lat: 12.9800, lng: 77.5933, name: "Cubbon Road ANPR", camera_type: "anpr", area: "Cubbon Park" },
  { lat: 12.9850, lng: 77.5880, name: "High Grounds ANPR", camera_type: "anpr", area: "High Grounds" },

  // Red Light / RLVD Cameras
  { lat: 12.9960, lng: 77.5780, name: "Coffee Board Junction RLVD", camera_type: "red_light", area: "Coffee Board" },
  { lat: 12.9870, lng: 77.5690, name: "Basaveshwara Circle RLVD", camera_type: "red_light", area: "Basaveshwara Circle" },
  { lat: 12.9560, lng: 77.5960, name: "BMTC Shantinagar Junction RLVD", camera_type: "red_light", area: "Shantinagar" },
  { lat: 12.9450, lng: 77.6130, name: "Adugodi Junction RLVD", camera_type: "red_light", area: "Adugodi" },
  { lat: 12.9520, lng: 77.6200, name: "Ejipura Junction RLVD", camera_type: "red_light", area: "Ejipura" },
  { lat: 12.9757, lng: 77.6069, name: "MG Road - Brigade Road Junction RLVD", camera_type: "red_light", area: "MG Road" },
  { lat: 13.0050, lng: 77.6550, name: "KR Puram - Battarahalli Junction RLVD", camera_type: "red_light", area: "KR Puram" },
  { lat: 12.9880, lng: 77.5820, name: "Chalukya Junction RLVD", camera_type: "red_light", area: "Chalukya" },
  { lat: 12.9480, lng: 77.5870, name: "ASC Center Junction RLVD", camera_type: "red_light", area: "ASC Center" },
  { lat: 13.0120, lng: 77.6440, name: "TC Palya Junction RLVD", camera_type: "red_light", area: "TC Palya" },
  { lat: 12.9180, lng: 77.5630, name: "Parappana Agrahara Junction RLVD", camera_type: "red_light", area: "Parappana Agrahara" },
  { lat: 13.1020, lng: 77.5890, name: "NES Junction Yelahanka RLVD", camera_type: "red_light", area: "Yelahanka" },
  { lat: 13.0480, lng: 77.5690, name: "Doddaballapur Road Junction RLVD", camera_type: "red_light", area: "Doddaballapur Road" },

  // Speed Cameras
  { lat: 13.0200, lng: 77.5100, name: "Tumkur Road Speed Camera", camera_type: "speed", speed_limit: 40, area: "Tumkur Road" },
  { lat: 13.0250, lng: 77.5110, name: "Tumkur Road Speed Camera 2", camera_type: "speed", speed_limit: 40, area: "Tumkur Road" },
  { lat: 13.0300, lng: 77.5120, name: "Tumkur Road Speed Camera 3", camera_type: "speed", speed_limit: 40, area: "Tumkur Road" },
  { lat: 13.0400, lng: 77.5940, name: "Bellary Road Speed Camera", camera_type: "speed", speed_limit: 80, area: "Bellary Road" },
  { lat: 12.9200, lng: 77.5200, name: "NICE Ring Road Speed Camera 1", camera_type: "speed", speed_limit: 80, area: "NICE Road" },
  { lat: 12.9100, lng: 77.5100, name: "NICE Ring Road Speed Camera 2", camera_type: "speed", speed_limit: 80, area: "NICE Road" },
  { lat: 12.9000, lng: 77.5000, name: "NICE Ring Road Speed Camera 3", camera_type: "speed", speed_limit: 80, area: "NICE Road" },
  { lat: 12.8900, lng: 77.4900, name: "NICE Ring Road Speed Camera 4", camera_type: "speed", speed_limit: 80, area: "NICE Road" },
  { lat: 12.8800, lng: 77.5300, name: "NICE Ring Road Speed Camera 5", camera_type: "speed", speed_limit: 120, area: "NICE Road" },
  { lat: 12.8700, lng: 77.5400, name: "NICE Ring Road Speed Camera 6", camera_type: "speed", speed_limit: 120, area: "NICE Road" },
  { lat: 13.0500, lng: 77.5860, name: "Kodigehalli Road Speed Camera", camera_type: "speed", speed_limit: 30, area: "Kodigehalli" },

  // Major CCTV locations
  { lat: 12.9767, lng: 77.5993, name: "Dickenson Road CCTV", camera_type: "cctv", area: "Dickenson Road" },
  { lat: 12.9710, lng: 77.6070, name: "Brigade Road CCTV", camera_type: "cctv", area: "Brigade Road" },
  { lat: 12.9830, lng: 77.5930, name: "Palace Road CCTV", camera_type: "cctv", area: "Palace Road" },
  { lat: 12.9600, lng: 77.6480, name: "HAL Old Airport Road CCTV", camera_type: "cctv", area: "HAL Airport Road" },
  { lat: 12.9550, lng: 77.5850, name: "Langford Road CCTV", camera_type: "cctv", area: "Langford Road" },
];

async function seed() {
  console.log(`Seeding ${CAMERAS.length} cameras...`);

  for (const cam of CAMERAS) {
    const { error } = await supabase.from("cameras").insert({
      location: `POINT(${cam.lng} ${cam.lat})`,
      name: cam.name,
      camera_type: cam.camera_type,
      speed_limit: cam.speed_limit || null,
      area: cam.area,
      source: "manual",
      active: true,
    });

    if (error) {
      console.error(`Failed to insert ${cam.name}:`, error.message);
    } else {
      console.log(`  + ${cam.name}`);
    }
  }

  console.log("Camera seeding complete!");
}

seed().catch(console.error);
