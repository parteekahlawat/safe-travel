const { createClient } = require("@supabase/supabase-js");

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

const HOTSPOTS = [
  // Major enforcement junctions
  {
    lat: 12.9170, lng: 77.6227,
    name: "Silk Board Junction",
    area: "Silk Board",
    typical_times: "Weekdays 8-10am, 5-8pm",
    enforcement_type: "checkpoint",
    frequency: "daily",
  },
  {
    lat: 13.0102, lng: 77.6498,
    name: "KR Puram Junction",
    area: "KR Puram",
    typical_times: "Weekdays 8-10am, 5-8pm",
    enforcement_type: "checkpoint",
    frequency: "daily",
  },
  {
    lat: 13.0358, lng: 77.5970,
    name: "Hebbal Flyover",
    area: "Hebbal",
    typical_times: "Weekdays 7-10am, 5-9pm",
    enforcement_type: "checkpoint",
    frequency: "daily",
  },
  {
    lat: 12.9563, lng: 77.7008,
    name: "Marathahalli ORR Junction",
    area: "Marathahalli",
    typical_times: "Weekdays 8-10am, 5-8pm",
    enforcement_type: "checkpoint",
    frequency: "daily",
  },
  {
    lat: 12.9340, lng: 77.6116,
    name: "Hosur Road - Madiwala",
    area: "Madiwala",
    typical_times: "Weekdays 7-10am, 4-8pm",
    enforcement_type: "checkpoint",
    frequency: "daily",
  },
  {
    lat: 12.8457, lng: 77.6602,
    name: "Electronic City Toll",
    area: "Electronic City",
    typical_times: "Weekdays 7-10am, 5-8pm",
    enforcement_type: "checkpoint",
    frequency: "daily",
  },
  {
    lat: 12.9990, lng: 77.5910,
    name: "Mekhri Circle",
    area: "Mekhri Circle",
    typical_times: "Weekdays 8-10am, 5-8pm; Weekends sporadic",
    enforcement_type: "checkpoint",
    frequency: "daily",
  },
  {
    lat: 12.9060, lng: 77.5860,
    name: "Bommanahalli Junction",
    area: "Bommanahalli",
    typical_times: "Weekdays 7-10am, 4-8pm",
    enforcement_type: "checkpoint",
    frequency: "daily",
  },
  {
    lat: 12.9420, lng: 77.6150,
    name: "HSR Layout Main Road",
    area: "HSR Layout",
    typical_times: "Evenings 6-10pm, weekends",
    enforcement_type: "general",
    frequency: "weekly",
  },

  // Drunk driving check areas
  {
    lat: 12.9757, lng: 77.6069,
    name: "MG Road",
    area: "MG Road",
    typical_times: "Fri-Sat 10pm-2am",
    enforcement_type: "drunk_driving",
    frequency: "weekly",
  },
  {
    lat: 12.9710, lng: 77.6070,
    name: "Brigade Road",
    area: "Brigade Road",
    typical_times: "Fri-Sat 10pm-2am",
    enforcement_type: "drunk_driving",
    frequency: "weekly",
  },
  {
    lat: 12.9740, lng: 77.6090,
    name: "Church Street",
    area: "Church Street",
    typical_times: "Fri-Sat 10pm-2am",
    enforcement_type: "drunk_driving",
    frequency: "weekly",
  },
  {
    lat: 12.9352, lng: 77.6245,
    name: "Koramangala 80 Feet Road",
    area: "Koramangala",
    typical_times: "Fri-Sat 10pm-2am",
    enforcement_type: "drunk_driving",
    frequency: "weekly",
  },
  {
    lat: 12.9784, lng: 77.6408,
    name: "Indiranagar 100 Feet Road",
    area: "Indiranagar",
    typical_times: "Fri-Sat 10pm-2am",
    enforcement_type: "drunk_driving",
    frequency: "weekly",
  },
  {
    lat: 12.9580, lng: 77.6500,
    name: "Jeevan Bima Nagar",
    area: "Jeevan Bima Nagar",
    typical_times: "Fri-Sat 10pm-1am",
    enforcement_type: "drunk_driving",
    frequency: "weekly",
  },
  {
    lat: 12.9260, lng: 77.6760,
    name: "Bellandur Junction",
    area: "Bellandur",
    typical_times: "Fri-Sat 10pm-1am",
    enforcement_type: "drunk_driving",
    frequency: "weekly",
  },

  // Speed enforcement areas
  {
    lat: 12.8500, lng: 77.5200,
    name: "NICE Road Expressway",
    area: "NICE Road",
    typical_times: "Random, usually weekday mornings",
    enforcement_type: "speed",
    frequency: "weekly",
  },
  {
    lat: 13.1500, lng: 77.5700,
    name: "KIA Expressway",
    area: "Airport Road",
    typical_times: "Random, speed cameras active 24/7",
    enforcement_type: "speed",
    frequency: "daily",
  },
  {
    lat: 12.8300, lng: 77.6400,
    name: "Bengaluru-Mysuru Expressway Entry",
    area: "Mysuru Road",
    typical_times: "Weekends and holidays",
    enforcement_type: "speed",
    frequency: "weekly",
  },

  // Accident black spot enforcement
  {
    lat: 12.9950, lng: 77.5600,
    name: "Banaswadi Junction",
    area: "Banaswadi",
    typical_times: "Peak hours",
    enforcement_type: "general",
    frequency: "daily",
  },
  {
    lat: 12.9600, lng: 77.6480,
    name: "HAL Airport Road",
    area: "HAL",
    typical_times: "Peak hours",
    enforcement_type: "general",
    frequency: "daily",
  },
  {
    lat: 13.0250, lng: 77.6380,
    name: "Hennur Junction",
    area: "Hennur",
    typical_times: "Peak hours",
    enforcement_type: "general",
    frequency: "daily",
  },
];

async function seed() {
  console.log(`Seeding ${HOTSPOTS.length} hotspots...`);

  for (const hs of HOTSPOTS) {
    const { error } = await supabase.from("hotspots").insert({
      location: `POINT(${hs.lng} ${hs.lat})`,
      name: hs.name,
      area: hs.area,
      typical_times: hs.typical_times,
      enforcement_type: hs.enforcement_type,
      frequency: hs.frequency,
    });

    if (error) {
      console.error(`Failed to insert ${hs.name}:`, error.message);
    } else {
      console.log(`  + ${hs.name}`);
    }
  }

  console.log("Hotspot seeding complete!");
}

seed().catch(console.error);
