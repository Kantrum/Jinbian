/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  sendCode,
  verifyCode,
  saveToken,
  clearToken,
  getProfile,
  saveProfile,
  getApprovedRequests,
  getMyRequests,
  postRequest,
  deleteRequest,
  getTutors,
  submitVerification,
  adminGetRequests,
  adminApproveRequest,
  adminDeleteRequest,
  adminGetTutors,
  adminVerifyTutor,
  adminDeleteTutor,
  adminGetParents,
  adminDeleteParent,
  uploadFile,
} from './api';
import { 
  BookOpen, Briefcase, UserCircle, User, MapPin, FileText, ShieldCheck, PlusCircle, Users, LogOut, 
  LayoutDashboard, Search, CheckCircle2, Clock, Phone, Lock, ArrowRight, Trash2, Eye, GraduationCap, 
  Sparkles, ChevronRight, Star, Zap, Target, Award, Shield, MessageSquare, Globe, Verified, ArrowLeft, 
  Upload, ChevronDown, ChevronUp, X, IdCard, School, FileSearch, Check, AlertCircle, Quote, Calendar 
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
// --- Mock Firebase Logic (Since we don't have a real config yet, we'll simulate the data flow) ---
// In a real app, we'd use the firebase-applet-config.json and initializeApp.
// For this demo, we'll use local state to simulate the database behavior if Firebase isn't fully provisioned.

function formatTutorName(name: string) {
  if (!name) return '未知教员';
  return name[0] + '教员';
}

const ExpandableBio = ({ bio }: { bio: string }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  if (!bio) bio = "这位教员很神秘，暂时没有留下个人简介。但他/她已经通过了平台的基础资料核验，是一位优秀的潜在辅导志愿者。";
  
  return (
    <div className="p-6 bg-black text-white rounded-[2rem] mb-8 group-hover:scale-[1.01] transition-all duration-300 relative overflow-hidden group/bio">
      <Quote className="absolute top-4 right-4 w-7 h-7 text-white/5 group-hover/bio:text-white/10 transition-colors" />
      <div className={`text-xs font-bold leading-relaxed italic relative z-10 transition-all duration-500 ${!isExpanded ? "line-clamp-3" : ""}`}>
        {bio}
      </div>
      {bio.length > 50 && (
        <button 
          onClick={(e) => {
            e.stopPropagation();
            setIsExpanded(!isExpanded);
          }}
          className="mt-3 text-[10px] font-black text-white/60 hover:text-white underline underline-offset-4 tracking-widest uppercase flex items-center gap-1 transition-colors relative z-10"
        >
          {isExpanded ? "收起简介" : "阅读全部简介"}
          {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
        </button>
      )}
    </div>
  );
};

export default function App() {
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [initializing, setInitializing] = useState(true);
  const [view, setView] = useState('landing');
  const [adminTab, setAdminTab] = useState('audit');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [resumeUrl, setResumeUrl] = useState('');
  const [resumeName, setResumeName] = useState('');
  const [tutorSubjectFilter, setTutorSubjectFilter] = useState('全部');
  const [tutorAreaFilter, setTutorAreaFilter] = useState('');
  const [tutorGenderFilter, setTutorGenderFilter] = useState('全部');
  const [tutorCategoryFilter, setTutorCategoryFilter] = useState('全部');
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [uploadingResume, setUploadingResume] = useState(false);
  const [browseSubject, setBrowseSubject] = useState('全部');
  const [browseGrade, setBrowseGrade] = useState('全部');
  const [browseArea, setBrowseArea] = useState('');
  const [selectedRole, setSelectedRole] = useState<string | null>(null);
  const [phoneNumber, setPhoneNumber] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [requests, setRequests] = useState<any[]>([]);
  const [tutors, setTutors] = useState<any[]>([]);
  const [parents, setParents] = useState<any[]>([]);
  const [message, setMessage] = useState<any>(null);
  const [showInfoModal, setShowInfoModal] = useState<any>(null);
  const [expandedBios, setExpandedBios] = useState<Record<string, boolean>>({});
  const [showConfirmModal, setShowConfirmModal] = useState<any>(null);
  const [idCardPreview, setIdCardPreview] = useState<string | null>(null);
  const [studentCardPreview, setStudentCardPreview] = useState<string | null>(null);

  // 启动时从 localStorage 恢复登录状态
  useEffect(() => {
    const token = localStorage.getItem('jb_token');
    if (token) {
      getProfile()
        .then((p) => {
          setUser({ phone: p.phone });
          setProfile(p);
          setPhoneNumber(p.phone);
          setView('dashboard');
        })
        .catch(() => {
          clearToken();
        })
        .finally(() => setInitializing(false));
    } else {
      setInitializing(false);
    }
  }, []);

  // 加载数据（管理员加载全部，普通用户加载各自数据）
  const loadDashboardData = useCallback(async (p: any) => {
    if (!p) return;
    try {
      if (p.role === 'admin') {
        const [reqs, tuts, pars] = await Promise.all([
          adminGetRequests(),
          adminGetTutors(),
          adminGetParents(),
        ]);
        setRequests(reqs);
        setTutors(tuts);
        setParents(pars);
      } else if (p.role === 'teacher') {
        const [approved, tuts] = await Promise.all([
          getApprovedRequests(),
          getTutors(),
        ]);
        setRequests(approved);
        setTutors(tuts);
      } else if (p.role === 'parent') {
        const [myReqs, tuts] = await Promise.all([
          getMyRequests(),
          getTutors(),
        ]);
        setRequests(myReqs);
        setTutors(tuts);
      }
    } catch (err: any) {
      showMsg(err.message || '加载数据失败', 'error');
    }
  }, []);

  useEffect(() => {
    if (profile && view === 'dashboard') {
      loadDashboardData(profile);
    }
  }, [profile, view, loadDashboardData]);

  // 教师表单实时校验状态
  const [tutorForm, setTutorForm] = useState({
    name: '',
    address: '',
    subjects: '',
    university: '',
    grade: ''
  });

  const showMsg = (text: string, type = 'info') => {
    setMessage({ text, type });
    setTimeout(() => setMessage(null), 3000);
  };

  const handleStartAuth = async () => {
    if (!/^1[3-9]\d{9}$/.test(phoneNumber)) {
      showMsg('请输入正确的手机号', 'error');
      return;
    }
    setLoading(true);
    try {
      await sendCode(phoneNumber);
      showMsg('验证码已发送，请查收', 'success');
      setView('auth_verify');
    } catch (err: any) {
      showMsg(err.message || '发送失败，请重试', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyAndLogin = async () => {
    if (!verificationCode) {
      showMsg('请输入验证码', 'error');
      return;
    }
    setLoading(true);
    try {
      const res = await verifyCode(phoneNumber, verificationCode);
      setUser({ phone: phoneNumber });
      if (res.token) saveToken(res.token);
      if (res.isNewUser) {
        setView('roleSelection');
      } else {
        setProfile(res.profile);
        setView('dashboard');
      }
    } catch (err: any) {
      showMsg(err.message || '验证码错误', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleFinalizeProfile = async (formData: any) => {
    setLoading(true);
    try {
      const payload = { 
        ...formData, 
        role: selectedRole || profile?.role, 
        avatarUrl: avatarUrl || profile?.avatarUrl, 
        resumeUrl: resumeUrl || profile?.resumeUrl, 
        resumeName: resumeName || profile?.resumeName, 
        idCard: formData.idCard, 
        wechatId: formData.wechatId, 
        major: formData.major, 
        intendedAreas: formData.intendedAreas, 
        tutoringModes: formData.tutoringModes 
      };
      const res = await saveProfile(payload);
      saveToken(res.token);
      setProfile(res.profile);
      setView('dashboard');
      showMsg(profile ? '资料已更新' : '欢迎加入菁变家教', 'success');
    } catch (err: any) {
      showMsg(err.message || '保存失败，请重试', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    setShowConfirmModal({
      title: "确认退出",
      message: "您确定要退出当前账号吗？",
      onConfirm: () => {
        setUser(null);
        setProfile(null);
        setPhoneNumber('');
        setVerificationCode('');
        setView('landing');
        setShowConfirmModal(null);
      }
    });
  };

  const handlePost = async (jobData: any) => {
    setLoading(true);
    try {
      const res = await postRequest(jobData);
      setRequests(prev => [res.request, ...prev]);
      setView('dashboard');
      showMsg('提交成功，请等待核验', 'success');
    } catch (err: any) {
      showMsg(err.message || '发布失败，请重试', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (id: string) => {
    try {
      await adminApproveRequest(id);
      setRequests(requests.map(r => r.id === id ? { ...r, status: 'approved' } : r));
      showMsg('审核通过', 'success');
    } catch (err: any) {
      showMsg(err.message || '操作失败', 'error');
    }
  };

  const handleVerifyTutor = async (phone: string, status: string) => {
    try {
      await adminVerifyTutor(phone, status);
      setTutors(tutors.map(t => t.phone === phone ? { ...t, verifyStatus: status } : t));
      if (profile && profile.phone === phone) setProfile({ ...profile, verifyStatus: status });
      if (status === '已认证') showMsg('认证已通过', 'success');
      else showMsg('已取消或拒绝认证', 'info');
    } catch (err: any) {
      showMsg(err.message || '操作失败', 'error');
    }
  };

  const handleDelete = (id: string, type = 'item') => {
    const typeLabel = type === 'request' ? '需求' : type === 'tutor' ? '教员' : type === 'parent' ? '家长' : '条目';
    setShowConfirmModal({
      title: '确认删除',
      message: `您确定要删除该${typeLabel}吗？此操作不可撤销。`,
      onConfirm: async () => {
        setShowConfirmModal(null);
        try {
          if (type === 'request') {
            await (profile?.role === 'admin' ? adminDeleteRequest(id) : deleteRequest(id));
            setRequests(prev => prev.filter(r => r.id !== id));
          } else if (type === 'tutor') {
            await adminDeleteTutor(id);
            setTutors(prev => prev.filter(t => t.phone !== id));
          } else if (type === 'parent') {
            await adminDeleteParent(id);
            setParents(prev => prev.filter(p => p.phone !== id));
          }
          showMsg('已移除');
        } catch (err: any) {
          showMsg(err.message || '删除失败', 'error');
        }
      }
    });
  };

  const showItemDetail = (item: any, type: 'request' | 'tutor' | 'parent') => {
    let title = "";
    let content: React.ReactNode = null;

    if (type === 'request') {
      title = "需求详情";
      content = (
        <div className="space-y-4 text-sm font-medium">
          <div className="flex justify-between border-b pb-2"><span>科目：</span><span className="font-bold">{item.subject}</span></div>
          <div className="flex justify-between border-b pb-2"><span>年级：</span><span className="font-bold">{item.grade}</span></div>
          <div className="flex justify-between border-b pb-2"><span>地址：</span><span className="font-bold">{item.address}</span></div>
          <div className="flex justify-between border-b pb-2 text-[10px] uppercase text-gray-400 font-black"><span>家长姓名：</span><span className="text-gray-900 font-bold">{item.parentName}</span></div>
          <div className="flex justify-between border-b pb-2 text-[10px] uppercase text-gray-400 font-black"><span>联系电话：</span><span className="text-gray-900 font-bold">{item.phone}</span></div>
          
          <div className="grid grid-cols-2 gap-3 pt-2">
             <div className="p-3 bg-gray-50 rounded-xl border border-gray-100 italic">
                <span className="text-[8px] uppercase text-gray-300 font-bold block mb-1">学生性别 / 辅导频率</span>
                <p className="font-bold text-xs">{item.childGender || '不限'} · {item.frequency || '一周多次'}</p>
             </div>
             <div className="p-3 bg-gray-50 rounded-xl border border-gray-100 italic">
                <span className="text-[8px] uppercase text-gray-300 font-bold block mb-1">课时长度 / 预估酬费</span>
                <p className="font-bold text-xs">{item.duration || '2小时'} · {item.fee || '面议'}</p>
             </div>
          </div>

          <div className="p-3 border border-gray-100 rounded-xl bg-blue-50/30">
            <p className="text-[10px] uppercase text-blue-400 font-black mb-2">上课安排详情</p>
            <div className="flex flex-wrap gap-1.5">
               {(item.schedule || '').split(',').filter(Boolean).map(day => (
                  <span key={day} className="px-2 py-1 bg-white border border-blue-100 rounded-lg text-[9px] font-bold text-blue-600 shadow-sm">{day.trim()}</span>
               ))}
               {(!item.schedule) && <span className="text-xs text-gray-300">暂无时间安排</span>}
            </div>
          </div>

          <div className="p-4 bg-gray-900 rounded-2xl text-white/90">
            <p className="text-[9px] uppercase text-white/30 font-black mb-2 tracking-widest">孩子情况概括</p>
            <p className="text-xs leading-relaxed font-black">{item.childSituation || '无概括描述'}</p>
          </div>

          <div className="p-4 bg-white border-2 border-gray-100 rounded-2xl">
            <p className="text-[9px] uppercase text-gray-400 font-black mb-2 tracking-widest">具体要求细节</p>
            <p className="text-xs leading-relaxed font-bold text-gray-600 whitespace-pre-wrap">{item.notes || '无具体说明'}</p>
          </div>

          <div className="flex justify-between items-center text-[10px] text-gray-300 font-black uppercase tracking-[0.2em] pt-2">
             <span>Timestamp: {new Date(item.createdAt).toLocaleString()}</span>
             <span>Ref: {item.id?.slice(0, 8)}</span>
          </div>
        </div>
      );
    } else if (type === 'tutor') {
      title = "教员档案详情";
      content = (
        <div className="space-y-3 text-xs md:text-sm font-medium overflow-x-hidden">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1 p-3 bg-gray-50 rounded-xl">
              <span className="text-[10px] uppercase text-gray-400 font-bold">基本信息</span>
              <p>姓名：<span className="font-bold">{item.name}</span></p>
              <p>手机：<span className="font-bold">{item.phone}</span></p>
              <p>性别：<span className="font-bold text-blue-600">{item.gender || '未知'}</span></p>
              <p>微信号：<span className="font-bold text-green-600">{item.wechatId || '未留'}</span></p>
            </div>
            <div className="flex flex-col gap-1 p-3 bg-gray-50 rounded-xl">
              <span className="text-[10px] uppercase text-gray-400 font-bold">教育/认证</span>
              <p>大学：<span className="font-bold">{item.university}</span></p>
              <p>身份：<span className="font-bold">{item.grade}</span></p>
              <p>专业：<span className="font-bold text-orange-600">{item.major}</span></p>
              <p>认证：<span className={`font-bold ${item.verifyStatus === '已认证' ? 'text-green-600' : 'text-gray-400'}`}>{item.verifyStatus}</span></p>
            </div>
          </div>
          
          <div className="p-3 border border-gray-100 rounded-xl">
            <p className="text-[10px] uppercase text-gray-400 font-bold mb-1">身份证号</p>
            <p className="font-mono">{item.idCard || '未填写'}</p>
          </div>

          <div className="p-3 border border-gray-100 rounded-xl">
            <p className="text-[10px] uppercase text-gray-400 font-bold mb-1">可授科目</p>
            <p className="font-bold">{item.subjects}</p>
          </div>

          <div className="p-3 border border-gray-100 rounded-xl">
            <p className="text-[10px] uppercase text-gray-400 font-bold mb-1">意向区域</p>
            <p className="text-gray-600">{item.intendedAreas || '全城'}</p>
          </div>

          <div className="p-3 border border-gray-100 rounded-xl">
            <p className="text-[10px] uppercase text-gray-400 font-bold mb-1">辅导方式</p>
            <p className="text-gray-600">{item.tutoringModes || '待议'}</p>
          </div>

          <div className="p-3 bg-gray-100 rounded-xl">
            <p className="text-[10px] uppercase text-gray-400 font-bold mb-1">个人简介</p>
            <p className="text-gray-500 italic leading-relaxed whitespace-pre-wrap text-xs">{item.bio || '无简介'}</p>
          </div>

          {item.verificationAuditDocs && (
            <div className="space-y-3">
              <p className="text-[10px] uppercase text-gray-400 font-black border-l-2 border-orange-500 pl-2">实名资质审核材料</p>
              <div className="grid grid-cols-2 gap-3">
                 <div className="flex flex-col gap-2">
                    <span className="text-[9px] font-bold text-gray-300 uppercase">身份证照片</span>
                    <div className="aspect-[4/3] bg-gray-100 rounded-xl overflow-hidden border border-gray-100 group shadow-sm hover:border-black transition-all cursor-pointer" onClick={() => window.open(item.verificationAuditDocs.idCardUrl, '_blank')}>
                       <img src={item.verificationAuditDocs.idCardUrl} alt="ID Card" className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                    </div>
                 </div>
                 <div className="flex flex-col gap-2">
                    <span className="text-[9px] font-bold text-gray-300 uppercase">学生证照片</span>
                    <div className="aspect-[4/3] bg-gray-100 rounded-xl overflow-hidden border border-gray-100 group shadow-sm hover:border-black transition-all cursor-pointer" onClick={() => window.open(item.verificationAuditDocs.studentCardUrl, '_blank')}>
                       <img src={item.verificationAuditDocs.studentCardUrl} alt="Student Card" className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                    </div>
                 </div>
              </div>
              <p className="text-[9px] font-black text-gray-400 italic">管理员提示：请核对照片姓名、身份证号与系统登记信息是否一致。</p>
            </div>
          )}

          {item.resumeUrl && (
            <div className="p-3 border-2 border-dashed border-gray-100 rounded-xl flex items-center justify-between">
              <div className="flex items-center gap-2 text-blue-600">
                <FileText className="w-5 h-5" />
                <span className="font-bold">教员简历附件已就绪</span>
              </div>
              <button 
                onClick={() => window.open(item.resumeUrl, '_blank')}
                className="px-4 py-2 bg-black text-white text-xs font-bold rounded-lg hover:scale-105 transition-transform"
              >
                点击查看文件
              </button>
            </div>
          )}
        </div>
      );
    } else if (type === 'parent') {
      title = "家长详情";
      content = (
        <div className="space-y-4 text-sm font-medium">
          <div className="flex justify-between border-b pb-2"><span>孩子姓名：</span><span className="font-bold">{item.name}</span></div>
          <div className="flex justify-between border-b pb-2"><span>手机号码：</span><span className="font-bold">{item.phone}</span></div>
          <div className="flex justify-between border-b pb-2"><span>居住地址：</span><span className="font-bold">{item.address}</span></div>
          <div className="flex justify-between border-b pb-2"><span>所属关系：</span><span className="font-bold">{item.relationship || '未知'}</span></div>
        </div>
      );
    }
    setShowInfoModal({ title, content });
  };

  // --- UI Components ---

  const AdminListItem = ({ 
    title, 
    subtitle, 
    tag, 
    tagColor = 'gray' as any, 
    icon, 
    actions 
  }: { 
    title: string; 
    subtitle: string; 
    tag?: string; 
    tagColor?: 'green' | 'blue' | 'orange' | 'red' | 'gray'; 
    icon?: React.ReactNode;
    actions: React.ReactNode;
    key?: any;
  }) => {
    const colorClasses = {
      green: 'bg-green-50 text-green-600 border-green-100',
      blue: 'bg-blue-50 text-blue-600 border-blue-100',
      orange: 'bg-orange-50 text-orange-600 border-orange-100',
      red: 'bg-red-50 text-red-600 border-red-100',
      gray: 'bg-gray-50 text-gray-400 border-gray-100'
    };

    return (
      <div className="p-4 bg-white border border-gray-100 rounded-2xl flex items-center justify-between group hover:shadow-[0_8px_30px_rgb(0,0,0,0.04)] hover:border-gray-300 transition-all duration-500">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-gray-50 rounded-xl flex items-center justify-center border border-gray-100 group-hover:bg-white transition-colors overflow-hidden">
            {icon || <div className="text-gray-300 font-bold text-lg">{title[0]}</div>}
          </div>
          <div>
            <div className="flex items-center gap-2 mb-0.5">
              <h4 className="text-sm font-bold text-gray-900 group-hover:text-black transition-colors">{title}</h4>
              {tag && (
                <span className={`px-2 py-0.5 rounded-full text-[8px] font-black uppercase border ${colorClasses[tagColor] || colorClasses.gray}`}>
                  {tag}
                </span>
              )}
            </div>
            <p className="text-[10px] text-gray-400 font-bold tracking-tight uppercase opacity-70 italic">{subtitle}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {actions}
        </div>
      </div>
    );
  };

  const MessageToast = () => (
    <AnimatePresence>
      {message && (
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20 }}
          className={`fixed bottom-8 left-1/2 -translate-x-1/2 z-[100] px-5 py-2.5 rounded-full shadow-lg text-white text-sm font-semibold flex items-center gap-2 ${message.type === 'error' ? 'bg-red-600' : 'bg-black'}`}
        >
          {message.type === 'error' ? <AlertCircle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
          {message.text}
        </motion.div>
      )}
    </AnimatePresence>
  );

  const Navbar = () => (
    <nav className="fixed top-0 left-0 right-0 h-16 bg-white/80 backdrop-blur-xl z-[60] border-b border-gray-100 px-4 md:px-6 flex items-center justify-between">
      <div className="flex items-center gap-2 cursor-pointer active:scale-95 transition-transform" onClick={() => setView('landing')}>
        <div className="w-8 h-8 bg-black rounded-lg flex items-center justify-center text-white">
          <Sparkles className="w-4 h-4 fill-current" />
        </div>
        <span className="text-lg font-bold tracking-tight text-gray-900">菁变家教</span>
      </div>
      
      <div className="flex items-center gap-4">
        {!profile ? (
          <button onClick={() => setView('auth_phone')} className="bg-black text-white text-xs md:text-sm px-5 py-2 rounded-full font-medium hover:bg-gray-800 transition-all shadow-sm active:scale-95">
            登录 / 注册
          </button>
        ) : (
          <div className="flex items-center gap-3">
            <button onClick={() => setView('dashboard')} className="hidden sm:block text-xs font-semibold text-gray-500 hover:text-black px-2 py-1">工作台</button>
            <div 
              className="w-8 h-8 rounded-full bg-gray-100 border border-gray-200 flex items-center justify-center overflow-hidden cursor-pointer hover:border-black transition-all shrink-0"
              onClick={() => {
                setSelectedRole(profile.role);
                setView('initProfile');
              }}
            >
              <User className="w-4 h-4 text-gray-400" />
            </div>
            <button onClick={handleLogout} className="text-gray-400 hover:text-red-500 transition-colors">
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </nav>
  );

  const InfoModal = () => (
    <AnimatePresence>
      {showInfoModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="bg-white w-full max-w-2xl rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
          >
            <div className="flex items-center justify-between p-8 border-b border-gray-100 shrink-0">
              <h3 className="text-xl font-bold">{showInfoModal.title}</h3>
              <button onClick={() => setShowInfoModal(null)} className="p-2 hover:bg-gray-100 rounded-full transition-colors"><X className="w-5 h-5" /></button>
            </div>
            <div className="p-10 overflow-y-auto flex-1 text-gray-600 leading-relaxed whitespace-pre-wrap min-h-0">
              {showInfoModal.content}
            </div>
            <div className="p-8 bg-gray-50 flex justify-end shrink-0">
              <button onClick={() => setShowInfoModal(null)} className="w-full md:w-auto px-8 py-3 bg-black text-white rounded-xl font-bold">我已阅读并知晓</button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );

  const ConfirmModal = () => (
    <AnimatePresence>
      {showConfirmModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <motion.div 
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="bg-white rounded-[2.5rem] p-10 max-w-sm w-full shadow-2xl text-center"
          >
            <div className="w-16 h-16 bg-red-50 text-red-500 rounded-2xl flex items-center justify-center mx-auto mb-6">
              <AlertCircle className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">{showConfirmModal.title}</h3>
            <p className="text-sm text-gray-400 font-medium mb-10 leading-relaxed">{showConfirmModal.message}</p>
            <div className="grid grid-cols-2 gap-4">
              <button 
                onClick={() => setShowConfirmModal(null)}
                className="py-4 bg-gray-50 text-gray-400 rounded-2xl text-sm font-bold hover:bg-gray-100 transition-colors"
              >
                取消
              </button>
              <button 
                onClick={showConfirmModal.onConfirm}
                className="py-4 bg-red-500 text-white rounded-2xl text-sm font-bold shadow-lg shadow-red-200 hover:bg-red-600 transition-colors"
              >
                确认
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-[#fafafa]">
      <div className="flex flex-col items-center gap-4">
        <div className="w-8 h-8 border-[3px] border-gray-200 border-t-black rounded-full animate-spin"></div>
        <span className="text-xs font-bold tracking-widest text-gray-400 uppercase">菁变家教</span>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#fafafa] font-sans text-gray-900 selection:bg-black selection:text-white flex flex-col overflow-x-hidden">
      <Navbar />
      <MessageToast />
      <InfoModal />
      <ConfirmModal />

      <main className="flex-grow pt-16">
        
        {/* --- Landing Page --- */}
        {view === 'landing' && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="w-full max-w-7xl mx-auto px-4 sm:px-6"
          >
            <section className="pt-20 md:pt-32 pb-16 flex flex-col items-center text-center">
              <motion.div 
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.2 }}
                className="inline-flex items-center gap-2 bg-gray-100 px-3 py-1 rounded-full text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-8"
              >
                <Globe className="w-3 h-3" /> 公益 · 真实 · 免费
              </motion.div>
              <motion.h1 
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.3 }}
                className="text-5xl md:text-8xl font-bold tracking-tighter text-gray-900 max-w-4xl leading-[1.05] mb-8"
              >
                让教育资源在<span className="text-blue-600">透明</span>中自由连接
              </motion.h1>
              <motion.p 
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.4 }}
                className="text-lg md:text-xl text-gray-500 max-w-2xl mb-12 leading-relaxed"
              >
                菁变是一个纯粹的公益性家教信息展示平台。每一条信息均经人工严审，拒绝虚假，让沟通回归本质。
              </motion.p>
              
              <motion.div 
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.5 }}
                className="flex flex-col sm:flex-row items-center gap-6 w-full max-w-2xl"
              >
                <button 
                  onClick={() => { setSelectedRole('parent'); setView('auth_phone'); }}
                  className="w-full bg-black text-white p-6 rounded-[2rem] font-bold text-xl hover:scale-[1.02] active:scale-95 transition-all shadow-2xl shadow-gray-200 flex flex-col items-center gap-1 group"
                >
                  <div className="flex items-center gap-2">我是家长 · 免费发布需求 <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" /></div>
                  <span className="text-xs font-normal opacity-50">名校师资库一键挑选榜样教员</span>
                </button>
                <button 
                  onClick={() => { setSelectedRole('teacher'); setView('auth_phone'); }}
                  className="w-full bg-white border border-gray-200 text-black p-6 rounded-[2rem] font-bold text-xl hover:border-black active:scale-95 transition-all shadow-sm flex flex-col items-center gap-1 group"
                >
                   <div className="flex items-center gap-2">我是老师 · 展示个人简历 <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" /></div>
                   <span className="text-xs font-normal text-gray-400">加入名师展示专区，精准匹配家长</span>
                </button>
              </motion.div>
            </section>
          </motion.div>
        )}

        {/* --- Auth Views --- */}
        {(view === 'auth_phone' || view === 'auth_verify') && (
          <div className="max-w-md mx-auto mt-20 px-4">
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white p-10 rounded-[2.5rem] shadow-sm border border-gray-100 relative text-center"
            >
               <button onClick={() => setView('landing')} className="absolute left-8 top-8 p-2 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                  <ArrowLeft className="w-4 h-4" />
               </button>
              <h2 className="text-2xl font-bold mb-2 mt-8">{view === 'auth_phone' ? '账号登录' : '身份验证'}</h2>
              <p className="text-sm text-gray-400 mb-10">{view === 'auth_phone' ? '使用手机号登录或开启您的菁变账户' : `验证码已发送至 ${phoneNumber}`}</p>
              
              <div className="space-y-5">
                {view === 'auth_phone' ? (
                  <>
                    <div className="relative">
                      <Phone className="absolute left-4 top-4 w-4 h-4 text-gray-300" />
                      <input 
                        type="tel" 
                        value={phoneNumber}
                        onChange={(e) => setPhoneNumber(e.target.value)}
                        placeholder="请输入手机号" 
                        className="w-full pl-12 pr-4 py-4 bg-gray-50 border border-gray-100 rounded-2xl focus:ring-2 focus:ring-black outline-none transition-all font-medium"
                      />
                    </div>
                    <button onClick={handleStartAuth} className="w-full bg-black text-white py-4 rounded-2xl font-bold hover:bg-gray-800 transition active:scale-[0.98]">发送验证码</button>
                  </>
                ) : (
                  <>
                    <div className="flex justify-center gap-3 mb-6">
                      <input 
                        type="text" 
                        maxLength={6}
                        value={verificationCode}
                        onChange={(e) => setVerificationCode(e.target.value)}
                        placeholder="· · · · · ·" 
                        className="w-full py-5 text-center text-4xl font-bold tracking-[0.5em] bg-gray-50 border border-gray-100 rounded-2xl outline-none focus:ring-2 focus:ring-black"
                      />
                    </div>
                    <button onClick={handleVerifyAndLogin} className="w-full bg-black text-white py-4 rounded-2xl font-bold hover:bg-gray-800 transition active:scale-[0.98]">登录进入</button>
                    <button onClick={() => setView('auth_phone')} className="text-xs font-bold text-gray-400 hover:text-black transition-colors">修改手机号</button>
                  </>
                )}
              </div>
            </motion.div>
          </div>
        )}

        {/* --- Role Selection --- */}
        {view === 'roleSelection' && (
          <div className="max-w-4xl mx-auto py-24 px-4 text-center">
            <motion.h2 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-4xl font-bold mb-4 tracking-tighter text-gray-900"
            >
              选择您的初始身份
            </motion.h2>
            <motion.p 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="text-gray-400 mb-16"
            >
              一旦选定身份，将无法在系统内再次修改
            </motion.p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
               <RoleCard 
                  title="我是教员" 
                  desc="我是大学生，希望展示个人简历，通过知识分享提升自我。" 
                  icon={<GraduationCap className="w-10 h-10" />} 
                  onClick={() => { setSelectedRole('teacher'); setView('initProfile'); }} 
               />
               <RoleCard 
                  title="我是家长" 
                  desc="我需要寻找优秀教员，为孩子发布针对性的家教招聘信息。" 
                  icon={<Users className="w-10 h-10" />} 
                  onClick={() => { setSelectedRole('parent'); setView('initProfile'); }} 
               />
            </div>
          </div>
        )}

        {/* --- Profile Initialization / Edit --- */}
        {view === 'initProfile' && (
          <div className="max-w-xl mx-auto py-16 px-4">
             <motion.div 
               initial={{ opacity: 0, y: 20 }}
               animate={{ opacity: 1, y: 0 }}
               className="bg-white p-10 rounded-[2.5rem] shadow-sm border border-gray-100 relative"
             >
               <button onClick={() => profile ? setView('dashboard') : setView('roleSelection')} className="absolute left-8 top-10 p-2 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                 {profile ? <X className="w-4 h-4" /> : <ArrowLeft className="w-4 h-4" />}
               </button>
               <h2 className="text-2xl font-bold mb-10 text-gray-900 mt-12 text-center">{profile ? '个人资料' : `完善${selectedRole === 'teacher' ? '教员' : '家长'}信息`}</h2>
               
               <form onSubmit={(e) => {
                 if (profile?.role === 'admin') {
                   e.preventDefault();
                   setView('dashboard');
                   return;
                 }
                 e.preventDefault();
                 handleFinalizeProfile(Object.fromEntries(new FormData(e.target)));
               }} className="space-y-6">
                  {profile?.role === 'admin' ? (
                    <div className="space-y-6">
                      <div className="flex flex-col gap-2">
                        <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">姓名</label>
                        <div className="w-full p-4 bg-gray-50 border border-gray-100 rounded-2xl text-sm font-medium text-gray-900">黄炯涛</div>
                      </div>
                      <div className="flex flex-col gap-2">
                        <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">联系电话</label>
                        <div className="w-full p-4 bg-gray-50 border border-gray-100 rounded-2xl text-sm font-medium text-gray-900">15528027808</div>
                      </div>
                      <button type="button" onClick={() => setView('dashboard')} className="w-full bg-black text-white py-5 rounded-2xl font-bold transition-all shadow-sm mt-4">
                        返回工作台
                      </button>
                    </div>
                  ) : selectedRole === 'teacher' ? (
                    <>
                      <div className="flex flex-col gap-2 items-center mb-6">
                        <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest text-center">头像照片 *</label>
                        <div className="relative group cursor-pointer" onClick={() => document.getElementById('avatar-upload').click()}>
                          <img src={avatarUrl || profile?.avatarUrl || "https://api.dicebear.com/7.x/notionists/svg?seed=Teacher"} className="w-24 h-24 rounded-full object-cover border-4 border-white shadow-lg bg-gray-50" />
                          <div className="absolute inset-0 bg-black/40 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                            <Upload className="w-6 h-6 text-white" />
                          </div>
                          {uploadingAvatar && <div className="absolute inset-0 bg-white/80 rounded-full flex items-center justify-center"><div className="w-6 h-6 border-2 border-black border-t-transparent rounded-full animate-spin"></div></div>}
                        </div>
                        <input type="file" id="avatar-upload" className="hidden" accept="image/*" onChange={async (e) => {
                          if (!e.target.files?.length) return;
                          setUploadingAvatar(true);
                          try {
                            const res = await uploadFile(e.target.files[0]);
                            setAvatarUrl(res.url);
                            showMsg("头像上传成功", "success");
                          } catch (err: any) {
                            showMsg("头像上传失败", "error");
                          } finally {
                            setUploadingAvatar(false);
                          }
                        }}/>
                      </div>
                      <InputBox label="您的姓名" name="name" required placeholder="请输入您的真实姓名" defaultValue={profile?.name} />
                      <div className="flex flex-col gap-3">
                         <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">性别 *</label>
                         <div className="flex gap-6">
                            <label className="flex items-center gap-2 text-sm font-bold"><input type="radio" name="gender" value="男" defaultChecked={profile?.gender === '男'} required className="w-4 h-4 accent-black" /> 男</label>
                            <label className="flex items-center gap-2 text-sm font-bold"><input type="radio" name="gender" value="女" defaultChecked={profile?.gender === '女'} required className="w-4 h-4 accent-black" /> 女</label>
                         </div>
                      </div>
                      <InputBox label="身份证号" name="idCard" required placeholder="为您验证身份使用，对其他用户保密" defaultValue={profile?.idCard} />
                      <InputBox label="微信号" name="wechatId" required placeholder="接单或沟通联络所需" defaultValue={profile?.wechatId} />
                      <InputBox label="在读/毕业大学" name="university" required placeholder="例如：复旦大学" defaultValue={profile?.university} />
                      <InputBox label="所学专业" name="major" required placeholder="例如：软件工程" defaultValue={profile?.major} />
                      <SelectBox 
                        label="目前身份" 
                        name="grade" 
                        required 
                        defaultValue={profile?.grade} 
                        options={['本科大一学生', '本科大二学生', '本科大三学生', '本科大四学生', '本科大五学生', '硕士研究生一年级', '硕士研究生二年级', '硕士研究生三年级', '硕士研究生四年级', '硕士研究生五年级', '博士研究生一年级', '博士研究生二年级', '博士研究生三年级', '博士研究生四年级', '博士研究生五年级', '本科毕业', '硕士毕业', '博士毕业', '其他学生']} 
                      />
                      <div className="flex flex-col gap-2">
                        <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">当前所在地（学校位置/工作位置/家庭位置）*</label>
                        <AddressSelector defaultValue={profile?.address} name="address" />
                      </div>
                      <div className="flex flex-col gap-2">
                        <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">意向授课区域（多选） *</label>
                        <MultiAddressSelector defaultValue={profile?.intendedAreas} name="intendedAreas" />
                      </div>
                      <div className="flex flex-col gap-2">
                        <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">教授科目（多选） *</label>
                        <MultiSubjectDropdown defaultValue={profile?.subjects} name="subjects" />
                      </div>
                      <div className="flex flex-col gap-2">
                        <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">辅导方式（多选）</label>
                        <TutoringModesSelector defaultValue={profile?.tutoringModes} name="tutoringModes" />
                      </div>
                      <div className="flex flex-col gap-2">
                        <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">个人简介（可后续补充填写）</label>
                        <textarea name="bio" rows={6} className="w-full p-4 bg-gray-50 border border-gray-100 rounded-2xl outline-none focus:ring-1 focus:ring-black text-sm leading-relaxed" placeholder="描述您的教学经历和授课风格等" defaultValue={profile?.bio}></textarea>
                        
                        <div className="mt-2 p-4 bg-blue-50/50 border border-blue-100 rounded-2xl flex flex-col gap-3">
                           <p className="text-xs font-bold text-blue-800">💡 优质简介参考示例（请结合自身真实情况撰写）：</p>
                           <ul className="text-[11px] text-blue-700/80 space-y-2 list-disc list-inside">
                             <li>2025年1月,杨浦区初二张同学,辅导新概念英文,一直帮她辅导新概念第二册学好全册内容,最后英文一直跃居班级第一。</li>
                             <li>2026年2月，浦东新区李同学，期终考试学员数学从40分提高到80分。</li>
                             <li>2025.10-2026.4 广东省重点学校重点班高二女生（寒假未补习），补习物理，物理从20多分提升至70多分，成绩稳定。</li>
                             <li className="pt-1 mt-1 border-t border-blue-100/50">我主要辅导高中学生的数学，熟悉高中的知识点，掌握高中各个不同模块做题方法，对高考有一定的把握。善于与孩子沟通，能够发现优点及薄弱的地方。善于引导孩子学会自主学习，养成举一反三的能力，对孩子宽严并济。</li>
                           </ul>
                           <p className="text-xs font-bold text-red-500 mt-1">（请尽量丰富您的家教经验，三条或五条以上为佳，确保家长看完对您建立起充分的信任！）</p>
                        </div>
                      </div>
                      
                      {profile && (
                        <div className="flex flex-col gap-2">
                          <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">外链 / 简历附件文档 (PDF/Word)</label>
                          <div className="p-1 bg-gray-50 border border-gray-100 rounded-[1.25rem] flex items-center justify-between">
                            <div className="flex items-center gap-3 pl-3 py-2 flex-1">
                              {uploadingResume ? (
                                <div className="w-4 h-4 border-2 border-gray-400 border-t-black rounded-full animate-spin"></div>
                              ) : (
                                <div className="p-2 bg-white rounded-xl shadow-sm"><FileText className="w-4 h-4 text-blue-500" /></div>
                              )}
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-bold text-gray-900 truncate">{(resumeUrl || profile?.resumeUrl) ? (resumeName || profile?.resumeName || "已上传简历文档") : "未上传简历 (强烈建议上传)"}</p>
                              </div>
                            </div>
                            <div className="flex gap-1 pr-1">
                              {(resumeUrl || profile?.resumeUrl) && (
                                <button type="button" onClick={() => window.open(resumeUrl || profile?.resumeUrl, '_blank')} className="px-4 py-3 bg-white shadow-sm hover:shadow-md rounded-xl text-xs font-bold transition-all whitespace-nowrap">
                                  预览
                                </button>
                              )}
                              <button type="button" onClick={() => document.getElementById('resume-upload')?.click()} className="px-4 py-3 bg-black text-white rounded-xl text-xs font-bold hover:scale-[1.02] shadow-sm transition-all whitespace-nowrap">
                                { (resumeUrl || profile?.resumeUrl) ? "重新上传" : "点击上传" }
                              </button>
                            </div>
                            <input type="file" className="hidden" id="resume-upload" accept=".pdf,.doc,.docx" onChange={async (e) => {
                              if (!e.target.files?.length) return;
                              setUploadingResume(true);
                              try {
                                const res = await uploadFile(e.target.files[0]);
                                setResumeUrl(res.url);
                                setResumeName(e.target.files[0].name);
                                showMsg("简历附件上传成功", "success");
                              } catch (err: any) {
                                showMsg("简历上传失败", "error");
                              } finally {
                                setUploadingResume(false);
                              }
                            }} />
                          </div>
                        </div>
                      )}

                      <button type="submit" className="w-full bg-black text-white py-5 rounded-2xl font-bold transition-all shadow-sm mt-4">
                        {profile ? '完成编辑' : '完成资料设置'}
                      </button>
                    </>
                  ) : (
                    <>
                      <InputBox label="孩子姓名" name="name" required placeholder="请输入孩子姓名" defaultValue={profile?.name} />
                      <div className="flex flex-col gap-2">
                        <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">您与孩子的关系 *</label>
                        <div className="relative">
                          <select name="relationship" required className="w-full p-4 bg-gray-50 border border-gray-100 rounded-2xl outline-none focus:ring-1 focus:ring-black text-sm appearance-none bg-transparent" defaultValue={profile?.relationship || ""}>
                            <option value="" disabled>请选择对应关系</option>
                            <option value="母子">母子</option>
                            <option value="父子">父子</option>
                            <option value="本人">本人</option>
                            <option value="爷孙">爷孙</option>
                            <option value="其他">其他</option>
                          </select>
                          <ChevronDown className="absolute right-4 top-4 w-4 h-4 text-gray-400 pointer-events-none" />
                        </div>
                      </div>
                      <div className="flex flex-col gap-2">
                        <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">辅导地址 *</label>
                        <AddressSelector defaultValue={profile?.address} name="address" />
                      </div>
                      <button type="submit" className="w-full bg-black text-white py-5 rounded-2xl font-bold hover:bg-gray-800 transition shadow-sm mt-4">
                        {profile ? '完成编辑' : '完成注册'}
                      </button>
                    </>
                  )}
               </form>
             </motion.div>
          </div>
        )}

        {/* --- Dashboard --- */}
        {view === 'dashboard' && profile && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
              <motion.div 
                 initial={{ opacity: 0, y: 20 }}
                 animate={{ opacity: 1, y: 0 }}
                 className={`p-10 rounded-[2.5rem] shadow-sm border border-gray-100 flex flex-col md:flex-row justify-between items-start md:items-end gap-8 mb-12 ${profile.role === 'admin' ? 'bg-black text-white' : 'bg-white text-gray-900'}`}
              >
                 <div className="space-y-2">
                    <div className="flex items-center gap-3">
                      <h2 className="text-4xl font-bold tracking-tight">{profile.role === 'admin' ? profile.name : (profile.role === 'teacher' ? `${profile.name} 老师` : `${profile.name} 家长`)}</h2>
                      {profile.verifyStatus === '已认证' && (
                         <div className="flex items-center gap-1 bg-blue-50 text-blue-600 px-3 py-1 rounded-full text-[10px] font-bold border border-blue-100">
                           <Verified className="w-3 h-3" /> 已实名认证
                         </div>
                       )}
                    </div>
                    <p className="text-sm font-semibold opacity-50 uppercase tracking-widest">
                       {profile.role === 'admin' ? '总系统管理员' : (profile.role === 'teacher' ? '菁变教员' : '菁选家长用户')} · {profile.phone}
                    </p>
                 </div>
                 <div className="flex flex-wrap items-center gap-4 w-full md:w-auto">
                    {profile.role === 'parent' && (
                      <>
                        <button onClick={() => setView('browseTutors')} className="flex-1 md:flex-none bg-blue-600 text-white px-8 py-4 rounded-full text-sm font-bold shadow-xl hover:bg-blue-700 hover:scale-[1.03] transition-all flex items-center justify-center gap-2">
                          <Sparkles className="w-4 h-4" /> 师资展示专区
                        </button>
                        <button onClick={() => setView('postJob')} className="flex-1 md:flex-none bg-black text-white px-8 py-4 rounded-full text-sm font-bold shadow-xl hover:scale-[1.03] transition-all">免费发布需求</button>
                      </>
                    )}
                    {profile.role === 'teacher' && <button onClick={() => setView('browseJobs')} className="flex-1 md:flex-none bg-black text-white px-8 py-4 rounded-full text-sm font-bold shadow-xl hover:scale-[1.03] transition-all">浏览需求广场</button>}
                 </div>
              </motion.div>

              {profile.role === 'teacher' && profile.verifyStatus === '未认证' && (
                <motion.div 
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="mb-10 p-6 bg-orange-50 border border-orange-100 rounded-[2rem] flex items-center gap-4 text-orange-700"
                >
                  <div className="p-3 bg-white rounded-xl shadow-sm"><AlertCircle className="w-6 h-6" /></div>
                  <div>
                    <p className="font-bold">实名认证提示</p>
                    <p className="text-xs opacity-70">为了保障平台服务质量，请尽早提交认证资料以获取接单权限。</p>
                  </div>
                </motion.div>
              )}

             <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
                <div className="lg:col-span-2">
                   <div className="bg-white p-10 rounded-[2.5rem] border border-gray-100 shadow-sm min-h-[400px]">
                      
                      {profile.role === 'teacher' ? (
                        <div className="space-y-10">
                           {profile.verifyStatus !== '已认证' && (
                             <div className="p-8 bg-gray-50 border border-gray-100 rounded-[2rem] flex items-center justify-between gap-6">
                                <div className="flex items-center gap-5">
                                   <div className={`p-4 rounded-2xl ${profile.verifyStatus === '审核中' ? 'bg-orange-100 text-orange-600' : 'bg-gray-100 text-gray-400'}`}>
                                      <ShieldCheck className="w-8 h-8" />
                                   </div>
                                   <div>
                                      <p className="font-bold text-lg">实名资质认证</p>
                                      <p className="text-xs text-gray-400 font-bold uppercase tracking-tight">
                                         {profile.verifyStatus === '审核中' ? '资料审核中，请耐心等待' : '未认证：建议上传证件提高信任度'}
                                      </p>
                                   </div>
                                </div>
                                {profile.verifyStatus === '未认证' && (
                                  <button onClick={() => setView('verify_id')} className="px-6 py-2.5 bg-black text-white rounded-xl text-xs font-bold hover:scale-105 transition-all shadow-sm">立即申请</button>
                                )}
                             </div>
                           )}
                           <div className="space-y-6">
                              <h3 className="text-xl font-bold flex items-center gap-2 text-black"><LayoutDashboard className="w-6 h-6" /> 教员管理</h3>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                                 <ActionCard 
                                    title="浏览家长需求" 
                                    desc={`${requests.filter(r => r.status === 'approved').length} 个待应聘公告`} 
                                    icon={<Search className="w-7 h-7" />} 
                                    onClick={() => setView('browseJobs')}
                                    accent
                                 />
                                 <ActionCard 
                                    title="我的对外展示" 
                                    desc="预览家长视角的个人简历及推荐排序" 
                                    icon={<FileSearch className="w-7 h-7" />} 
                                    onClick={() => setView('browseTutors')}
                                 />
                              </div>
                           </div>
                        </div>
                      ) : profile.role === 'admin' ? (
                         <div className="space-y-10">
                            <div className="flex justify-between items-center">
                              <h3 className="text-xl font-bold flex items-center gap-2 text-black"><ShieldCheck className="w-6 h-6" /> 管理总控制台</h3>
                              <div className="flex bg-gray-100 p-1 rounded-xl">
                                <TabBtn active={adminTab === 'audit'} onClick={() => setAdminTab('audit')} label="需求审核" />
                                <TabBtn active={adminTab === 'verification'} onClick={() => setAdminTab('verification')} label="认证审核" />
                                <TabBtn active={adminTab === 'tutors'} onClick={() => setAdminTab('tutors')} label="教员管理" />
                                <TabBtn active={adminTab === 'parents'} onClick={() => setAdminTab('parents')} label="家长管理" />
                              </div>
                            </div>
                            {adminTab === 'audit' && (
                              <div className="grid grid-cols-1 gap-4">
                                {requests.map(req => (
                                  <AdminListItem 
                                    key={req.id}
                                    title={`${req.subject} · ${req.parentName}`}
                                    subtitle={`${new Date(req.createdAt).toLocaleDateString()} · ${req.phone}`}
                                    tag={req.status === 'approved' ? '已通过' : '待审核'}
                                    tagColor={req.status === 'approved' ? 'green' : 'orange'}
                                    icon={<div className="font-bold text-gray-400">{req.subject[0]}</div>}
                                    actions={
                                      <>
                                        <button onClick={() => showItemDetail(req, 'request')} className="p-2.5 bg-gray-50 text-blue-600 rounded-xl hover:bg-blue-600 hover:text-white transition-all duration-300 shadow-sm"><Eye className="w-4 h-4" /></button>
                                        {req.status === 'pending' && <button onClick={() => handleApprove(req.id)} className="p-2.5 bg-gray-50 text-green-600 rounded-xl hover:bg-green-600 hover:text-white transition-all duration-300 shadow-sm"><CheckCircle2 className="w-4 h-4" /></button>}
                                        <button onClick={() => handleDelete(req.id, 'request')} className="p-2.5 bg-gray-50 text-gray-400 hover:bg-red-500 hover:text-white rounded-xl transition-all duration-300 shadow-sm"><Trash2 className="w-4 h-4" /></button>
                                      </>
                                    }
                                  />
                                ))}
                                {requests.length === 0 && <p className="text-center py-20 text-gray-300 font-bold uppercase tracking-widest text-[10px]">No audit requests found</p>}
                              </div>
                            )}
                            {adminTab === 'verification' && (
                              <div className="grid grid-cols-1 gap-4">
                                {tutors.filter(t => t.verifyStatus !== '未认证').length === 0 && <p className="text-center py-20 text-gray-300 font-bold uppercase tracking-widest text-[10px]">No verification tasks found</p>}
                                {tutors.filter(t => t.verifyStatus !== '未认证').map(t => (
                                  <AdminListItem 
                                    key={t.phone}
                                    title={`${t.name} · ${t.university}`}
                                    subtitle={t.phone}
                                    tag={t.verifyStatus}
                                    tagColor={t.verifyStatus === '已认证' ? 'blue' : 'orange'}
                                    icon={<User className="w-5 h-5 text-gray-300" />}
                                    actions={
                                      <>
                                        <button onClick={() => showItemDetail(t, 'tutor')} className="p-2.5 bg-gray-50 text-blue-600 rounded-xl hover:bg-blue-600 hover:text-white transition-all duration-300 shadow-sm"><Eye className="w-4 h-4" /></button>
                                        {t.verifyStatus === '审核中' ? (
                                          <div className="flex gap-2 ml-2">
                                            <button onClick={() => handleVerifyTutor(t.phone, '已认证')} className="px-4 py-2 bg-green-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:scale-105 active:scale-95 transition-all shadow-md shadow-green-100">通过</button>
                                            <button onClick={() => handleVerifyTutor(t.phone, '未认证')} className="px-4 py-2 bg-red-50 text-red-600 rounded-xl text-[10px] font-black border border-red-100 hover:bg-red-500 hover:text-white transition-all">拒绝</button>
                                          </div>
                                        ) : (
                                          <button 
                                            onClick={() => {
                                              setShowConfirmModal({
                                                title: "确认取消认证",
                                                message: "确定取消该教员的实名认证状态吗？取消后教员需重新提交资料。",
                                                onConfirm: () => {
                                                  handleVerifyTutor(t.phone, '未认证');
                                                  setShowConfirmModal(null);
                                                }
                                              });
                                            }} 
                                            className="px-4 py-2 bg-orange-50 text-orange-600 rounded-xl text-[10px] font-black border border-orange-100 hover:bg-orange-500 hover:text-white transition-all ml-2"
                                          >取消认证</button>
                                        )}
                                      </>
                                    }
                                  />
                                ))}
                              </div>
                            )}
                            {adminTab === 'tutors' && (
                               <div className="grid grid-cols-1 gap-4">
                                  {tutors.map(t => (
                                    <AdminListItem 
                                      key={t.phone}
                                      title={t.name}
                                      subtitle={`${t.phone} · ${t.university}`}
                                      tag={t.verifyStatus === '已认证' ? 'Verified' : ''}
                                      tagColor="green"
                                      icon={<User className="w-5 h-5 text-gray-300" />}
                                      actions={
                                        <>
                                          <button onClick={() => showItemDetail(t, 'tutor')} className="p-2.5 bg-gray-50 text-blue-600 rounded-xl hover:bg-blue-600 hover:text-white transition-all duration-300 shadow-sm"><Eye className="w-4 h-4" /></button>
                                          <button onClick={() => handleDelete(t.phone, 'tutor')} className="p-2.5 bg-gray-50 text-gray-300 hover:bg-red-500 hover:text-white rounded-xl transition-all duration-300 shadow-sm"><Trash2 className="w-4 h-4" /></button>
                                        </>
                                      }
                                    />
                                  ))}
                                  {tutors.length === 0 && <p className="text-center py-20 text-gray-300 font-bold uppercase tracking-widest text-[10px]">No tutor records</p>}
                               </div>
                            )}
                            {adminTab === 'parents' && (
                               <div className="grid grid-cols-1 gap-4">
                                  {parents.map((p: any) => (
                                    <AdminListItem 
                                      key={p.phone}
                                      title={`孩子：${p.name}`}
                                      subtitle={`联系家长：${p.phone} · ${p.relationship || '家长'}`}
                                      icon={<Users className="w-5 h-5 text-gray-300" />}
                                      actions={
                                        <>
                                          <button onClick={() => showItemDetail(p, 'parent')} className="p-2.5 bg-gray-50 text-blue-600 rounded-xl hover:bg-blue-600 hover:text-white transition-all duration-300 shadow-sm"><Eye className="w-4 h-4" /></button>
                                          <button onClick={() => handleDelete(p.phone, 'parent')} className="p-2.5 bg-gray-50 text-gray-300 hover:bg-red-500 hover:text-white rounded-xl transition-all duration-300 shadow-sm"><Trash2 className="w-4 h-4" /></button>
                                        </>
                                      }
                                    />
                                  ))}
                                  {parents.length === 0 && <p className="text-center py-20 text-gray-300 font-bold uppercase tracking-widest text-[10px]">No parent records</p>}
                               </div>
                            )}
                         </div>
                      ) : (
                         <div className="space-y-10">
                            <h3 className="text-xl font-bold flex items-center gap-2"><Clock className="w-6 h-6" /> 需求管理</h3>
                            <div className="space-y-5">
{requests.filter(r => r.phone === phoneNumber).length === 0 && <p className="text-center py-20 text-gray-300 font-medium">尚未发布需求</p>}
                               {requests.filter(r => r.phone === phoneNumber).map(req => (
                                 <div key={req.id} className="p-8 bg-gray-50 rounded-[2rem] border border-transparent hover:border-gray-200 transition-all flex items-center justify-between group">
                                    <div>
                                       <div className="flex items-center gap-3">
                                          <p className="font-bold text-xl text-gray-900">{req.subject}</p>
                                          <span className={`px-2.5 py-1 rounded-full text-[9px] font-bold uppercase ${req.status === 'approved' ? 'bg-green-100 text-green-700' : 'bg-gray-200 text-gray-500'}`}>{req.status === 'approved' ? '发布中' : '审核中'}</span>
                                       </div>
                                       <div className="flex items-center gap-2 mt-2 text-gray-400 font-semibold text-xs"><MapPin className="w-4 h-4" /> {req.address}</div>
                                       <div className="flex items-center gap-2 text-gray-600 font-bold text-xs mt-1"><GraduationCap className="w-4 h-4" /> {req.grade}</div>
                                       <div className="mt-2 p-4 bg-white rounded-xl border border-gray-100 text-xs text-gray-500 leading-relaxed max-w-md">
                                          <p className="font-bold text-[10px] uppercase text-gray-300 mb-1">具体要求细节</p>
                                          {req.notes}
                                       </div>
                                    </div>
                                    <button onClick={() => handleDelete(req.id, 'request')} className="p-4 bg-white text-gray-400 hover:text-red-500 rounded-2xl opacity-0 group-hover:opacity-100 transition-all shadow-sm"><Trash2 className="w-5 h-5" /></button>
                                 </div>
                               ))}
                            </div>
                         </div>
                      )}
                   </div>
                </div>

                <div className="space-y-10">
                   <div className="bg-black p-10 rounded-[2.5rem] text-white shadow-2xl shadow-gray-200">
                      <h4 className="text-xs font-bold uppercase tracking-widest border-b border-gray-800 pb-5 mb-8 text-gray-500">快速导航</h4>
                      <div className="space-y-5">
                         <NavItem label="家教发布准则" onClick={() => setShowInfoModal({ title: '发布准则', content: `1. 真实：不得发布虚假信息。\n2. 地址：需提供大致区域。\n3. 尊重：禁止骚扰或歧视。` })} />
                         <NavItem label="安全须知" onClick={() => setShowInfoModal({ title: '安全须知', content: `1. 试讲：建议告知亲友上门地址。\n2. 隐私：不泄露身份证号。\n3. 现场：如感不妥请立即离开。` })} />
                         <NavItem label="需求公示广场" onClick={() => setView('browseJobs')} />
                         <NavItem label="师资展示专区" onClick={() => setView('browseTutors')} />
                         <NavItem label="联系官方支持" onClick={() => setShowInfoModal({ title: '在线客服', content: '服务邮箱：support@jingbian.com' })} />
                      </div>
                   </div>
                   <div className="p-8 rounded-[2rem] bg-blue-50 border border-blue-100">
                      <div className="flex items-center gap-2 text-blue-600 font-bold text-xs uppercase mb-4"><Shield className="w-4 h-4" /> 安全申明</div>
                      <p className="text-xs text-blue-800 leading-relaxed font-medium">菁变作为公益信息展示平台，不对线下交易过程及安全性承担责任，请务必核实对方身份。</p>
                   </div>
                </div>
             </div>
          </div>
        )}
        {/* --- Post Job --- */}
        {view === 'postJob' && (
          <div className="max-w-xl mx-auto py-16 px-4">
             <motion.div 
               initial={{ opacity: 0, y: 20 }}
               animate={{ opacity: 1, y: 0 }}
               className="bg-white p-10 rounded-[2.5rem] shadow-sm border border-gray-100 relative"
             >
               <button onClick={() => setView('dashboard')} className="absolute left-8 top-10 p-2 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"><ArrowLeft className="w-4 h-4" /></button>
               <h2 className="text-2xl font-bold mb-10 text-center mt-12 tracking-tight">免费发布需求</h2>
               <form onSubmit={(e) => {
                 e.preventDefault();
                 const formData = new FormData(e.target as HTMLFormElement);
                 const data = Object.fromEntries(formData);
                 const scheduleItems = Array.from(formData.getAll('schedule_item'));
                 (data as any).schedule = scheduleItems.join(', ');
                 handlePost(data);
               }} className="space-y-8">
                  <ParentSubjectSelect name="subject" required />
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <SelectBox 
                      label="学生年级" 
                      name="grade" 
                      required 
                      options={['一年级', '二年级', '三年级', '四年级', '五年级', '六年级', '初一', '初二', '初三', '高一', '高二', '高三']} 
                    />
                    <SelectBox 
                      label="学生性别" 
                      name="childGender" 
                      required 
                      options={['男', '女', '不限']} 
                    />
                  </div>

                  <div className="space-y-4">
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest pl-1">授课时间安排 *</label>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <SelectBox 
                        label="每周次数" 
                        name="frequency" 
                        required 
                        options={['每周1次', '每周2次', '每周3次', '每周4次', '每周5次', '每周6次', '每周7次']} 
                      />
                      <SelectBox 
                        label="每次时长" 
                        name="duration" 
                        required 
                        options={['1小时', '1.5小时', '2小时', '2.5小时', '3小时', '3.5小时', '4小时', '4.5小时', '5小时']} 
                      />
                    </div>
                    
                    <div className="flex flex-col gap-3 p-5 bg-gray-50 rounded-[2rem] border border-gray-100">
                      <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest leading-none">可上课的具体时间</span>
                      <div className="flex flex-wrap gap-2">
                        {['周一', '周二', '周三', '周四', '周五', '周六', '周日'].map(day => (
                          <label key={day} className="flex items-center gap-2 cursor-pointer group">
                            <input type="checkbox" name="schedule_item" value={day} className="hidden peer" />
                            <div className="px-4 py-2 bg-white border border-gray-100 rounded-xl text-[10px] font-bold text-gray-400 transition-all peer-checked:bg-black peer-checked:text-white peer-checked:border-black group-hover:border-gray-300 shadow-sm">
                              {day}
                            </div>
                          </label>
                        ))}
                      </div>
                    </div>
                  </div>

                  <InputBox 
                    label="课酬/费用 (如 120/h 或 200/次)" 
                    name="fee" 
                    placeholder="请输入预期的课酬标准" 
                    required 
                  />

                  <div className="flex flex-col gap-2">
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest pl-1">辅导地址 *</label>
                    <AddressSelector name="address" />
                  </div>

                  <div className="flex flex-col gap-2">
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest pl-1">孩子情况描述 *</label>
                    <textarea 
                      name="childSituation" 
                      required 
                      rows="3" 
                      className="w-full p-4 bg-gray-50 border border-gray-100 rounded-[1.8rem] outline-none focus:ring-1 focus:ring-black font-medium text-sm transition-all" 
                      placeholder="请描述孩子的基础、性格及目前的学习困惑..."
                    ></textarea>
                  </div>

                  <div className="flex flex-col gap-2">
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest pl-1">具体要求细节 *</label>
                    <textarea 
                      name="notes" 
                      required 
                      rows="3" 
                      className="w-full p-4 bg-gray-50 border border-gray-100 rounded-[1.8rem] outline-none focus:ring-1 focus:ring-black font-medium text-sm transition-all" 
                      placeholder="对老师的具体要求，如学校、经验等..."
                    ></textarea>
                  </div>

                  <button type="submit" className="w-full bg-gray-900 text-white py-6 rounded-[2.2rem] font-black text-lg hover:bg-black hover:scale-[1.01] active:scale-[0.98] transition-all shadow-2xl shadow-black/10">
                    {loading ? '发布中...' : '提交系统一审核验'}
                  </button>
               </form>
             </motion.div>
          </div>
        )}

        {/* --- Browse Jobs --- */}
        {view === 'browseJobs' && (
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-20 min-h-screen">
               <div className="flex flex-col md:flex-row items-end justify-between mb-12 gap-6">
                  <div className="space-y-2">
                    <div className="inline-flex items-center gap-2 px-3 py-1 bg-black text-white text-[10px] font-black uppercase tracking-[0.2em] rounded-full">
                       <Sparkles className="w-3 h-3 text-blue-400" /> Opportunities
                    </div>
                    <h2 className="text-5xl md:text-6xl font-black tracking-tight text-gray-900 leading-tight">需求公示广场</h2>
                    <p className="text-lg text-gray-400 font-medium font-bold">查看最新发布的公益家教需求，为您匹配最合适的志愿者机会</p>
                  </div>
                  <button onClick={() => setView('dashboard')} className="group flex items-center gap-2 px-6 py-3 bg-white border border-gray-100 rounded-2xl text-[11px] font-black uppercase tracking-widest hover:bg-gray-900 hover:text-white transition-all shadow-sm">
                     <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" /> 返回我的工作台
                  </button>
               </div>

               <div className="flex flex-wrap items-center gap-4 mb-12 p-3 bg-white/50 backdrop-blur-xl rounded-[2.5rem] border border-white shadow-xl max-w-4xl">
                 <div className="flex-1 min-w-[200px] relative">
                    <select 
                       className="w-full px-6 py-4 bg-white border border-gray-50 rounded-2xl outline-none font-bold text-sm shadow-sm hover:border-black transition-all appearance-none cursor-pointer"
                       value={browseSubject}
                       onChange={e => setBrowseSubject(e.target.value)}
                    >
                       <option value="全部">全部学科</option>
                       {Object.entries(SUBJECTS_DATA).map(([cat, subs]) => (
                         <optgroup key={cat} label={cat}>
                            {subs.map(sub => <option key={sub} value={sub}>{sub}</option>)}
                         </optgroup>
                       ))}
                    </select>
                    <ChevronDown className="absolute right-6 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                 </div>
                 <div className="flex-1 min-w-[200px]">
                    <AreaFilterSelector value={browseArea} onChange={setBrowseArea} />
                 </div>
               </div>

               <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                  {requests.filter(req => {
                    const statusMatch = req.status === 'approved';
                    const subjectMatch = browseSubject === '全部' || req.subject === browseSubject;
                    const areaMatch = !browseArea || (req.address && req.address.includes(browseArea));
                    return statusMatch && subjectMatch && areaMatch;
                  }).map(req => (
                     <motion.div 
                       key={req.id}
                       initial={{ opacity: 0, y: 30 }}
                       whileInView={{ opacity: 1, y: 0 }}
                       viewport={{ once: true }}
                       className="bg-white p-6 rounded-[2.5rem] border border-gray-100 shadow-[0_15px_50px_rgba(0,0,0,0.03)] hover:shadow-[0_40px_80px_rgba(0,0,0,0.08)] transition-all duration-700 flex flex-col group relative overflow-hidden"
                     >
                        <div className="absolute top-0 right-0 w-32 h-32 bg-gray-50 rounded-bl-[5rem] -z-10 group-hover:scale-110 transition-transform duration-700" />
                        
                        <div className="flex justify-between items-start mb-6">
                           <div className="flex flex-wrap gap-2">
                             <div className="px-4 py-1.5 bg-black text-white text-[10px] font-black uppercase tracking-widest rounded-full shadow-lg">{req.subject}</div>
                             <div className="px-4 py-1.5 bg-gray-100 text-gray-500 text-[10px] font-black uppercase tracking-widest rounded-full">{req.grade}</div>
                           </div>
                           <div className={`px-4 py-1.5 rounded-full text-[10px] font-black flex items-center gap-2 ${req.childGender === '男' ? 'bg-blue-50 text-blue-600' : 'bg-pink-50 text-pink-600'}`}>
                              <div className={`w-1.5 h-1.5 rounded-full ${req.childGender === '男' ? 'bg-blue-400' : 'bg-pink-400'}`} /> {req.childGender || '不限'}
                           </div>
                        </div>

                        <div className="mb-6">
                           <h3 className="text-3xl font-black text-gray-900 tracking-tighter mb-2">{(req.parentName?.[0] || '某') + '同学'}</h3>
                           <div className="flex items-center gap-2 text-xs text-gray-400 font-bold uppercase tracking-widest leading-none">
                             <MapPin className="w-3.5 h-3.5 text-blue-500" /> 
                             {req.address?.replace(/ /g, '/') || '未知区域'}
                           </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3 mb-6">
                           <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100 flex flex-col gap-1 group-hover:bg-white transition-colors">
                              <div className="flex items-center gap-2 text-[8px] font-black text-gray-400 uppercase tracking-widest leading-none"><Clock className="w-3 h-3" /> 授课频率</div>
                              <div className="text-[11px] font-black text-gray-900 mt-1">{req.frequency || '一周多次'} <span className="mx-1 text-gray-200">/</span> {req.duration || '2小时'}</div>
                           </div>
                           <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100 flex flex-col gap-1 group-hover:bg-white transition-colors">
                              <div className="flex items-center gap-2 text-[8px] font-black text-gray-400 uppercase tracking-widest leading-none"><Zap className="w-3 h-3" /> 预估酬费</div>
                              <div className="text-[11px] font-black text-gray-900 mt-1">{req.fee || '面议'}</div>
                           </div>
                        </div>

                        <div className="mb-6 space-y-2">
                           <div className="flex items-center gap-2 text-[9px] font-black text-gray-300 uppercase tracking-widest pl-1 leading-none"><Calendar className="w-3 h-3 text-gray-300" /> 可上课时间</div>
                           <div className="flex flex-wrap gap-1.5">
                              {(req.schedule || '').split(',').filter(Boolean).map(day => (
                                 <span key={day} className="px-3 py-1 bg-white border border-gray-100 rounded-lg text-[9px] font-bold text-gray-500">{day.trim()}</span>
                              ))}
                           </div>
                        </div>

                        <div className="space-y-4 mb-8 flex-grow">
                           <div className="p-5 bg-gray-50 rounded-[2rem] border border-gray-100 group-hover:bg-white transition-colors relative">
                              <Quote className="absolute top-4 right-4 w-5 h-5 text-gray-200" />
                              <p className="text-[9px] font-black text-gray-400 mb-2 tracking-widest uppercase leading-none">孩子情况概括</p>
                              <div className="space-y-2">
                                <p className="text-xs text-gray-600 leading-relaxed font-bold italic line-clamp-3">{req.childSituation || '暂无描述'}</p>
                                {(req.childSituation?.split('\n').length > 3 || (req.childSituation || '').length > 60) && (
                                  <button onClick={() => setShowInfoModal({ title: '孩子情况详情', content: <div className="p-8 text-sm leading-relaxed text-gray-600 font-medium whitespace-pre-wrap">{req.childSituation}</div> })} className="text-[10px] font-black text-blue-500 hover:text-blue-700 underline underline-offset-4 uppercase tracking-widest">点击查看全文</button>
                                )}
                              </div>
                           </div>
                           <div className="p-5 bg-gray-900 rounded-[2rem] text-white/90 relative overflow-hidden">
                              <div className="absolute inset-0 bg-gradient-to-br from-blue-500/10 to-purple-500/10 opacity-50" />
                              <p className="text-[9px] font-black text-white/30 uppercase mb-2 tracking-widest relative z-10 leading-none">具体要求细节</p>
                              <div className="space-y-2 relative z-10">
                                <p className="text-xs leading-relaxed font-black line-clamp-3">{req.notes || '暂无具体要求'}</p>
                                {(req.notes?.split('\n').length > 3 || (req.notes || '').length > 60) && (
                                  <button onClick={() => setShowInfoModal({ title: '具体要求详情', content: <div className="p-8 text-sm leading-relaxed text-gray-900 font-bold whitespace-pre-wrap">{req.notes}</div> })} className="text-[10px] font-black text-white/40 hover:text-white underline underline-offset-4 uppercase tracking-widest">点击查看全文</button>
                                )}
                              </div>
                           </div>
                        </div>

                        <button onClick={() => setShowInfoModal({
                             title: '获取联系方式',
                             content: (
                               <div className="flex flex-col items-center py-6 px-4 text-center">
                                 <div className="w-16 h-16 bg-gray-50 rounded-[1.5rem] flex items-center justify-center mb-5 shadow-sm">
                                   <MessageSquare className="w-8 h-8 text-gray-900" />
                                 </div>
                                 <p className="mb-4 text-[13px] font-bold text-red-500 leading-relaxed max-w-[280px]">
                                   目前因信息泄露风险、线下交易风险，请扫码添加官方微信，联系客服获取具体联系方式。
                                 </p>
                                 <div className="relative p-1.5 bg-white border border-gray-100 rounded-[2rem] shadow-xl mb-6">
                                    <div className="absolute inset-0 bg-blue-500/5 blur-2xl rounded-full" />
                                    <img src="/wechat_qr.png" alt="WeChat QR Code" className="w-56 h-56 object-cover rounded-[1.6rem] relative z-10" />
                                 </div>
                                 <p className="text-[9px] font-black text-gray-300 uppercase tracking-widest italic">菁变公益 · 安全 · 真实 · 免费</p>
                               </div>
                             )
                           })} className="w-full py-4 bg-gray-900 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-black hover:scale-[1.01] transition-all shadow-xl shadow-gray-200">
                           查看联系方式
                        </button>
                     </motion.div>
                  ))}
               </div>
            </div>
        )}


        {view === 'verify_id' && (
           <div className="max-w-3xl mx-auto px-4 py-24">
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white p-12 rounded-[3.5rem] shadow-[0_20px_60px_rgba(0,0,0,0.05)] border border-gray-100"
              >
                <div className="flex items-center justify-between mb-12">
                   <button onClick={() => setView('dashboard')} className="group flex items-center gap-3 text-gray-400 hover:text-black transition-all text-xs font-black uppercase tracking-widest">
                      <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" /> 返回工作台
                   </button>
                   <div className="px-5 py-2 bg-blue-50 text-blue-700 rounded-full text-[10px] font-black uppercase tracking-widest">Verification Protocol</div>
                </div>

                <div className="flex items-center gap-6 mb-12">
                   <div className="w-20 h-20 bg-gray-900 rounded-[2rem] flex items-center justify-center shadow-2xl shadow-black/20">
                      <ShieldCheck className="w-10 h-10 text-white" />
                   </div>
                   <div>
                      <h2 className="text-4xl font-black tracking-tight text-gray-900 leading-tight">实名资质认证</h2>
                      <p className="text-lg text-gray-400 font-medium">请按照指引提供真实的身份与学历凭证</p>
                   </div>
                </div>

                <form onSubmit={async (e) => {
                  e.preventDefault();
                  setLoading(true);
                  try {
                    if (!idCardPreview || !studentCardPreview) {
                      showMsg("请确保两张证件照片均已上传成功", "error");
                      return;
                    }
                    await submitVerification(idCardPreview, studentCardPreview);
                    showMsg("资料已提交，请耐心等待审核", "success");
                    setView('dashboard');
                    getProfile().then(setProfile);
                  } catch (err: any) {
                    showMsg(err.message, "error");
                  } finally {
                    setLoading(false);
                  }
                }} className="space-y-12">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                    <div className="space-y-4">
                      <label className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] pl-2">身份证照片/合影 *</label>
                      <div className="group relative aspect-[4/3] bg-gray-50 border-2 border-dashed border-gray-200 rounded-[2.5rem] flex flex-col items-center justify-center overflow-hidden hover:border-black hover:bg-white transition-all duration-500">
                        {idCardPreview ? (
                          <>
                            <img src={idCardPreview} alt="ID card preview" className="w-full h-full object-cover" />
                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-all duration-500 backdrop-blur-sm">
                              <label className="cursor-pointer bg-white px-8 py-3 rounded-full text-[10px] font-black uppercase tracking-widest shadow-2xl hover:scale-105 active:scale-95 transition-all">更换凭证</label>
                            </div>
                          </>
                        ) : (
                          <div className="text-center p-8">
                            <div className="w-16 h-16 bg-white rounded-[1.5rem] flex items-center justify-center mx-auto mb-5 shadow-sm group-hover:shadow-xl transition-all duration-500"><Upload className="w-8 h-8 text-gray-300" /></div>
                            <p className="text-xs text-gray-400 font-bold mb-1">点击上传或拖拽文件</p>
                            <p className="text-[10px] text-gray-300 font-medium">清晰可见姓名与身份证号</p>
                          </div>
                        )}
                        <input type="file" required accept="image/*" className="absolute inset-0 opacity-0 cursor-pointer" onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                             const url = await uploadFile(file);
                             setIdCardPreview(url.url);
                          }
                        }} />
                      </div>
                    </div>

                    <div className="space-y-4">
                      <label className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] pl-2">学生证/毕业证照片 *</label>
                      <div className="group relative aspect-[4/3] bg-gray-50 border-2 border-dashed border-gray-200 rounded-[2.5rem] flex flex-col items-center justify-center overflow-hidden hover:border-black hover:bg-white transition-all duration-500">
                        {studentCardPreview ? (
                          <>
                            <img src={studentCardPreview} alt="Student card preview" className="w-full h-full object-cover" />
                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-all duration-500 backdrop-blur-sm">
                              <label className="cursor-pointer bg-white px-8 py-3 rounded-full text-[10px] font-black uppercase tracking-widest shadow-2xl hover:scale-105 active:scale-95 transition-all">更换凭证</label>
                            </div>
                          </>
                        ) : (
                          <div className="text-center p-8">
                            <div className="w-16 h-16 bg-white rounded-[1.5rem] flex items-center justify-center mx-auto mb-5 shadow-sm group-hover:shadow-xl transition-all duration-500"><GraduationCap className="w-8 h-8 text-gray-300" /></div>
                            <p className="text-xs text-gray-400 font-bold mb-1">上传学信网或证件照片</p>
                            <p className="text-[10px] text-gray-300 font-medium">需包含学校、姓名、年度</p>
                          </div>
                        )}
                        <input type="file" required accept="image/*" className="absolute inset-0 opacity-0 cursor-pointer" onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                             const url = await uploadFile(file);
                             setStudentCardPreview(url.url);
                          }
                        }} />
                      </div>
                    </div>
                  </div>

                  <div className="bg-blue-50/50 p-8 rounded-[2.5rem] border border-blue-100 flex gap-6 items-start">
                    <Shield className="w-8 h-8 text-blue-600 shrink-0" />
                    <div>
                      <p className="text-sm font-black text-blue-900 mb-2 uppercase tracking-widest">隐私安全公示 (Privacy Shield)</p>
                      <p className="text-xs text-blue-700/70 leading-relaxed font-bold">
                        您的证件资料仅用于平合内部人工核验。审核通过后，证件照片将被 256 位加密存储于安全节点。我们郑重承诺绝不向任何第三方机构泄露您的核心隐私信息。
                      </p>
                    </div>
                  </div>

                  <button 
                    type="submit" 
                    disabled={loading}
                    className="w-full bg-gray-900 text-white py-6 rounded-[2rem] font-black text-lg hover:bg-black hover:scale-[1.01] active:scale-[0.98] transition-all shadow-2xl shadow-black/10 disabled:opacity-50 disabled:scale-100"
                  >
                    {loading ? '数据加密上传中...' : '提交官方实名认证'}
                  </button>
                </form>
              </motion.div>
           </div>
        )}

        {view === 'browseTutors' && (
          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-24 min-h-screen">
             {/* Decorative Background Elements */}
             <div className="absolute top-0 right-0 -z-10 w-[600px] h-[600px] bg-blue-50/50 rounded-full blur-[120px] opacity-60 pointer-events-none" />
             <div className="absolute bottom-0 left-0 -z-10 w-[400px] h-[400px] bg-purple-50/30 rounded-full blur-[100px] opacity-40 pointer-events-none" />

             {/* Hero Header */}
             <div className="flex flex-col md:flex-row items-end justify-between mb-10 gap-8 text-center md:text-left">
                <div className="space-y-4">
                  <div className="inline-flex items-center gap-2 px-3 py-1 bg-black text-white text-[10px] font-black uppercase tracking-[0.2em] rounded-full shadow-lg">
                     <Sparkles className="w-3 h-3 text-blue-400" /> Elite Network
                  </div>
                  <h2 className="text-5xl md:text-6xl font-black tracking-tight text-gray-900 leading-tight">师资展示专区</h2>
                  <p className="text-lg text-gray-400 font-medium max-w-2xl leading-relaxed mx-auto md:mx-0">汇聚顶尖名校志愿者教员，为您匹配最具温度与深度的公益家教资源</p>
                </div>
                <button 
                  onClick={() => setView('dashboard')} 
                  className="group px-8 py-4 bg-white hover:bg-gray-900 hover:text-white text-gray-900 rounded-[2rem] text-xs font-black transition-all border border-gray-100 shadow-sm flex items-center gap-3 active:scale-95 ring-1 ring-transparent hover:ring-gray-900/10"
                >
                   <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" /> 
                   <span>返回工作台</span>
                </button>
             </div>

             {/* Premium Glassmorphism Filter Bar */}
             <div className="flex flex-col lg:flex-row items-center gap-4 mb-12 p-3 bg-white/40 backdrop-blur-3xl rounded-[3rem] border border-white/60 shadow-[0_20px_50px_rgba(0,0,0,0.04)] ring-1 ring-gray-900/5 max-w-5xl mx-auto transition-all hover:shadow-[0_30px_60px_rgba(0,0,0,0.06)]">
                <div className="w-full lg:flex-1">
                   <SimpleSubjectSelect activeSubject={tutorSubjectFilter} onChange={setTutorSubjectFilter} />
                </div>
                <div className="w-full lg:w-[150px]">
                   <div className="relative group">
                      <select 
                        className="w-full pl-6 pr-10 py-4 bg-white border border-gray-100 rounded-[1.8rem] outline-none font-bold text-sm shadow-sm appearance-none cursor-pointer hover:border-black transition-all focus:ring-4 focus:ring-black/5"
                        value={tutorGenderFilter}
                        onChange={e => setTutorGenderFilter(e.target.value)}
                      >
                        <option value="全部">全部性别</option>
                        {['男', '女'].map(g => <option key={g} value={g}>{g}</option>)}
                      </select>
                      <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none group-hover:text-black transition-colors" />
                   </div>
                </div>
                <div className="w-full lg:flex-[1.5]">
                   <AreaFilterSelector value={tutorAreaFilter} onChange={setTutorAreaFilter} />
                </div>
                <div className="hidden xl:flex items-center gap-4 px-8 py-4 bg-gray-900 text-white rounded-[1.8rem] shadow-xl hover:shadow-black/20 transition-all cursor-default group">
                   <Users className="w-5 h-5 text-white/40 group-hover:text-blue-400 transition-colors" />
                   <div className="flex flex-col">
                      <span className="text-[10px] font-black text-white/40 uppercase tracking-widest leading-none mb-1">Network</span>
                      <span className="text-xs font-black whitespace-nowrap leading-none">{tutors.length} 位精英教员</span>
                   </div>
                </div>
             </div>

             {/* Tutor Grid */}
             <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {tutors.filter(t => {
                  const hasSubject = tutorSubjectFilter === '全部' || (t.subjects && t.subjects.includes(tutorSubjectFilter));
                  const hasGender = tutorGenderFilter === '全部' || t.gender === tutorGenderFilter;
                  const hasArea = !tutorAreaFilter || (t.address && t.address.includes(tutorAreaFilter)) || (t.intendedAreas && t.intendedAreas.includes(tutorAreaFilter.replace(/ /g, '-')));
                  return hasSubject && hasGender && hasArea;
                }).map(tutor => (
                  <motion.div 
                    key={tutor.phone}
                    initial={{ opacity: 0, scale: 0.98, y: 20 }}
                    whileInView={{ opacity: 1, scale: 1, y: 0 }}
                    whileHover={{ y: -8 }}
                    viewport={{ once: true }}
                    className="bg-white p-4 rounded-[2rem] border border-gray-100 shadow-[0_8px_40px_rgba(0,0,0,0.02)] group hover:shadow-[0_25px_60px_rgba(0,0,0,0.08)] transition-all duration-500 flex flex-col min-h-[380px] relative overflow-hidden"
                  >
                     {/* Card Header */}
                     <div className="relative mb-2">
                        <div className="flex items-start justify-between">
                           <div className="relative group/avatar">
                              <div className="w-18 h-18 bg-gray-50 rounded-[1.8rem] flex items-center justify-center overflow-hidden border-2 border-white shadow-xl group-hover/avatar:rotate-6 transition-transform duration-700">
                                 <img src={tutor.avatarUrl || ("https://api.dicebear.com/7.x/notionists/svg?seed=" + tutor.name)} alt="Avatar" className="w-full h-full object-cover" />
                              </div>
                              {tutor.verifyStatus === '已认证' && (
                                <div className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full border-2 border-white flex items-center justify-center bg-gray-900 shadow-md">
                                   <ShieldCheck className="w-3.5 h-3.5 text-white" />
                                </div>
                              )}
                           </div>
                           <div className="flex flex-col items-end gap-3 pt-2">
                              <div className={`px-6 py-2.5 rounded-full text-[11px] font-black shadow-sm flex items-center gap-2.5 ${tutor.gender === '男' ? 'bg-blue-50 text-blue-700' : 'bg-pink-50 text-pink-700'}`}>
                                 <div className={`w-2 h-2 rounded-full animate-pulse ${tutor.gender === '男' ? 'bg-blue-500' : 'bg-pink-500'}`} />
                                 {tutor.gender || '未知'}
                              </div>
                              {tutor.verifyStatus === '已认证' && (
                                 <div className="flex flex-col items-end">
                                    <span className="text-[10px] font-black text-gray-300 uppercase tracking-[0.2em] pr-1">Verified Member</span>
                                    <span className="text-[10px] font-bold text-green-600 mt-1 flex items-center gap-1">已通过实名认证 <Check className="w-3 h-3" /></span>
                                 </div>
                              )}
                           </div>
                        </div>
                        
                        <div className="mt-1.5">
                           <h3 className="text-lg font-black text-gray-900 tracking-tight leading-tight mb-1.5">{formatTutorName(tutor.name)}</h3>
                           
                           <div className="space-y-2">
                              <div className="flex items-center gap-3 text-gray-900">
                                 <div className="w-7 h-7 bg-gray-50 rounded-xl flex items-center justify-center border border-gray-100 shadow-sm group-hover:bg-white transition-colors">
                                    <School className="w-3.5 h-3.5 text-gray-400" />
                                 </div>
                                 <span className="text-[13px] font-bold">{tutor.university} <span className="mx-1.5 text-gray-200">/</span> {tutor.grade}</span>
                              </div>
                              <div className="flex items-center gap-3 text-gray-500">
                                 <div className="w-7 h-7 bg-gray-50 rounded-xl flex items-center justify-center border border-gray-100 shadow-sm group-hover:bg-white transition-colors">
                                    <GraduationCap className="w-3.5 h-3.5 text-gray-400" />
                                 </div>
                                 <span className="text-[13px] font-semibold">{tutor.major || '全科教育名师'}</span>
                              </div>
                           </div>
                        </div>
                     </div>

                     <div className="flex-1 flex flex-col justify-between">
                        <div className="space-y-2">
                           {/* Subjects Row */}
                           <div className="space-y-2">
                              <div className="flex items-center gap-2 text-[9px] font-black text-gray-300 uppercase tracking-[0.2em] pl-1">
                                 <BookOpen className="w-3 h-3" /> 教授科目
                              </div>
                              <div className="flex flex-wrap gap-1.5">
                                 {(tutor.subjects || '').split(',').filter(Boolean).map(s => (
                                    <span key={s} className="px-3 py-1.5 bg-white border border-gray-100 text-gray-900 text-[9px] font-black rounded-lg hover:border-black transition-all cursor-default shadow-sm">{s.trim()}</span>
                                 ))}
                              </div>
                           </div>

                           {/* Location & Modes */}
                           <div className="flex flex-col gap-3 pt-3 border-t border-gray-900/5">
                              {tutor.intendedAreas && (
                                 <div className="space-y-2">
                                    <div className="flex items-center gap-2 text-[9px] font-black text-gray-300 uppercase tracking-[0.2em] pl-1">
                                       <MapPin className="w-3 h-3" /> 教授区域
                                    </div>
                                    <div className="flex flex-wrap items-center gap-1.5">
                                       {tutor.intendedAreas.split(';').filter(Boolean).map((area: string) => (
                                          <span key={area} className="text-[9px] font-bold text-gray-600 bg-white border border-gray-100 shadow-sm px-3 py-1.5 rounded-lg hover:border-black transition-all">
                                             {area.replace(/-/g, '')}
                                          </span>
                                       ))}
                                    </div>
                                 </div>
                              )}
                              {tutor.tutoringModes && (
                                 <div className="space-y-2">
                                    <div className="flex items-center gap-2 text-[9px] font-black text-gray-300 uppercase tracking-[0.2em] pl-1">
                                       <Clock className="w-3 h-3" /> 辅导方式
                                    </div>
                                    <div className="flex flex-wrap items-center gap-1.5">
                                       {tutor.tutoringModes.split(',').filter(Boolean).map((m: string) => (
                                          <span key={m} className="text-[9px] font-bold text-gray-600 bg-white border border-gray-100 shadow-sm px-3 py-1.5 rounded-lg hover:border-black transition-all">
                                             {m}
                                          </span>
                                       ))}
                                    </div>
                                 </div>
                              )}
                           </div>
                        </div>

                        {/* Bio Expansion Control */}
                        <div className="mt-4">
                           <button 
                             onClick={(e) => {
                               e.stopPropagation();
                               setExpandedBios(prev => ({...prev, [tutor.phone]: true}));
                             }}
                             className="w-full flex items-center justify-center gap-2 py-3 bg-gray-50 border border-gray-100 rounded-2xl text-[10px] font-black text-gray-900 shadow-sm hover:bg-gray-900 hover:text-white transition-all active:scale-[0.98]"
                           >
                              阅读教员简介
                              <ArrowRight className="w-3 h-3" />
                           </button>
                        </div>
                     </div>

                     {/* Floating Bio Overlay (Drawer Style) */}
                     <AnimatePresence>
                        {expandedBios[tutor.phone] && (
                           <motion.div 
                             initial={{ y: "100%" }}
                             animate={{ y: 0 }}
                             exit={{ y: "100%" }}
                             transition={{ type: "spring", damping: 25, stiffness: 200 }}
                             className="absolute inset-0 z-20 bg-gray-50/98 backdrop-blur-xl p-8 flex flex-col"
                           >
                              <div className="flex items-center justify-between mb-6">
                                 <div className="flex items-center gap-2 px-3 py-1 bg-white border border-gray-100 rounded-full shadow-sm">
                                    <Quote className="w-3 h-3 text-gray-400" />
                                    <span className="text-[9px] font-black uppercase tracking-widest text-gray-500">Tutor Profile</span>
                                 </div>
                                 <button 
                                   onClick={() => setExpandedBios(prev => ({...prev, [tutor.phone]: false}))}
                                   className="w-7 h-7 flex items-center justify-center bg-white border border-gray-100 rounded-full shadow-sm hover:scale-110 active:scale-95 transition-all"
                                 >
                                    <X className="w-3.5 h-3.5 text-gray-900" />
                                 </button>
                              </div>
                              <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar">
                                 <p className="text-[14px] font-bold leading-[1.8] italic text-gray-800 whitespace-pre-wrap">
                                    {tutor.bio || '该教员暂未填写详细简介。'}
                                 </p>
                              </div>
                              <div className="mt-6 pt-6 border-t border-gray-200/50">
                                 <button 
                                   onClick={() => setExpandedBios(prev => ({...prev, [tutor.phone]: false}))}
                                   className="w-full py-4 bg-gray-900 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest hover:scale-[1.02] active:scale-[0.98] transition-all shadow-xl"
                                 >
                                    返回卡片
                                 </button>
                              </div>
                           </motion.div>
                        )}
                     </AnimatePresence>
                  </motion.div>
                ))}
             </div>
          </div>
        )}

      </main>

      <footer className="bg-white border-t border-gray-100 py-8 px-4 md:px-6 mt-8">
         <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-8">
            <div className="flex flex-col items-center md:items-start gap-3">
               <div className="flex items-center gap-2">
                 <div className="w-6 h-6 bg-black rounded flex items-center justify-center text-white"><Sparkles className="w-3 h-3" /></div>
                 <span className="font-bold tracking-tight text-gray-900 text-sm">菁变家教</span>
               </div>
               <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">© 2026 菁变家教 · 专注纯公益信息展示服务</p>
            </div>
            <div className="flex items-center gap-10 text-xs font-bold text-gray-400 uppercase tracking-widest">
               <button onClick={() => setShowInfoModal({ title: '服务协议', content: `1. 您需具备完全民事行为能力。
2. 平台不对线下约定纠纷承担连带责任。` })} className="hover:text-black transition-colors">服务协议</button>
               <button onClick={() => setShowInfoModal({ title: '免责声明', content: `1. 信息由用户自主发布，平台负责初审。
2. 请务必保护个人隐私安全。` })} className="hover:text-black transition-colors">免责声明</button>
               <button onClick={() => setShowInfoModal({ title: '合作咨询', content: '联系邮箱：biz@jingbian.com' })} className="hover:text-black transition-colors">合作咨询</button>
            </div>
         </div>
      </footer>
    </div>
  );
}


