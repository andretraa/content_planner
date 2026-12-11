CREATE TABLE IF NOT EXISTS public.platform_metric_totals (
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  platform VARCHAR(32) NOT NULL
    CHECK (platform IN ('instagram', 'tiktok', 'threads', 'youtube')),
  followers BIGINT NOT NULL DEFAULT 0 CHECK (followers >= 0),
  tayangan BIGINT NOT NULL DEFAULT 0 CHECK (tayangan >= 0),
  PRIMARY KEY (user_id, platform)
);
