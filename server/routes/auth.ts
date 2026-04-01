import { Router, Request, Response } from 'express';
import supabase from '../lib/supabase.js';
import { generateToken } from '../lib/auth.js';

import { sendSMSCode } from '../lib/alicloud.js';

const router = Router();

// POST /api/auth/send-code — 发送验证码
router.post('/send-code', async (req: Request, res: Response): Promise<void> => {
  const { phone } = req.body;

  if (!phone || !/^1[3-9]\d{9}$/.test(phone)) {
    res.status(400).json({ error: '请输入正确的手机号' });
    return;
  }

  // 生成6位随机验证码
  const code = Math.floor(100000 + Math.random() * 900000).toString();
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10分钟有效

  try {
    // 接入阿里云短信
    await sendSMSCode(phone, code);

    // 保存验证码到数据库（先删除旧的）
    await supabase.from('sms_codes').delete().eq('phone', phone).eq('used', false);
    await supabase.from('sms_codes').insert({
      phone,
      code,
      expires_at: expiresAt.toISOString(),
    });

    res.json({ success: true, message: '验证码已发送，请注意查收' });
  } catch (err: any) {
    console.error('[AUTH] SMS error details:', err);
    res.status(500).json({ error: `短信激活失败: ${err.message || '未知错误'}` });
  }
});

// POST /api/auth/verify — 验证码验证 + 登录
router.post('/verify', async (req: Request, res: Response): Promise<void> => {
  const { phone, code } = req.body;

  if (!phone || !code) {
    res.status(400).json({ error: '手机号和验证码不能为空' });
    return;
  }

  // 查找有效验证码
  const { data: smsCode } = await supabase
    .from('sms_codes')
    .select('*')
    .eq('phone', phone)
    .eq('code', code)
    .eq('used', false)
    .gte('expires_at', new Date().toISOString())
    .order('created_at', { ascending: false })
    .limit(1)
    .single();

  if (!smsCode) {
    res.status(401).json({ error: '验证码错误或已过期' });
    return;
  }

  // 标记验证码为已使用
  await supabase.from('sms_codes').update({ used: true }).eq('id', smsCode.id);

  // 查找用户档案
  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('phone', phone)
    .single();

  if (!profile) {
    // 新用户，返回一个只带 phone 的基础 Token（角色可以暂设为空或new）
    const token = generateToken({
      phone: phone,
      role: 'new_user',
      name: '',
    });
    res.json({ success: true, isNewUser: true, phone, token });
    return;
  }

  // 生成 JWT
  const token = generateToken({
    phone: profile.phone,
    role: profile.role,
    name: profile.name,
  });

  res.json({
    success: true,
    isNewUser: false,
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
      createdAt: profile.created_at,
    },
  });
});

export default router;