const CHINA_ADDRESS_DATA = {
  "上海市": {
    "上海市": ["黄浦区", "徐汇区", "长宁区", "静安区", "普陀区", "虹口区", "杨浦区", "闵行区", "宝山区", "嘉定区", "浦东新区", "金山区", "松江区", "青浦区", "奉贤区", "崇明区"]
  },
  "北京市": {
    "北京市": ["东城区", "西城区", "朝阳区", "丰台区", "石景山区", "海淀区", "门头沟区", "房山区", "通州区", "顺义区", "昌平区", "大兴区", "怀柔区", "平谷区", "延庆区", "密云区"]
  },
  "广东省": {
    "广州市": ["荔湾区", "越秀区", "海珠区", "天河区", "白云区", "黄埔区", "番禺区", "花都区", "南沙区", "从化区", "增城区"],
    "深圳市": ["罗湖区", "福田区", "南山区", "宝安区", "龙岗区", "盐田区", "龙华区", "坪山区", "光明区"]
  },
  "浙江省": {
    "杭州市": ["上城区", "拱墅区", "西湖区", "滨江区", "萧山区", "余杭区", "富阳区", "临安区", "临平区", "钱塘区"],
    "宁波市": ["海曙区", "江北区", "北仑区", "镇海区", "鄞州区", "奉化区"]
  }
};

