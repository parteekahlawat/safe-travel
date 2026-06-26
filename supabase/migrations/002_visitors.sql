-- Anonymous visitor tracking (collected when location is granted)
CREATE TABLE visitors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  fingerprint TEXT UNIQUE,
  location GEOGRAPHY(POINT, 4326),
  user_agent TEXT,
  platform TEXT,
  language TEXT,
  screen_width INT,
  screen_height INT,
  device_memory FLOAT,
  hardware_concurrency INT,
  connection_type TEXT,
  timezone TEXT,
  referrer TEXT,
  visits INT DEFAULT 1,
  first_seen TIMESTAMPTZ DEFAULT NOW(),
  last_seen TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_visitors_location ON visitors USING GIST(location);
CREATE INDEX idx_visitors_fingerprint ON visitors(fingerprint);
CREATE INDEX idx_visitors_last_seen ON visitors(last_seen DESC);

-- RLS
ALTER TABLE visitors ENABLE ROW LEVEL SECURITY;

-- Anyone can insert/update (anonymous visitors)
CREATE POLICY "Anyone can insert visitors" ON visitors FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can update visitors" ON visitors FOR UPDATE USING (true);
CREATE POLICY "Anyone can view visitors" ON visitors FOR SELECT USING (true);
