import { Router, Request, Response } from 'express';
import supabase from '../lib/supabase.js';
import { requireAdmin } from '../lib/auth.js';

const router = Router();

// 所有管理员路由都需要 admin 权限
router.use(requireAdmin);

// ===================== 需求管理 =====================

// GET /api/admin/requests — 获取所有需求（含待审核）
router.get('/requests', async (req: Request, res: Response): Promise<void> => {
  const { data, error } = await supabase
    .from('requests')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    res.status(500).json({ error: '获取需求列表失败' });
    return;
  }

  res.json(data.map(formatRequest));
});

// PUT /api/admin/requests/:id/approve — 审核通过需求
router.put('/requests/:id/approve', async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;

  const { error } = await supabase
    .from('requests')
    .update({ status: 'approved' })
    .eq('id', id);

  if (error) {
    res.status(500).json({ error: '审核操作失败' });
    return;
  }

  res.json({ success: true });
});

// DELETE /api/admin/requests/:id — 删除需求
router.delete('/requests/:id', async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;

  const { error } = await supabase.from('requests').delete().eq('id', id);

  if (error) {
    res.status(500).json({ error: '删除失败' });
    return;
  }

  res.json({ success: true });
});

// ===================== 教员管理 =====================

// GET /api/admin/tutors — 获取所有教员（含认证文件）
router.get('/tutors', async (req: Request, res: Response): Promise<void> => {
  // 1. 获取所有教员档案
  const { data: profiles, error: profileError } = await supabase
    .from('profiles')
    .select('*')
    .eq('role', 'teacher')
    .order('created_at', { ascending: false });

  if (profileError) {
    res.status(500).json({ error: '获取教员列表失败' });
    return;
  }

  // 2. 获取所有的认证申请记录
  const { data: submissions, error: submissionError } = await supabase
    .from('verification_submissions')
    .select('*')
    .order('created_at', { ascending: false });

  if (submissionError) {
    // 即使认证申请获取失败，也返回教员列表（减少系统崩溃范围）
    res.json(profiles.map(p => formatProfile(p, [])));
    return;
  }

  // 3. 为每个教员匹配其所有的认证申请
  const results = profiles.map(p => {
    const userSubmissions = (submissions || []).filter(s => s.phone === p.phone);
    return formatProfile(p, userSubmissions);
  });

  res.json(results);
});

// PUT /api/admin/tutors/:phone/verify — 更新教员认证状态
router.put('/tutors/:phone/verify', async (req: Request, res: Response): Promise<void> => {
  const { phone } = req.params;
  const { verifyStatus } = req.body;

  if (!['未认证', '审核中', '已认证'].includes(verifyStatus)) {
    res.status(400).json({ error: '无效的认证状态' });
    return;
  }

  const { error } = await supabase
    .from('profiles')
    .update({ verify_status: verifyStatus })
    .eq('phone', phone)
    .eq('role', 'teacher');

  if (error) {
    res.status(500).json({ error: '更新认证状态失败' });
    return;
  }

  // 同步更新认证申请记录
  if (verifyStatus === '已认证') {
    await supabase
      .from('verification_submissions')
      .update({ status: 'approved' })
      .eq('phone', phone)
      .eq('status', 'pending');
  } else if (verifyStatus === '未认证') {
    await supabase
      .from('verification_submissions')
      .update({ status: 'rejected' })
      .eq('phone', phone)
      .eq('status', 'pending');
  }

  res.json({ success: true });
});

// DELETE /api/admin/tutors/:phone — 删除教员
router.delete('/tutors/:phone', async (req: Request, res: Response): Promise<void> => {
  const { phone } = req.params;

  const { error } = await supabase
    .from('profiles')
    .delete()
    .eq('phone', phone)
    .eq('role', 'teacher');

  if (error) {
    res.status(500).json({ error: '删除教员失败' });
    return;
  }

  res.json({ success: true });
});

// ===================== 家长管理 =====================

// GET /api/admin/parents — 获取所有家长
router.get('/parents', async (req: Request, res: Response): Promise<void> => {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('role', 'parent')
    .order('created_at', { ascending: false });

  if (error) {
    res.status(500).json({ error: '获取家长列表失败' });
    return;
  }

  res.json(data?.map((p: any) => formatProfile(p)) || []);
});

// DELETE /api/admin/parents/:phone — 删除家长
router.delete('/parents/:phone', async (req: Request, res: Response): Promise<void> => {
  const { phone } = req.params;

  const { error } = await supabase
    .from('profiles')
    .delete()
    .eq('phone', phone)
    .eq('role', 'parent');

  if (error) {
    res.status(500).json({ error: '删除家长失败' });
    return;
  }

  res.json({ success: true });
});

// ===================== 工具函数 =====================

function formatRequest(r: any) {
  return {
    id: r.id,
    subject: r.subject,
    grade: r.grade,
    address: r.address,
    notes: r.notes,
    phone: r.phone,
    parentName: r.parent_name,
    status: r.status,
    createdAt: r.created_at,
    childGender: r.child_gender,
    frequency: r.frequency,
    duration: r.duration,
    schedule: r.schedule,
    fee: r.fee,
    childSituation: r.child_situation
  };
}

function formatProfile(p: any, submissions?: any[]) {
  // 提取最新的认证资料
  const userSubmissions = submissions || p.verification_submissions || [];
  const latestSubmission = [...userSubmissions].sort((a: any, b: any) => 
    new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  )[0];

  return {
    phone: p.phone,
    name: p.name,
    role: p.role,
    verifyStatus: p.verify_status,
    university: p.university,
    grade: p.grade,
    address: p.address,
    subjects: p.subjects,
    bio: p.bio,
    relationship: p.relationship,
    gender: p.gender,
    idCard: p.id_card,
    wechatId: p.wechat_id,
    major: p.major,
    intendedAreas: p.intended_areas,
    tutoringModes: p.tutoring_modes,
    avatarUrl: p.avatar_url,
    resumeUrl: p.resume_url,
    resumeName: p.resume_name,
    verificationAuditDocs: latestSubmission ? {
      idCardUrl: latestSubmission.id_card_url,
      studentCardUrl: latestSubmission.student_card_url
    } : null,
    createdAt: p.created_at,
  };
}

export default router;