const SUBJECTS_DATA: Record<string, string[]> = {
  "小学": ["小学语文", "小学数学", "小学英语", "幼教", "学前教育", "陪玩陪读", "小学陪读", "小学奥数"],
  "初中": ["初一初二语文", "初一初二数学", "初一初二英语", "初一初二物理", "初三语文", "初三数学", "初三英语", "初三物理", "初三化学", "初中政治", "初中历史", "初中地理", "初中生物"],
  "高中": ["高一高二语文", "高一高二数学", "高一高二英语", "高一高二物理", "高一高二化学", "高一高二生物", "高三语文", "高三数学", "高三英语", "高三物理", "高三化学", "高三生物", "高中政治", "高中历史", "高中地理", "信息科技"],
  "大学": ["英语四六级", "雅思", "托福", "高等数学", "考研数学", "考研英语", "考研政治", "考研专业课"],
  "语言": ["英语口语", "日语", "汉语", "德语", "意大利语", "西班牙语", "阿拉伯语", "法语", "俄语", "其他"],
  "艺术": ["音乐", "艺术", "美术", "舞蹈", "体育"],
  "计算机": ["Python", "C++", "其他", "少儿编程"],
  "其他": ["围棋", "口才", "其他"]
};

// --- Helper Components ---

function FeatureCard({ icon, title, desc }) {
  return (
    <motion.div 
      whileHover={{ y: -10 }}
      className="p-10 rounded-[2.5rem] bg-white border border-gray-100 shadow-sm hover:shadow-2xl transition-all duration-500 text-center flex flex-col items-center group"
    >
      <div className="w-16 h-16 bg-gray-50 rounded-2xl flex items-center justify-center mb-8 border border-gray-100 group-hover:scale-110 transition-transform">
        {React.cloneElement(icon, { className: "w-7 h-7 text-gray-900" })}
      </div>
      <h3 className="text-xl font-bold text-gray-900 mb-4 tracking-tight">{title}</h3>
      <p className="text-sm text-gray-400 leading-relaxed font-medium">{desc}</p>
    </motion.div>
  );
}

