import { Router, Request, Response } from 'express';
import supabase from '../lib/supabase.js';
import { requireAuth } from '../lib/auth.js';

const router = Router();

// GET /api/tutors — 获取教员展示列表（已注册的教员）
router.get('/', requireAuth, async (req: Request, res: Response): Promise<void> => {
  const { data, error } = await supabase
    .from('profiles')
    .select('phone, name, university, grade, address, subjects, bio, verify_status, gender, major, intended_areas, tutoring_modes, avatar_url, created_at')
    .eq('role', 'teacher')
    .order('created_at', { ascending: false });

  if (error) {
    res.status(500).json({ error: '获取教员列表失败' });
    return;
  }

  res.json(
    data.map((t) => ({
      phone: t.phone,
      name: t.name,
      university: t.university,
      grade: t.grade,
      address: t.address,
      subjects: t.subjects,
      bio: t.bio,
      verifyStatus: t.verify_status,
      gender: t.gender,
      major: t.major,
      intendedAreas: t.intended_areas,
      tutoringModes: t.tutoring_modes,
      avatarUrl: t.avatar_url,
      createdAt: t.created_at,
    }))
  );
});

export default router;
