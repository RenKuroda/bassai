-- ポリゴン座標と住所カラムを追加
ALTER TABLE project_site_info
  ADD COLUMN IF NOT EXISTS polygon_coords JSONB DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS address TEXT DEFAULT '';