function RoleCard({ title, desc, icon, onClick }) {
  return (
    <motion.div 
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className="p-12 rounded-[3rem] bg-white border border-gray-100 hover:border-black transition-all cursor-pointer group flex flex-col items-center text-center shadow-sm"
    >
      <div className="w-20 h-20 bg-gray-50 rounded-3xl flex items-center justify-center mb-8 border border-gray-100 group-hover:bg-black group-hover:text-white transition-all">{icon}</div>
      <h3 className="text-2xl font-bold mb-4">{title}</h3>
      <p className="text-sm text-gray-400 font-medium px-6">{desc}</p>
      <div className="mt-10 text-black opacity-0 group-hover:opacity-100 translate-y-2 group-hover:translate-y-0 transition-all"><ChevronRight className="w-8 h-8" /></div>
    </motion.div>
  );
}

function ActionCard({ title, desc, icon, onClick, accent = false }) {
  return (
    <div 
      onClick={onClick}
      className={`p-10 rounded-[2.5rem] border transition-all cursor-pointer group flex flex-col items-center text-center ${accent ? 'bg-black text-white border-transparent shadow-2xl' : 'bg-gray-50 border-gray-100 hover:bg-white'}`}
    >
      <div className={`mb-8 p-5 rounded-2xl ${accent ? 'bg-white/10 text-white' : 'bg-white text-gray-900 shadow-sm group-hover:rotate-6 transition-transform'}`}>{icon}</div>
      <h4 className="font-bold tracking-tight text-lg">{title}</h4>
      <p className="text-[10px] font-bold mt-3 uppercase tracking-widest opacity-60">{desc}</p>
    </div>
  );
}

