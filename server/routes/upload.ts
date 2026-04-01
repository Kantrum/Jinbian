import { Router, Request, Response } from 'express';
import multer from 'multer';
import supabase from '../lib/supabase.js';
import { requireAuth } from '../lib/auth.js';

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
});

router.post('/', requireAuth, upload.single('file'), async (req: Request, res: Response): Promise<void> => {
  try {
    const file = req.file;
    if (!file) {
      res.status(400).json({ error: '未提供文件' });
      return;
    }

    // 生成唯一文件名，避免覆盖
    const user = (req as any).user;
    const fileExtension = file.originalname.split('.').pop();
    const uniqueFileName = `${user.phone}_${Date.now()}.${fileExtension}`;
    const filePath = `user_files/${uniqueFileName}`;

    // 使用 Supabase 后台管理员权限上传文件
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from('uploads')
      .upload(filePath, file.buffer, {
        contentType: file.mimetype,
        upsert: true,
      });

    if (uploadError) {
      console.error('[UPLOAD ERROR]', uploadError);
      res.status(500).json({ error: '文件上传失败' });
      return;
    }

    // 获取公开访问链接
    const { data: { publicUrl } } = supabase.storage
      .from('uploads')
      .getPublicUrl(filePath);

    res.json({ success: true, url: publicUrl });
  } catch (error) {
    console.error('[UPLOAD CATCH]', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

export default router;
