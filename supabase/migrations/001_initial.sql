-- Enable PostGIS extension
CREATE EXTENSION IF NOT EXISTS postgis;

-- User profiles (extends Supabase Auth)
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name TEXT,
  reliability_score FLOAT DEFAULT 5.0,
  total_reports INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Fixed cameras and checkpoints (seed data)
CREATE TABLE cameras (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  location GEOGRAPHY(POINT, 4326),
  name TEXT NOT NULL,
  camera_type TEXT NOT NULL CHECK (camera_type IN ('speed', 'red_light', 'anpr', 'cctv')),
  speed_limit INT,
  area TEXT,
  source TEXT CHECK (source IN ('scdb', 'opencity', 'osm', 'btp', 'manual')),
  active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_cameras_location ON cameras USING GIST(location);

-- User-reported police sightings (real-time)
CREATE TABLE reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  location GEOGRAPHY(POINT, 4326) NOT NULL,
  report_type TEXT NOT NULL CHECK (report_type IN ('checkpoint', 'patrol', 'speed_trap', 'drunk_driving', 'camera_van')),
  description TEXT,
  upvotes INT DEFAULT 0,
  downvotes INT DEFAULT 0,
  confidence FLOAT DEFAULT 0.5,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ DEFAULT (NOW() + INTERVAL '1 hour')
);
CREATE INDEX idx_reports_location ON reports USING GIST(location);
CREATE INDEX idx_reports_expires ON reports(expires_at);

-- Votes tracking (prevent duplicate votes)
CREATE TABLE votes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id UUID REFERENCES reports(id) ON DELETE CASCADE,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  vote_type TEXT NOT NULL CHECK (vote_type IN ('up', 'down')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(report_id, user_id)
);

-- Known enforcement hotspots (pattern-based)
CREATE TABLE hotspots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  location GEOGRAPHY(POINT, 4326) NOT NULL,
  name TEXT NOT NULL,
  area TEXT,
  typical_times TEXT,
  enforcement_type TEXT CHECK (enforcement_type IN ('checkpoint', 'speed', 'drunk_driving', 'general')),
  frequency TEXT CHECK (frequency IN ('daily', 'weekly', 'occasional', 'seasonal')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_hotspots_location ON hotspots USING GIST(location);

-- Enable Realtime for reports table
ALTER PUBLICATION supabase_realtime ADD TABLE reports;

-- RLS policies
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE cameras ENABLE ROW LEVEL SECURITY;
ALTER TABLE reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE hotspots ENABLE ROW LEVEL SECURITY;

-- Public read access to cameras, reports, hotspots
CREATE POLICY "Anyone can view cameras" ON cameras FOR SELECT USING (true);
CREATE POLICY "Anyone can insert cameras" ON cameras FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can view active reports" ON reports FOR SELECT USING (expires_at > NOW());
CREATE POLICY "Anyone can view hotspots" ON hotspots FOR SELECT USING (true);
CREATE POLICY "Anyone can insert hotspots" ON hotspots FOR INSERT WITH CHECK (true);

-- Anyone can create reports (anonymous or authenticated)
CREATE POLICY "Anyone can create reports" ON reports
  FOR INSERT WITH CHECK (true);

-- Anyone can update report votes
CREATE POLICY "Anyone can update reports" ON reports
  FOR UPDATE USING (true);

-- Authenticated users can vote
CREATE POLICY "Authenticated users can vote" ON votes
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can see their own votes" ON votes
  FOR SELECT USING (auth.uid() = user_id);

-- Profile policies
CREATE POLICY "Users can view any profile" ON profiles FOR SELECT USING (true);
CREATE POLICY "Users can update own profile" ON profiles
  FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users can insert own profile" ON profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

-- Function to auto-create profile on signup
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO profiles (id, display_name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', 'Anonymous'));
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- Function to get nearby reports
CREATE OR REPLACE FUNCTION get_nearby_reports(
  lat FLOAT,
  lng FLOAT,
  radius_meters FLOAT DEFAULT 5000
)
RETURNS SETOF reports AS $$
BEGIN
  RETURN QUERY
  SELECT *
  FROM reports
  WHERE ST_DWithin(
    location,
    ST_SetSRID(ST_MakePoint(lng, lat), 4326)::geography,
    radius_meters
  )
  AND expires_at > NOW()
  ORDER BY created_at DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get nearby cameras
CREATE OR REPLACE FUNCTION get_nearby_cameras(
  lat FLOAT,
  lng FLOAT,
  radius_meters FLOAT DEFAULT 5000
)
RETURNS SETOF cameras AS $$
BEGIN
  RETURN QUERY
  SELECT *
  FROM cameras
  WHERE active = true
  AND ST_DWithin(
    location,
    ST_SetSRID(ST_MakePoint(lng, lat), 4326)::geography,
    radius_meters
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
