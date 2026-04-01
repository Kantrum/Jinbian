/**
 * 菁变家教 — 前端 API 封装层
 * 所有与后端的通信通过此文件中的函数进行
 */

const BASE_URL = '/api';

// ===================== HTTP 工具 =====================

function getToken(): string | null {
  return localStorage.getItem('jb_token');
}

export function saveToken(token: string): void {
  localStorage.setItem('jb_token', token);
}

export function clearToken(): void {
  localStorage.removeItem('jb_token');
}

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  // 如果是 FormData，删除 Content-Type 让浏览器自动设置 boundary
  if (options.body instanceof FormData) {
    delete headers['Content-Type'];
  }

  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers,
  });

  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.error || `请求失败 (${res.status})`);
  }

  return data as T;
}

// ===================== 认证 API =====================

/** 发送验证码 */
export async function sendCode(phone: string): Promise<{ success: boolean; message: string }> {
  return request('/auth/send-code', {
    method: 'POST',
    body: JSON.stringify({ phone }),
  });
}

/** 验证码登录 */
export async function verifyCode(phone: string, code: string): Promise<{
  success: boolean;
  isNewUser: boolean;
  phone?: string;
  token?: string;
  profile?: Profile;
}> {
  return request('/auth/verify', {
    method: 'POST',
    body: JSON.stringify({ phone, code }),
  });
}

// ===================== 用户档案 API =====================

/** 获取当前用户档案 */
export async function getProfile(): Promise<Profile> {
  return request('/profile');
}

/** 创建或更新用户档案 */
export async function saveProfile(data: Partial<Profile>): Promise<{ success: boolean; token: string; profile: Profile }> {
  return request('/profile', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

/** 上传文件到云端存储池 */
export async function uploadFile(file: File): Promise<{ success: boolean; url: string }> {
  const formData = new FormData();
  formData.append('file', file);
  return request('/upload', {
    method: 'POST',
    body: formData,
  });
}

// ===================== 需求 API =====================

/** 获取已审核的需求列表（教员浏览） */
export async function getApprovedRequests(): Promise<Request[]> {
  return request('/requests');
}

/** 获取当前家长发布的需求 */
export async function getMyRequests(): Promise<Request[]> {
  return request('/requests/my');
}

/** 发布新需求 */
export async function postRequest(data: {
  subject: string;
  grade: string;
  address: string;
  notes: string;
  childGender: string;
  frequency: string;
  duration: string;
  schedule: string;
  fee: string;
  childSituation: string;
}): Promise<{ success: boolean; request: Request }> {
  return request('/requests', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

/** 删除需求 */
export async function deleteRequest(id: string): Promise<{ success: boolean }> {
  return request(`/requests/${id}`, { method: 'DELETE' });
}

// ===================== 教员 API =====================

/** 获取教员展示列表 */
export async function getTutors(): Promise<Tutor[]> {
  return request('/tutors');
}

// ===================== 认证申请 API =====================

/** 提交认证资料（包含文件上传） */
export async function submitVerification(idCardUrl: string, studentCardUrl: string): Promise<{ success: boolean; message: string }> {
  return request('/verification/submit', {
    method: 'POST',
    body: JSON.stringify({ idCardUrl, studentCardUrl }),
  });
}

// ===================== 管理员 API =====================

/** 管理员：获取所有需求 */
export async function adminGetRequests(): Promise<Request[]> {
  return request('/admin/requests');
}

/** 管理员：审核通过需求 */
export async function adminApproveRequest(id: string): Promise<{ success: boolean }> {
  return request(`/admin/requests/${id}/approve`, { method: 'PUT' });
}

/** 管理员：删除需求 */
export async function adminDeleteRequest(id: string): Promise<{ success: boolean }> {
  return request(`/admin/requests/${id}`, { method: 'DELETE' });
}

/** 管理员：获取所有教员 */
export async function adminGetTutors(): Promise<Tutor[]> {
  return request('/admin/tutors');
}

/** 管理员：更新教员认证状态 */
export async function adminVerifyTutor(phone: string, verifyStatus: string): Promise<{ success: boolean }> {
  return request(`/admin/tutors/${phone}/verify`, {
    method: 'PUT',
    body: JSON.stringify({ verifyStatus }),
  });
}

/** 管理员：删除教员 */
export async function adminDeleteTutor(phone: string): Promise<{ success: boolean }> {
  return request(`/admin/tutors/${phone}`, { method: 'DELETE' });
}

/** 管理员：获取所有家长 */
export async function adminGetParents(): Promise<Profile[]> {
  return request('/admin/parents');
}

/** 管理员：删除家长 */
export async function adminDeleteParent(phone: string): Promise<{ success: boolean }> {
  return request(`/admin/parents/${phone}`, { method: 'DELETE' });
}

// ===================== 类型定义 =====================

export interface Profile {
  phone: string;
  name: string;
  role: 'teacher' | 'parent' | 'admin';
  verifyStatus: '未认证' | '审核中' | '已认证';
  university?: string;
  grade?: string;
  address?: string;
  subjects?: string;
  bio?: string;
  relationship?: string;
  avatarUrl?: string;
  resumeUrl?: string;
  resumeName?: string;
  gender?: string;
  idCard?: string;
  wechatId?: string;
  major?: string;
  intendedAreas?: string;
  tutoringModes?: string;
  createdAt?: string;
}

export interface Request {
  id: string;
  subject: string;
  grade: string;
  address: string;
  notes?: string;
  phone: string;
  parentName: string;
  status: 'pending' | 'approved';
  createdAt: string;
  childGender: string;
  frequency: string;
  duration: string;
  schedule: string;
  fee: string;
  childSituation: string;
}

export interface Tutor {
  phone: string;
  name: string;
  university?: string;
  grade?: string;
  address?: string;
  subjects?: string;
  bio?: string;
  gender?: string;
  idCard?: string;
  wechatId?: string;
  major?: string;
  intendedAreas?: string;
  tutoringModes?: string;
  verifyStatus: '未认证' | '审核中' | '已认证';
  avatarUrl?: string;
  resumeUrl?: string;
  resumeName?: string;
  createdAt?: string;
}
