-- 伐採工事積算アプリ 初期マイグレーション
-- ====================================

-- UUIDエクステンション
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ====================================
-- トランザクション系テーブル
-- ====================================

-- ユーザー
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email TEXT UNIQUE NOT NULL,
  name TEXT,
  role TEXT DEFAULT 'user' CHECK (role IN ('admin', 'user')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 案件
CREATE TABLE projects (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  client TEXT,
  status TEXT DEFAULT 'draft' CHECK (status IN ('draft', 'submitted', 'approved')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 現場基本情報
CREATE TABLE project_site_info (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  project_id UUID UNIQUE REFERENCES projects(id) ON DELETE CASCADE,
  site_name TEXT,
  estimate_date DATE,
  area_m2 DECIMAL(10,2),
  species TEXT,
  task_type TEXT,
  task_scope TEXT,
  equipment TEXT,
  tree_spacing_m DECIMAL(5,2),
  dump_type TEXT,
  level TEXT,
  pace_rate DECIMAL(10,2),
  base_days INTEGER,
  base_hours DECIMAL(10,2),
  irregular_hours DECIMAL(10,2),
  total_hours DECIMAL(10,2),
  required_days INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 樹木入力行（10行）
CREATE TABLE project_tree_inputs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
  row_order INTEGER NOT NULL CHECK (row_order BETWEEN 1 AND 10),
  species TEXT,
  count INTEGER DEFAULT 0,
  height_m DECIMAL(5,2),
  diameter_mm INTEGER,
  crown_width TEXT,
  branch_density TEXT,
  soil_attachment TEXT,
  -- 計算結果
  cylinder_volume DECIMAL(10,4),
  trunk_weight_percent DECIMAL(5,4),
  branch_weight_percent DECIMAL(5,4),
  root_weight_percent DECIMAL(5,4),
  trunk_weight_per_unit DECIMAL(10,4),
  branch_weight_per_unit DECIMAL(10,4),
  root_weight_per_unit DECIMAL(10,4),
  total_weight DECIMAL(10,4),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(project_id, row_order)
);

-- ダンプ換算結果
CREATE TABLE project_dump_calcs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
  part TEXT NOT NULL CHECK (part IN ('幹', '枝葉', '根')),
  weight_t DECIMAL(10,4),
  gravity_basis TEXT CHECK (gravity_basis IN ('生木', '乾燥')),
  specific_gravity DECIMAL(5,2),
  actual_volume DECIMAL(10,4),
  void_coeff DECIMAL(5,2),
  transport_vol DECIMAL(10,4),
  trucks_2t INTEGER DEFAULT 0,
  trucks_4t INTEGER DEFAULT 0,
  trucks_10t INTEGER DEFAULT 0,
  note TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(project_id, part)
);

-- ダンプ決定（手入力）
CREATE TABLE project_dump_decisions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
  part TEXT NOT NULL CHECK (part IN ('幹', '枝葉', '根')),
  truck_2t INTEGER DEFAULT 0,
  truck_4t INTEGER DEFAULT 0,
  truck_10t INTEGER DEFAULT 0,
  planned_m3 DECIMAL(10,2),
  planned_t DECIMAL(10,2),
  actual_m3 DECIMAL(10,2),
  actual_t DECIMAL(10,2),
  diff_value DECIMAL(10,2),
  judgment TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(project_id, part)
);

-- 原価項目
CREATE TABLE project_cost_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
  category TEXT NOT NULL,
  item TEXT NOT NULL,
  unit_price INTEGER,
  quantity DECIMAL(10,2),
  unit TEXT,
  amount INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- イレギュラー工種入力
CREATE TABLE project_irregulars (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
  task_name TEXT NOT NULL,
  count INTEGER DEFAULT 0,
  hours_per_unit DECIMAL(5,2),
  subtotal_hours DECIMAL(10,2),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(project_id, task_name)
);

-- 現場条件チェック
CREATE TABLE project_site_checks (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
  condition_name TEXT NOT NULL,
  is_applicable BOOLEAN DEFAULT FALSE,
  impact TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(project_id, condition_name)
);

-- ====================================
-- マスタ系テーブル
-- ====================================

-- 樹種係数マスタ
CREATE TABLE m_species_coefficients (
  id SERIAL PRIMARY KEY,
  species TEXT UNIQUE NOT NULL,
  trunk_coeff DECIMAL(5,3) NOT NULL,
  branch_coeff DECIMAL(5,3) NOT NULL,
  root_coeff DECIMAL(5,3) NOT NULL,
  total_coeff DECIMAL(5,3) NOT NULL,
  trunk_void DECIMAL(3,1) NOT NULL,
  branch_void DECIMAL(3,1) NOT NULL,
  root_void DECIMAL(3,1) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 樹冠幅補正マスタ
CREATE TABLE m_crown_corrections (
  id SERIAL PRIMARY KEY,
  label TEXT UNIQUE NOT NULL,
  correction_value DECIMAL(4,2) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 詰まり補正マスタ
CREATE TABLE m_density_corrections (
  id SERIAL PRIMARY KEY,
  label TEXT UNIQUE NOT NULL,
  correction_value DECIMAL(4,2) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 土付き補正マスタ
CREATE TABLE m_soil_corrections (
  id SERIAL PRIMARY KEY,
  label TEXT UNIQUE NOT NULL,
  correction_value DECIMAL(4,2) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 比重マスタ
CREATE TABLE m_specific_gravity (
  id SERIAL PRIMARY KEY,
  key TEXT UNIQUE NOT NULL,
  value DECIMAL(4,2) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ダンプ積載特性マスタ
CREATE TABLE m_dump_specs (
  id SERIAL PRIMARY KEY,
  truck_size TEXT NOT NULL CHECK (truck_size IN ('2t', '4t', '10t')),
  part_key TEXT NOT NULL,
  weight_limit DECIMAL(4,1) NOT NULL,
  volume_limit INTEGER NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(truck_size, part_key)
);

-- 歩掛りマスタ
CREATE TABLE m_pace_rates (
  id SERIAL PRIMARY KEY,
  lookup_key TEXT UNIQUE NOT NULL,
  species TEXT,
  task_type TEXT,
  task_scope TEXT,
  level TEXT,
  equipment TEXT,
  m2_per_day DECIMAL(10,2) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 単価マスタ
CREATE TABLE m_unit_prices (
  id SERIAL PRIMARY KEY,
  category TEXT NOT NULL,
  item TEXT UNIQUE NOT NULL,
  unit_price INTEGER NOT NULL,
  unit TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- イレギュラー工種マスタ
CREATE TABLE m_irregular_tasks (
  id SERIAL PRIMARY KEY,
  task_name TEXT UNIQUE NOT NULL,
  hours_per_unit DECIMAL(4,2) NOT NULL,
  required_equipment TEXT[],
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ====================================
-- インデックス
-- ====================================

CREATE INDEX idx_projects_user_id ON projects(user_id);
CREATE INDEX idx_projects_status ON projects(status);
CREATE INDEX idx_project_tree_inputs_project_id ON project_tree_inputs(project_id);
CREATE INDEX idx_project_dump_calcs_project_id ON project_dump_calcs(project_id);
CREATE INDEX idx_project_cost_items_project_id ON project_cost_items(project_id);
CREATE INDEX idx_m_pace_rates_lookup_key ON m_pace_rates(lookup_key);

-- ====================================
-- updated_at 自動更新トリガー
-- ====================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_projects_updated_at
  BEFORE UPDATE ON projects
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