function NavItem({ label, onClick }) {
  return (
    <div onClick={onClick} className="flex items-center justify-between group cursor-pointer border-b border-gray-800/50 pb-5 last:border-0">
      <span className="text-[11px] font-bold uppercase tracking-widest text-gray-400 group-hover:text-white transition-colors">{label}</span>
      <ArrowRight className="w-4 h-4 text-gray-600 group-hover:text-white group-hover:translate-x-1 transition-all" />
    </div>
  );
}

function InputBox({ label, name, placeholder, required, defaultValue }: { label: string, name: string, placeholder: string, required?: boolean, defaultValue?: string }) {
  return (
    <div className="flex flex-col gap-2">
      <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{label} {required && "*"}</label>
      <input 
        required={required} 
        name={name} 
        defaultValue={defaultValue}
        className="w-full p-4 bg-gray-50 border border-gray-100 rounded-2xl outline-none focus:ring-1 focus:ring-black text-sm font-medium transition-all" 
        placeholder={placeholder} 
      />
    </div>
  );
}

function SelectBox({ label, name, required, defaultValue, options }: { label: string, name: string, required?: boolean, defaultValue?: string, options: string[] }) {
  return (
    <div className="flex flex-col gap-2">
      <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{label} {required && "*"}</label>
      <select 
        required={required} 
        name={name} 
        defaultValue={defaultValue || ""}
        className="w-full p-4 bg-gray-50 border border-gray-100 rounded-2xl outline-none focus:ring-1 focus:ring-black text-sm font-medium transition-all text-gray-900" 
      >
        <option value="" disabled hidden>请选择</option>
        {options.map(opt => <option key={opt} value={opt}>{opt}</option>)}
      </select>
    </div>
  );
}

