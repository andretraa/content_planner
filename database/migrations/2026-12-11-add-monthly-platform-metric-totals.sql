CREATE TABLE IF NOT EXISTS public.platform_metric_monthly_totals (
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  target_month VARCHAR(7) NOT NULL
    CHECK (target_month ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'),
  platform VARCHAR(32) NOT NULL
    CHECK (platform IN ('instagram', 'tiktok', 'threads', 'youtube')),
  followers BIGINT NOT NULL DEFAULT 0 CHECK (followers >= 0),
  tayangan BIGINT NOT NULL DEFAULT 0 CHECK (tayangan >= 0),
  PRIMARY KEY (user_id, target_month, platform)
);
