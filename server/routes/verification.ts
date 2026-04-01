import { Router, Request, Response } from 'express';
import multer from 'multer';
import { createClient } from '@supabase/supabase-js';
import supabase from '../lib/supabase.js';
import { requireAuth } from '../lib/auth.js';
import dotenv from 'dotenv';

dotenv.config();

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } }); // 10MB

// 创建用于 Storage 的 Supabase 客户端
const storageClient = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

// POST /api/verification/submit — 提交认证申请（上传证件照片）
router.post(
  '/submit',
  requireAuth,
  upload.fields([
    { name: 'id_card', maxCount: 1 },
    { name: 'student_card', maxCount: 1 },
  ]),
  async (req: Request, res: Response): Promise<void> => {
    const user = (req as any).user;

    if (user.role !== 'teacher') {
      res.status(403).json({ error: '只有教员账号才需要认证' });
      return;
    }

    const { idCardUrl: bodyIdCardUrl, studentCardUrl: bodyStudentCardUrl } = req.body;
    const files = req.files as { [fieldname: string]: Express.Multer.File[] };
    let idCardUrl: string | null = bodyIdCardUrl || null;
    let studentCardUrl: string | null = bodyStudentCardUrl || null;

    // 如果上传了文件，则优先使用文件上传（旧逻辑兼容）
    if (files?.id_card?.[0]) {
      const file = files.id_card[0];
      const fileName = `id_card/${user.phone}_${Date.now()}.${file.originalname.split('.').pop()}`;
      const { error } = await storageClient.storage
        .from('verification-docs')
        .upload(fileName, file.buffer, { contentType: file.mimetype });

      if (!error) {
        const { data: urlData } = storageClient.storage
          .from('verification-docs')
          .getPublicUrl(fileName);
        idCardUrl = urlData.publicUrl;
      }
    }

    if (files?.student_card?.[0]) {
      const file = files.student_card[0];
      const fileName = `student_card/${user.phone}_${Date.now()}.${file.originalname.split('.').pop()}`;
      const { error } = await storageClient.storage
        .from('verification-docs')
        .upload(fileName, file.buffer, { contentType: file.mimetype });

      if (!error) {
        const { data: urlData } = storageClient.storage
          .from('verification-docs')
          .getPublicUrl(fileName);
        studentCardUrl = urlData.publicUrl;
      }
    }

    // 保存认证申请记录
    await supabase.from('verification_submissions').insert({
      phone: user.phone,
      id_card_url: idCardUrl,
      student_card_url: studentCardUrl,
      status: 'pending',
    });

    // 更新用户认证状态为"审核中"
    const { error: updateError } = await supabase
      .from('profiles')
      .update({ verify_status: '审核中' })
      .eq('phone', user.phone);

    if (updateError) {
      res.status(500).json({ error: '更新认证状态失败，请重试' });
      return;
    }

    res.json({ success: true, message: '认证资料已提交，请等待人工审核' });
  }
);

export default router;
