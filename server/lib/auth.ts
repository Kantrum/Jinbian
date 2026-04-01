import jwt from 'jsonwebtoken';
import { Request, Response, NextFunction } from 'express';
import dotenv from 'dotenv';

dotenv.config();

const JWT_SECRET = process.env.JWT_SECRET || 'jingbian-secret-key-change-in-production';

export interface JwtPayload {
  phone: string;
  role: string;
  name: string;
}

// 生成 JWT Token
export function generateToken(payload: JwtPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '30d' });
}

// 验证 JWT Token
export function verifyToken(token: string): JwtPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as JwtPayload;
  } catch {
    return null;
  }
}

// Express 中间件：验证用户登录
export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: '未登录，请先验证身份' });
    return;
  }

  const token = authHeader.slice(7);
  const payload = verifyToken(token);

  if (!payload) {
    res.status(401).json({ error: 'Token 无效或已过期，请重新登录' });
    return;
  }

  // 将用户信息附加到请求对象
  (req as any).user = payload;
  next();
}

// Express 中间件：验证管理员权限
export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  requireAuth(req, res, () => {
    const user = (req as any).user as JwtPayload;
    if (user.role !== 'admin') {
      res.status(403).json({ error: '权限不足，仅管理员可访问' });
      return;
    }
    next();
  });
}
