CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  area TEXT NOT NULL,
  backup_type TEXT NOT NULL DEFAULT 'none'
    CHECK (backup_type IN ('inverter','solar','generator','power bank','none')),
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user','admin')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS reports (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  area TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('on','outage','low_voltage')),
  notes TEXT,
  verified BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS confirmations (
  user_id INT REFERENCES users(id) ON DELETE CASCADE,
  report_id INT REFERENCES reports(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, report_id)
);

CREATE TABLE IF NOT EXISTS tips (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  category TEXT NOT NULL,
  is_official BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS bookmarks (
  user_id INT REFERENCES users(id) ON DELETE CASCADE,
  tip_id INT REFERENCES tips(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, tip_id)
);
