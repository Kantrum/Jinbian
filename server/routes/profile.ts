import { Router, Request, Response } from 'express';
import supabase from '../lib/supabase.js';
import { requireAuth, generateToken } from '../lib/auth.js';

const router = Router();

// GET /api/profile — 获取当前用户档案
router.get('/', requireAuth, async (req: Request, res: Response): Promise<void> => {
  const user = (req as any).user;

  const { data: profile, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('phone', user.phone)
    .single();

  if (error || !profile) {
    res.status(404).json({ error: '档案不存在' });
    return;
  }

  res.json({
    phone: profile.phone,
    name: profile.name,
    role: profile.role,
    verifyStatus: profile.verify_status,
    university: profile.university,
    grade: profile.grade,
    address: profile.address,
    subjects: profile.subjects,
    bio: profile.bio,
    relationship: profile.relationship,
    avatarUrl: profile.avatar_url,
    resumeUrl: profile.resume_url,
    resumeName: profile.resume_name,
    gender: profile.gender,
    idCard: profile.id_card,
    wechatId: profile.wechat_id,
    major: profile.major,
    intendedAreas: profile.intended_areas,
    tutoringModes: profile.tutoring_modes,
    createdAt: profile.created_at,
  });
});

// POST /api/profile — 创建或更新档案
router.post('/', requireAuth, async (req: Request, res: Response): Promise<void> => {
  const user = (req as any).user;
  const { name, role, university, grade, address, subjects, bio, relationship, avatarUrl, resumeUrl, resumeName, gender, idCard, wechatId, major, intendedAreas, tutoringModes } = req.body;

  if (!name || !role) {
    res.status(400).json({ error: '姓名和角色不能为空' });
    return;
  }

  // 检查是否已有档案（不允许修改角色）
  const { data: existing } = await supabase
    .from('profiles')
    .select('role')
    .eq('phone', user.phone)
    .single();

  if (existing && existing.role !== role && existing.role !== 'admin') {
    res.status(400).json({ error: '角色一旦设定后不可更改' });
    return;
  }

  const upsertData: any = {
    phone: user.phone,
    name,
    role,
    address,
  };

  if (role === 'teacher') {
    upsertData.university = university;
    upsertData.grade = grade;
    upsertData.subjects = subjects;
    upsertData.bio = bio;
    upsertData.gender = gender;
    upsertData.id_card = idCard;
    upsertData.wechat_id = wechatId;
    upsertData.major = major;
    upsertData.intended_areas = intendedAreas;
    upsertData.tutoring_modes = tutoringModes;
    if (avatarUrl) upsertData.avatar_url = avatarUrl;
    if (resumeUrl) upsertData.resume_url = resumeUrl;
    if (resumeName) upsertData.resume_name = resumeName;
  } else if (role === 'parent') {
    upsertData.relationship = relationship;
  }

  // 如果是新注册，设为未认证
  if (!existing) {
    upsertData.verify_status = '未认证';
  }

  const { data: profile, error } = await supabase
    .from('profiles')
    .upsert(upsertData, { onConflict: 'phone' })
    .select()
    .single();

  if (error) {
    console.error('[PROFILE] Upsert error:', error);
    res.status(500).json({ error: '保存档案失败，请重试' });
    return;
  }

  // 重新生成 Token（包含最新信息）
  const token = generateToken({
    phone: profile.phone,
    role: profile.role,
    name: profile.name,
  });

  res.json({
    success: true,
    token,
    profile: {
      phone: profile.phone,
      name: profile.name,
      role: profile.role,
      verifyStatus: profile.verify_status,
      university: profile.university,
      grade: profile.grade,
      address: profile.address,
      subjects: profile.subjects,
      bio: profile.bio,
      relationship: profile.relationship,
      gender: profile.gender,
      idCard: profile.id_card,
      wechatId: profile.wechat_id,
      major: profile.major,
      intendedAreas: profile.intended_areas,
      tutoringModes: profile.tutoring_modes,
      avatarUrl: profile.avatar_url,
      resumeUrl: profile.resume_url,
      resumeName: profile.resume_name,
      createdAt: profile.created_at,
    },
  });
});

export default router;
