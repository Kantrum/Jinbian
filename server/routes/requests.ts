import { Router, Request, Response } from 'express';
import supabase from '../lib/supabase.js';
import { requireAuth } from '../lib/auth.js';

const router = Router();

// GET /api/requests — 获取已审核的需求列表（公开，教员浏览）
router.get('/', requireAuth, async (req: Request, res: Response): Promise<void> => {
  const { data, error } = await supabase
    .from('requests')
    .select('*')
    .eq('status', 'approved')
    .order('created_at', { ascending: false });

  if (error) {
    res.status(500).json({ error: '获取需求列表失败' });
    return;
  }

  res.json(data.map(formatRequest));
});

// GET /api/requests/my — 获取当前家长发布的需求
router.get('/my', requireAuth, async (req: Request, res: Response): Promise<void> => {
  const user = (req as any).user;

  const { data, error } = await supabase
    .from('requests')
    .select('*')
    .eq('phone', user.phone)
    .order('created_at', { ascending: false });

  if (error) {
    res.status(500).json({ error: '获取我的需求失败' });
    return;
  }

  res.json(data.map(formatRequest));
});

// POST /api/requests — 发布新需求
router.post('/', requireAuth, async (req: Request, res: Response): Promise<void> => {
  const user = (req as any).user;

  if (user.role !== 'parent') {
    res.status(403).json({ error: '只有家长账号可以发布需求' });
    return;
  }

  const { subject, grade, address, notes, childGender, frequency, duration, schedule, fee, childSituation } = req.body;

  if (!subject || !grade || !address || !childSituation || !notes) {
    res.status(400).json({ error: '必填项（科目、年级、地址、孩子概况、要求细节）不能为空' });
    return;
  }

  const { data, error } = await supabase
    .from('requests')
    .insert({
      subject,
      grade,
      address,
      notes,
      child_gender: childGender,
      frequency,
      duration,
      schedule,
      fee,
      child_situation: childSituation,
      phone: user.phone,
      parent_name: user.name,
      status: 'pending',
    })
    .select()
    .single();

  if (error) {
    console.error('[REQUESTS] Insert error:', error);
    res.status(500).json({ error: '发布需求失败，请重试' });
    return;
  }

  res.status(201).json({ success: true, request: formatRequest(data) });
});

// DELETE /api/requests/:id — 删除需求（本人或管理员）
router.delete('/:id', requireAuth, async (req: Request, res: Response): Promise<void> => {
  const user = (req as any).user;
  const { id } = req.params;

  // 验证权限：只能删除自己的，或管理员可以删除任意
  if (user.role !== 'admin') {
    const { data: existing } = await supabase
      .from('requests')
      .select('phone')
      .eq('id', id)
      .single();

    if (!existing || existing.phone !== user.phone) {
      res.status(403).json({ error: '无权删除该需求' });
      return;
    }
  }

  const { error } = await supabase.from('requests').delete().eq('id', id);

  if (error) {
    res.status(500).json({ error: '删除失败，请重试' });
    return;
  }

  res.json({ success: true });
});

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

export default router;