function TabBtn({ active, onClick, label }) {
  return (
    <button 
      onClick={onClick}
      className={`px-5 py-2.5 rounded-lg text-xs font-bold transition-all ${active ? 'bg-white text-black shadow-sm' : 'text-gray-400 hover:text-gray-600'}`}
    >
      {label}
    </button>
  );
}

function AddressSelector({ name, defaultValue = "" }: { name: string, defaultValue?: string }) {
  const [province, setProvince] = React.useState(defaultValue.split(' ')[0] || "");
  const [city, setCity] = React.useState(defaultValue.split(' ')[1] || "");
  const [district, setDistrict] = React.useState(defaultValue.split(' ')[2] || "");
  const [detail, setDetail] = React.useState(defaultValue.split(' ').slice(3).join(' ') || "");

  const provinces = Object.keys(CHINA_ADDRESS_DATA);
  const cities = province ? Object.keys((CHINA_ADDRESS_DATA as any)[province] || {}) : [];
  const districts = (province && city) ? ((CHINA_ADDRESS_DATA as any)[province]?.[city] || []) : [];

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-3 gap-2">
        <div className="relative">
          <select 
            value={province} 
            onChange={(e) => { setProvince(e.target.value); setCity(""); setDistrict(""); }}
            className="w-full p-3 bg-gray-50 border border-gray-100 rounded-xl outline-none focus:ring-1 focus:ring-black text-xs appearance-none"
          >
            <option value="">省份</option>
            {provinces.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
          <ChevronDown className="absolute right-2 top-3 w-3 h-3 text-gray-400 pointer-events-none" />
        </div>
        <div className="relative">
          <select 
            value={city} 
            disabled={!province}
            onChange={(e) => { setCity(e.target.value); setDistrict(""); }}
            className="w-full p-3 bg-gray-50 border border-gray-100 rounded-xl outline-none focus:ring-1 focus:ring-black text-xs appearance-none disabled:opacity-50"
          >
            <option value="">城市</option>
            {cities.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <ChevronDown className="absolute right-2 top-3 w-3 h-3 text-gray-400 pointer-events-none" />
        </div>
        <div className="relative">
          <select 
            value={district} 
            disabled={!city}
            onChange={(e) => setDistrict(e.target.value)}
            className="w-full p-3 bg-gray-50 border border-gray-100 rounded-xl outline-none focus:ring-1 focus:ring-black text-xs appearance-none disabled:opacity-50"
          >
            <option value="">区域</option>
            {districts.map(d => <option key={d} value={d}>{d}</option>)}
          </select>
          <ChevronDown className="absolute right-2 top-3 w-3 h-3 text-gray-400 pointer-events-none" />
        </div>
      </div>
      <input 
        type="text" 
        placeholder="详细地址（街道、门牌号等）" 
        value={detail}
        onChange={(e) => setDetail(e.target.value)}
        className="w-full p-3 bg-gray-50 border border-gray-100 rounded-xl outline-none focus:ring-1 focus:ring-black text-xs"
      />
      <input type="hidden" name={name} value={`${province} ${city} ${district} ${detail}`.trim()} />
    </div>
  );
}

function AreaFilterSelector({ value, onChange }: { value: string, onChange: (v: string) => void }) {
  const parts = value.split(' ');
  const [province, setProvince] = React.useState(parts[0] || "");
  const [city, setCity] = React.useState(parts[1] || "");
  const [district, setDistrict] = React.useState(parts[2] || "");

  const provinces = Object.keys(CHINA_ADDRESS_DATA);
  const cities = province ? Object.keys((CHINA_ADDRESS_DATA as any)[province] || {}) : [];
  const districts = (province && city) ? ((CHINA_ADDRESS_DATA as any)[province]?.[city] || []) : [];

  return (
    <div className="flex gap-2 items-center w-full">
      <div className="flex-1 flex bg-white border border-gray-100 rounded-[1.5rem] shadow-sm overflow-hidden h-[56px]">
        <select 
          value={province} 
          onChange={(e) => { setProvince(e.target.value); setCity(""); setDistrict(""); onChange(e.target.value); }}
          className="p-4 bg-transparent outline-none font-bold text-sm flex-1 min-w-[80px] border-r border-gray-50 hover:bg-gray-50 transition-colors appearance-none text-center cursor-pointer"
        >
          <option value="">省份</option>
          {provinces.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
        <select 
          value={city} 
          disabled={!province}
          onChange={(e) => { setCity(e.target.value); setDistrict(""); onChange(`${province} ${e.target.value}`); }}
          className="p-4 bg-transparent outline-none font-bold text-sm flex-1 min-w-[80px] border-r border-gray-50 hover:bg-gray-50 transition-colors disabled:opacity-30 appearance-none text-center cursor-pointer"
        >
          <option value="">市/州</option>
          {cities.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
        <select 
          value={district} 
          disabled={!city}
          onChange={(e) => { setDistrict(e.target.value); onChange(`${province} ${city} ${e.target.value}`); }}
          className="p-4 bg-transparent outline-none font-bold text-sm flex-1 min-w-[80px] hover:bg-gray-50 transition-colors disabled:opacity-30 appearance-none text-center cursor-pointer"
        >
          <option value="">区/县</option>
          {districts.map(d => <option key={d} value={d}>{d}</option>)}
        </select>
      </div>
      {(province || city || district) && (
        <button 
          onClick={() => { setProvince(""); setCity(""); setDistrict(""); onChange(""); }}
          className="px-4 py-2 text-gray-400 hover:text-black font-bold text-xs transition-colors"
        >重置</button>
      )}
    </div>
  );
}


function MultiAddressSelector({ name, defaultValue = "" }: { name: string, defaultValue?: string }) {
  const [selectedAreas, setSelectedAreas] = React.useState<string[]>(defaultValue ? defaultValue.split(';') : []);
  
  const [province, setProvince] = React.useState("");
  const [city, setCity] = React.useState("");
  const [district, setDistrict] = React.useState("");
  
  const provinces = Object.keys(CHINA_ADDRESS_DATA);
  const cities = province ? Object.keys((CHINA_ADDRESS_DATA as any)[province] || {}) : [];
  const districts = (province && city) ? ((CHINA_ADDRESS_DATA as any)[province]?.[city] || []) : [];

  const addArea = () => {
    if (!province) return;
    const area = [province, city, district].filter(bool => bool).join('-');
    if (!selectedAreas.includes(area)) {
      setSelectedAreas([...selectedAreas, area]);
    }
    setProvince(""); setCity(""); setDistrict("");
  };

  const removeArea = (area: string) => {
    setSelectedAreas(selectedAreas.filter(a => a !== area));
  };

  return (
    <div className="space-y-3">
      <input type="hidden" name={name} value={selectedAreas.join(';')} />
      <div className="flex flex-wrap gap-2">
        {selectedAreas.map(area => (
          <span key={area} className="bg-gray-100 px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-1">
            {area}
            <div className="hover:bg-gray-200 rounded-full cursor-pointer p-0.5" onClick={() => removeArea(area)}>
              <X className="w-3 h-3 text-gray-500" />
            </div>
          </span>
        ))}
        {selectedAreas.length === 0 && <span className="text-[10px] text-gray-400 mt-1">请从下方添加意向区域...</span>}
      </div>
      
      <div className="flex gap-2 items-center bg-gray-50 p-2 border border-gray-100 rounded-2xl flex-wrap">
        <select value={province} onChange={(e) => { setProvince(e.target.value); setCity(""); setDistrict(""); }} className="flex-1 p-2 bg-transparent outline-none text-xs font-bold min-w-[80px]">
          <option value="">省份</option>
          {provinces.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
        <select value={city} disabled={!province} onChange={(e) => { setCity(e.target.value); setDistrict(""); }} className="flex-1 p-2 bg-transparent outline-none text-xs font-bold disabled:opacity-50 min-w-[80px]">
          <option value="">城市</option>
          {cities.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
        <select value={district} disabled={!city} onChange={(e) => setDistrict(e.target.value)} className="flex-1 p-2 bg-transparent outline-none text-xs font-bold disabled:opacity-50 min-w-[80px]">
          <option value="">区县</option>
          {districts.map(d => <option key={d} value={d}>{d}</option>)}
        </select>
        <button type="button" onClick={addArea} disabled={!province} className="p-2 bg-black text-white rounded-xl disabled:opacity-30 disabled:cursor-not-allowed">
          <PlusCircle className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

function TutoringModesSelector({ name, defaultValue = "" }: { name: string, defaultValue?: string }) {
  const [selected, setSelected] = React.useState<string[]>(defaultValue ? defaultValue.split(',') : []);
  const methods = ['学生上门', '本人上门', '网上辅导', '住家家教'];

  const toggleSelect = (m: string) => {
    if (selected.includes(m)) setSelected(selected.filter(s => s !== m));
    else setSelected([...selected, m]);
  };

  return (
    <div className="flex flex-wrap gap-2">
      <input type="hidden" name={name} value={selected.join(',')} />
      {methods.map(m => {
        const isSelected = selected.includes(m);
        return (
          <div 
            key={m} 
            onClick={() => toggleSelect(m)}
            className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition-all border-2 flex items-center gap-2 select-none ${isSelected ? 'border-black bg-black text-white' : 'border-gray-100 bg-white text-gray-500 hover:border-gray-300'}`}
          >
            {m}
            {isSelected && <CheckCircle2 className="w-4 h-4" />}
          </div>
        );
      })}
    </div>
  );
}


function SimpleSubjectSelect({ activeSubject, onChange }: { activeSubject: string, onChange: (s: string) => void }) {
  return (
    <div className="relative">
      <select 
        className="w-full px-6 py-4 bg-white border border-gray-100 rounded-[1.5rem] outline-none font-bold text-sm shadow-sm appearance-none cursor-pointer hover:border-black transition-all pl-12"
        value={activeSubject}
        onChange={e => onChange(e.target.value)}
      >
        <option value="全部">全部学科</option>
        {Object.entries(SUBJECTS_DATA).map(([cat, subs]) => (
          <optgroup key={cat} label={cat}>
            {subs.map(s => <option key={s} value={s}>{s}</option>)}
          </optgroup>
        ))}
      </select>
      <BookOpen className="absolute left-6 top-4.5 w-4 h-4 text-gray-400 pointer-events-none" />
      <ChevronDown className="absolute right-6 top-4.5 w-4 h-4 text-gray-400 pointer-events-none" />
    </div>
  );
}

function MultiSubjectDropdown({ name, defaultValue = "" }: { name: string, defaultValue?: string }) {
  const [isOpen, setIsOpen] = React.useState(false);
  const [selected, setSelected] = React.useState<string[]>(defaultValue ? defaultValue.split(',').filter(Boolean) : []);
  const [activeCategory, setActiveCategory] = React.useState(Object.keys(SUBJECTS_DATA)[0]);

  const toggleSelect = (s: string) => {
    if (selected.includes(s)) setSelected(selected.filter(i => i !== s));
    else setSelected([...selected, s]);
  };

  return (
    <div className="relative">
      <input type="hidden" name={name} value={selected.join(',')} />
      <div 
        onClick={() => setIsOpen(!isOpen)}
        className="w-full p-4 bg-gray-50 border border-gray-100 rounded-2xl outline-none min-h-[56px] flex flex-wrap gap-2 items-center cursor-pointer hover:border-black transition-all"
      >
        {selected.length === 0 && <span className="text-gray-400 text-sm">请选择教授科目...</span>}
        {selected.map(s => (
          <span key={s} className="px-3 py-1 bg-black text-white text-[10px] font-bold rounded-lg flex items-center gap-1">
            {s}
            <X className="w-3 h-3 hover:text-gray-300" onClick={(e) => { e.stopPropagation(); toggleSelect(s); }} />
          </span>
        ))}
        <ChevronDown className={`ml-auto w-4 h-4 text-gray-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </div>

      {isOpen && (
        <div className="absolute z-50 left-0 right-0 mt-2 bg-white border border-gray-100 rounded-2xl shadow-2xl overflow-hidden flex h-[350px]">
          <div className="w-[120px] bg-gray-50 border-r border-gray-100 overflow-y-auto">
            {Object.keys(SUBJECTS_DATA).map(cat => (
              <div 
                key={cat} 
                onClick={() => setActiveCategory(cat)}
                className={`p-4 text-xs font-bold cursor-pointer transition-colors ${activeCategory === cat ? 'bg-white border-l-4 border-black text-black' : 'text-gray-400 hover:bg-gray-100'}`}
              >
                {cat}
              </div>
            ))}
          </div>
          <div className="flex-1 p-4 overflow-y-auto grid grid-cols-2 gap-2 content-start">
            {SUBJECTS_DATA[activeCategory].map(sub => {
              const isSelected = selected.includes(sub);
              return (
                <div 
                  key={sub} 
                  onClick={() => toggleSelect(sub)}
                  className={`p-3 rounded-xl border-2 text-[11px] font-bold cursor-pointer transition-all flex items-center justify-between ${isSelected ? 'border-black bg-gray-50 text-black' : 'border-gray-50 hover:border-gray-100 text-gray-500'}`}
                >
                  {sub}
                  {isSelected && <CheckCircle2 className="w-4 h-4" />}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
function ParentSubjectSelect({ name, required }: { name: string, required?: boolean }) {
  const [activeCategory, setActiveCategory] = useState(Object.keys(SUBJECTS_DATA)[0]);
  const [selectedSubject, setSelectedSubject] = useState("");
  
  return (
    <div className="flex flex-col gap-2">
      <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest pl-1">授课科目 *</label>
      <div className="flex bg-gray-50 border border-gray-100 rounded-3xl overflow-hidden h-[320px] shadow-sm">
        {/* Level 1: Categories */}
        <div className="w-[130px] bg-white border-r border-gray-100/50 overflow-y-auto custom-scrollbar">
          {Object.keys(SUBJECTS_DATA).map(cat => (
            <div 
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`p-4 text-[11px] font-black uppercase tracking-widest cursor-pointer transition-all border-l-4 ${activeCategory === cat ? 'bg-gray-50 border-black text-black' : 'border-transparent text-gray-400 hover:text-gray-600 hover:bg-gray-50/50'}`}
            >
              {cat}
            </div>
          ))}
        </div>
        {/* Level 2: Subjects */}
        <div className="flex-1 p-4 overflow-y-auto grid grid-cols-2 gap-2 content-start custom-scrollbar bg-gray-50">
          {SUBJECTS_DATA[activeCategory].map(sub => (
            <div 
              key={sub}
              onClick={() => setSelectedSubject(sub)}
              className={`p-3 rounded-2xl border-2 text-[11px] font-bold cursor-pointer transition-all flex items-center justify-between shadow-sm ${selectedSubject === sub ? 'border-black bg-white text-black ring-4 ring-black/5' : 'border-white bg-white/50 text-gray-500 hover:border-gray-200'}`}
            >
              {sub}
              {selectedSubject === sub && <CheckCircle2 className="w-4 h-4 text-black" />}
            </div>
          ))}
        </div>
      </div>
      <input type="hidden" name={name} value={selectedSubject} required={required} />
      {!selectedSubject && required && <p className="text-[10px] text-pink-500 font-bold mt-1 pl-1 italic">请选择具体的授课科目</p>}
    </div>
  );
}
