-- ================================================================
-- 菁变家教平台 - Supabase 数据库建表 SQL
-- 请在 Supabase 控制台的 SQL Editor 中执行此文件
-- ================================================================

-- 启用 UUID 扩展
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ================================================================
-- 1. profiles 表 — 用户档案（教员、家长、管理员）
-- ================================================================
CREATE TABLE IF NOT EXISTS profiles (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  phone         TEXT UNIQUE NOT NULL,
  name          TEXT NOT NULL,
  role          TEXT NOT NULL CHECK (role IN ('teacher', 'parent', 'admin')),
  verify_status TEXT NOT NULL DEFAULT '未认证' CHECK (verify_status IN ('未认证', '审核中', '已认证')),
  university    TEXT,
  grade         TEXT,
  address       TEXT,
  subjects      TEXT,
  bio           TEXT,
  relationship  TEXT,
  avatar_url    TEXT,
  resume_url    TEXT,
  resume_name   TEXT,
  gender        TEXT,
  id_card       TEXT,
  wechat_id     TEXT,
  major         TEXT,
  intended_areas TEXT,
  tutoring_modes TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 自动更新 updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ================================================================
-- 2. requests 表 — 家教需求
-- ================================================================
CREATE TABLE IF NOT EXISTS requests (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  subject     TEXT NOT NULL,
  grade       TEXT NOT NULL,
  address     TEXT NOT NULL,
  notes       TEXT,
  phone       TEXT NOT NULL,
  parent_name TEXT NOT NULL,
  status      TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved')),
  child_gender TEXT,
  frequency   TEXT,
  duration    TEXT,
  schedule    TEXT,
  fee         TEXT,
  child_situation TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ================================================================
-- 3. verification_submissions 表 — 认证申请
-- ================================================================
CREATE TABLE IF NOT EXISTS verification_submissions (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  phone            TEXT NOT NULL,
  id_card_url      TEXT,
  student_card_url TEXT,
  status           TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ================================================================
-- 4. sms_codes 表 — 短信验证码（临时存储）
-- ================================================================
CREATE TABLE IF NOT EXISTS sms_codes (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  phone      TEXT NOT NULL,
  code       TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  used       BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ================================================================
-- 5. 初始化管理员账号
-- ================================================================
INSERT INTO profiles (phone, name, role, verify_status)
VALUES ('15528027808', '黄炯涛', 'admin', '已认证')
ON CONFLICT (phone) DO NOTHING;

-- ================================================================
-- 6. Row Level Security (RLS) 策略
-- ================================================================

-- profiles 表
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- 所有人可查看教员档案（公开展示）
CREATE POLICY "Public can view teacher profiles"
  ON profiles FOR SELECT
  USING (role = 'teacher');

-- 用户可查看自己的档案（通过后端 service_role key 绕过 RLS）
-- 后端使用 service_role key，具有完整权限，无需额外 RLS

-- requests 表
ALTER TABLE requests ENABLE ROW LEVEL SECURITY;

-- 所有人可查看已审核的需求
CREATE POLICY "Public can view approved requests"
  ON requests FOR SELECT
  USING (status = 'approved');

-- verification_submissions 表
ALTER TABLE verification_submissions ENABLE ROW LEVEL SECURITY;

-- ================================================================
-- 完成！请记录以下信息：
-- - Supabase URL: 在 Settings > API 中找到
-- - anon key: 在 Settings > API 中找到
-- - service_role key: 在 Settings > API 中找到（保密！）
-- ================================================================
