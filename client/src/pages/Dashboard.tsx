import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { Course, CourseType, getDepartmentForProgramme, resolveCategoryAbbr } from '@syllabusforge/shared';
import {
  FileText,
  Clock,
  CheckCircle2,
  AlertCircle,
  Search,
  Filter,
  PlusCircle,
  Copy,
  ExternalLink,
  Trash2,
  Eye,
  Edit3,
  Award,
  BookOpen,
  GraduationCap,
  Layers,
  Sparkles,
  X,
  Info,
  Lock,
  MessageSquare,
} from 'lucide-react';

// Helper to determine if a course was made/designed by the logged-in user
export const isMadeByCurrentUser = (c: Course, currentUser: any): boolean => {
  if (!c || !currentUser) return false;
  const userEmail = (currentUser.email || '').trim().toLowerCase();
  const userId = String(currentUser.id || currentUser._id || '').trim();
  const userName = (currentUser.name || '').trim().toLowerCase();
  const cleanUserName = userName.replace(/^(dr\.|mr\.|ms\.|mrs\.|er\.|prof\.)\s*/i, '').trim();
  const emailPrefix = userEmail.includes('@') ? userEmail.split('@')[0] : '';

  // Aliases for developer/test accounts
  const isMonicaUser = userEmail.includes('monica') || userEmail.includes('moni') || cleanUserName.includes('monica');

  // 1. Check createdBy
  const createdBy = (c.createdBy || '').trim().toLowerCase();
  if (createdBy) {
    if (userEmail && createdBy === userEmail) return true;
    if (userId && createdBy === userId.toLowerCase()) return true;
    if (emailPrefix && (createdBy === emailPrefix || createdBy.includes(emailPrefix) || emailPrefix.includes(createdBy))) return true;
    if (cleanUserName && (createdBy === cleanUserName || createdBy.includes(cleanUserName) || cleanUserName.includes(createdBy))) {
      return true;
    }
    if (isMonicaUser && (createdBy === 'moni@tce.edu' || createdBy === 'moni')) return true;
  }

  // 2. Check designers
  if (Array.isArray(c.designers)) {
    for (const d of c.designers) {
      if (!d) continue;
      const dEmail = (d.email || '').trim().toLowerCase();
      const dName = (d.name || '').trim().toLowerCase();
      const cleanDName = dName.replace(/^(dr\.|mr\.|ms\.|mrs\.|er\.|prof\.)\s*/i, '').trim();

      if (userEmail && dEmail === userEmail) return true;
      if (emailPrefix && (dEmail === emailPrefix || dEmail.includes(emailPrefix) || emailPrefix.includes(dEmail))) return true;
      if (cleanUserName && (cleanDName === cleanUserName || cleanDName.includes(cleanUserName) || cleanUserName.includes(cleanDName))) {
        return true;
      }
      if (isMonicaUser && (dEmail === 'moni@tce.edu' || cleanDName === 'moni')) return true;
    }
  }

  return false;
};

export const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');
  const [selectedType, setSelectedType] = useState<string>('ALL');
  const [showBanner, setShowBanner] = useState<boolean>(() => {
    return localStorage.getItem('tce_hide_banner') !== 'true';
  });

  const [scope, setScope] = useState<'all' | 'mine'>('mine');
  const [showTypeModal, setShowTypeModal] = useState(false);

  const handleSelectType = (type: CourseType) => {
    setShowTypeModal(false);
    navigate(`/courses/new?type=${type}`);
  };

  useEffect(() => {
    loadCourses();
  }, [user, scope]);

  async function loadCourses() {
    try {
      setLoading(true);
      const params: Record<string, string | number> = { scope };
      const data = await api.getCourses(params);
      setCourses(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to load courses:', err);
      setCourses([]);
    } finally {
      loadCoursesFinished();
    }
  }

  function loadCoursesFinished() {
    setLoading(false);
  }

  const canDeleteCourse = (c: Course) => {
    if (!c || !user) return false;
    if (user.role === 'ADMIN') return true;

    const userDept = (user.department || '').trim().toLowerCase();
    const courseDept = (c.department || getDepartmentForProgramme(c.programmeCode) || '').trim().toLowerCase();
    const progAccess = (user.programmeAccess || []).map(p => p.toUpperCase());
    const isDeptMatch = (userDept && courseDept && userDept === courseDept) ||
      (c.programmeCode && progAccess.includes(c.programmeCode.toUpperCase()));

    if ((user.role === 'BOS_COORDINATOR' || user.role === 'HOD') && isDeptMatch) {
      return c.status === 'SUBMITTED' || c.status === 'RETURNED' || c.status === 'DRAFT';
    }

    if (c.status === 'DRAFT') {
      return isMadeByCurrentUser(c, user);
    }

    return false;
  };

  const handleDelete = async (c: Course, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!c._id) return;
    const isSubmitted = c.status === 'SUBMITTED';
    const courseLabel = c.courseCode ? `${c.courseCode} (${c.courseName})` : c.courseName;
    const prompt = isSubmitted
      ? `Are you sure you want to permanently delete the submitted syllabus document for "${courseLabel}"?\n\nThis action cannot be undone.`
      : `Are you sure you want to delete this syllabus draft?`;
    if (!window.confirm(prompt)) return;
    try {
      await api.deleteCourse(c._id);
      loadCourses();
    } catch (err: any) {
      alert(`Delete error: ${err.message}`);
    }
  };

  const handleRevise = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const res = await api.reviseCourse(id);
      navigate(`/courses/${res.course._id}`);
    } catch (err: any) {
      alert(`Revision error: ${err.message}`);
    }
  };

  const handleSetAsDraft = async (c: Course, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!c._id) return;
    try {
      await api.reviewCourse(c._id, {
        action: 'SET_DRAFT',
        remarks: 'Reverted to draft for editing.',
      });
      loadCourses();
    } catch (err: any) {
      alert(`Failed to set course as draft: ${err.message}`);
    }
  };

  // Strictly display only courses authored/designed by the logged-in user
  const courseList = Array.isArray(courses) ? courses : [];
  const userCourseList = (scope === 'all' && user?.role === 'ADMIN')
    ? courseList
    : courseList.filter(c => isMadeByCurrentUser(c, user));

  const filteredCourses = userCourseList.filter(c => {
    if (!c) return false;
    const matchesSearch =
      (c.courseName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (c.courseCode || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = selectedStatus === 'ALL' || c.status === selectedStatus;
    const matchesType = selectedType === 'ALL' || c.courseType === selectedType;
    return matchesSearch && matchesStatus && matchesType;
  });

  // Summary counts strictly for the currently scoped syllabi
  const draftsCount = userCourseList.filter(c => c && c.status === 'DRAFT').length;
  const submittedCount = userCourseList.filter(c => c && c.status === 'SUBMITTED').length;

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 pt-3 pb-8 space-y-4">
      {/* Sleek Compact TCE Portal Ribbon */}
      {showBanner ? (
        <div className="bg-gradient-to-r from-[#560B0D] via-[#7B1113] to-[#091A2A] rounded-xl px-4 py-2.5 text-white shadow-sm relative overflow-hidden border-b-2 border-[#C59B27] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div className="flex items-center space-x-2.5">
            <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#C59B27] text-slate-900 shadow-xs">
              <Award className="w-3 h-3" />
              <span>Regulation 2026</span>
            </span>
            <h1 className="text-sm font-bold tracking-tight font-tce text-white">
              TCE - Course Design Portal
            </h1>
            <span className="hidden md:inline text-xs text-white/70">
              • Thiagarajar College of Engineering
            </span>
          </div>

          <div className="flex items-center space-x-3 text-xs text-white/90">
            <div>
              <span className="text-[#E2BF53] font-semibold">User:</span>{' '}
              <span className="font-bold">{user?.name}</span> ({user?.role})
            </div>
            <span className="text-white/30 hidden sm:inline">•</span>
            <div className="hidden sm:inline text-white/80">
              {user?.department || 'Curriculum Development Cell'}
            </div>
            <button
              onClick={() => {
                setShowBanner(false);
                localStorage.setItem('tce_hide_banner', 'true');
              }}
              title="Hide banner"
              className="text-white/60 hover:text-white p-1 rounded-md hover:bg-white/10 transition-colors ml-1"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      ) : (
        <div className="flex justify-end -mb-2">
          <button
            onClick={() => {
              setShowBanner(true);
              localStorage.removeItem('tce_hide_banner');
            }}
            className="inline-flex items-center space-x-1 text-[11px] text-slate-400 hover:text-slate-600 transition-colors"
          >
            <Info className="w-3 h-3" />
            <span>Show Portal Header</span>
          </button>
        </div>
      )}

      {/* Metric Cards: Drafts & Submitted only */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Drafts */}
        <div
          onClick={() => setSelectedStatus(selectedStatus === 'DRAFT' ? 'ALL' : 'DRAFT')}
          className={`p-5 rounded-xl border-2 transition-all cursor-pointer bg-white relative overflow-hidden ${
            selectedStatus === 'DRAFT'
              ? 'border-[#7B1113] bg-slate-50 shadow-md ring-2 ring-[#7B1113]/20'
              : 'border-slate-200 hover:border-[#7B1113]/50 hover:shadow-xs'
          }`}
        >
          <div className="absolute top-0 left-0 right-0 h-1 bg-[#7B1113]" />
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">Drafts</span>
            <Edit3 className="w-4 h-4 text-[#7B1113]" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-[#7B1113]">{draftsCount}</div>
          <div className="text-xs text-slate-500 mt-1">In formulation / saved drafts</div>
        </div>

        {/* Submitted */}
        <div
          onClick={() => setSelectedStatus(selectedStatus === 'SUBMITTED' ? 'ALL' : 'SUBMITTED')}
          className={`p-5 rounded-xl border-2 transition-all cursor-pointer bg-white relative overflow-hidden ${
            selectedStatus === 'SUBMITTED'
              ? 'border-[#0F2942] bg-[#F0F4F8] shadow-md ring-2 ring-[#0F2942]/20'
              : 'border-slate-200 hover:border-[#0F2942]/50 hover:shadow-xs'
          }`}
        >
          <div className="absolute top-0 left-0 right-0 h-1 bg-[#0F2942]" />
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">Submitted</span>
            <Clock className="w-4 h-4 text-[#0F2942]" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-[#0F2942]">{submittedCount}</div>
          <div className="text-xs text-slate-500 mt-1">Department review / submitted syllabi</div>
        </div>
      </div>

      {/* Search and Filters Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
        <div className="relative w-full sm:w-96">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            placeholder="Search by course code or title..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-[#7B1113] focus:border-[#7B1113]"
          />
        </div>

        <div className="flex items-center space-x-2 w-full sm:w-auto">
          {/* Admin Scope Filter - Only available to system Administrator */}
          {user?.role === 'ADMIN' && (
            <select
              value={scope}
              onChange={e => setScope(e.target.value as any)}
              className="px-3 py-2 border border-amber-300 bg-amber-50 rounded-lg text-xs font-semibold text-amber-900 focus:ring-2 focus:ring-[#7B1113] cursor-pointer"
              title="Filter scope for administrator"
            >
              <option value="mine">My Authored Only</option>
              <option value="all">Institutional View (All Syllabi)</option>
            </select>
          )}

          {/* Status Filter */}
          <select
            value={selectedStatus}
            onChange={e => setSelectedStatus(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white text-slate-700 focus:ring-2 focus:ring-[#7B1113]"
          >
            <option value="ALL">All Statuses</option>
            <option value="DRAFT">Draft</option>
            <option value="SUBMITTED">Submitted</option>
          </select>

          {/* Type Filter */}
          <select
            value={selectedType}
            onChange={e => setSelectedType(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white text-slate-700 focus:ring-2 focus:ring-[#7B1113]"
          >
            <option value="ALL">All Course Types</option>
            <option value="THEORY">Theory</option>
            <option value="PRACTICAL">Practical (Lab)</option>
            <option value="TCP">Theory cum Practical (TCP)</option>
            <option value="AUDIT">Audit Course</option>
            <option value="BAJAJ">Bajaj Course</option>
          </select>
        </div>
      </div>

      {/* Courses Grid */}
      {loading ? (
        <div className="p-12 text-center text-slate-500 bg-white rounded-xl border border-slate-200">
          Loading course syllabi...
        </div>
      ) : filteredCourses.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-500">
          <FileText className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-800">No course syllabi found</h3>
          <p className="text-xs text-slate-500 mt-1 mb-4">
            {selectedStatus !== 'ALL'
              ? `You have no documents with status "${selectedStatus}".`
              : 'You have not saved or submitted any course syllabi yet.'}
          </p>

          {user?.role !== "ADMIN" && (
            <button
              onClick={() => setShowTypeModal(true)}
              className="inline-flex items-center space-x-2 px-4 py-2 rounded-lg bg-[#7B1113] hover:bg-[#5E0D0E] text-white text-xs font-bold transition-all shadow-sm cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Create New Course</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredCourses.map(c => {
            // Type badge color
            const typeBorder =
              c.courseType === 'THEORY'
                ? 'border-t-[#7B1113]'
                : c.courseType === 'PRACTICAL'
                ? 'border-t-[#0F2942]'
                : c.courseType === 'TCP'
                ? 'border-t-[#C59B27]'
                : 'border-t-amber-600';

            const typeBadgeBg =
              c.courseType === 'THEORY'
                ? 'bg-[#7B1113]/10 text-[#7B1113]'
                : c.courseType === 'PRACTICAL'
                ? 'bg-[#0F2942]/10 text-[#0F2942]'
                : c.courseType === 'TCP'
                ? 'bg-[#C59B27]/15 text-[#9C7A1D]'
                : 'bg-amber-100 text-amber-800';

            return (
              <div
                key={c._id}
                onClick={() => navigate(`/courses/${c._id}`)}
                className={`bg-white rounded-xl border border-slate-200 border-t-4 ${typeBorder} p-5 shadow-xs hover:shadow-md hover:border-slate-300 transition-all cursor-pointer flex flex-col justify-between group`}
              >
                <div>
                  <div className="flex items-center justify-between mb-2.5">
                    <span className="font-mono text-xs font-black px-2.5 py-1 rounded bg-[#FAF7F2] text-[#7B1113] border border-[#7B1113]/20">
                      {c.courseCode}
                    </span>
                    <span
                      className={`text-[11px] px-2.5 py-0.5 rounded-full font-bold ${
                        c.status === 'APPROVED' || c.status === 'FINALIZED'
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                          : c.status === 'SUBMITTED'
                          ? 'bg-amber-100 text-amber-800 border border-amber-200'
                          : c.status === 'RETURNED'
                          ? 'bg-red-100 text-red-800 border border-red-200'
                          : 'bg-slate-100 text-slate-700 border border-slate-200'
                      }`}
                    >
                      {c.status}
                    </span>
                  </div>

                  <h3 className="font-bold text-slate-900 text-sm leading-snug group-hover:text-[#7B1113] transition-colors mt-2">
                    {c.courseName || 'Untitled Course'}
                  </h3>

                  <div className="flex items-center space-x-2 text-[11px] font-semibold text-slate-500 mt-2">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${typeBadgeBg}`}>
                      {c.courseType}
                    </span>
                    <span>•</span>
                    <span className="text-slate-600">{resolveCategoryAbbr(c.categoryLetter, c.categoryAbbr, c) || 'PCC'}</span>
                    <span>•</span>
                    <span className="text-slate-700 font-bold">
                      {c.credits} Credits (L-T-P: {c.L}-{c.T}-{c.P})
                    </span>
                  </div>

                  <p className="text-xs text-slate-600 mt-3 line-clamp-2 leading-relaxed">
                    {c.preamble || 'No preamble defined yet.'}
                  </p>

                  {(c.updatedAt || c.createdAt) && (
                    <div className="mt-2.5 flex items-center space-x-1.5 text-[11px] text-slate-500">
                      <Clock className="w-3 h-3 text-slate-400 flex-shrink-0" />
                      <span>
                        Last edited:{' '}
                        <strong className="font-semibold text-slate-700">
                          {new Date(c.updatedAt || c.createdAt!).toLocaleString([], {
                            dateStyle: 'medium',
                            timeStyle: 'short',
                          })}
                        </strong>
                      </span>
                    </div>
                  )}

                  {/* Review Comments Preview (shown on RETURNED / reviewed courses for faculty) */}
                  {Array.isArray(c.comments) && c.comments.length > 0 && (() => {
                    const latestComment = c.comments[c.comments.length - 1];
                    const isReturned = c.status === 'RETURNED';
                    if (!isReturned && c.status !== 'APPROVED') return null;
                    return (
                      <div
                        className={`mt-3 p-2.5 rounded-xl border text-[11px] space-y-1 ${
                          isReturned
                            ? 'bg-rose-50 border-rose-200 text-rose-950'
                            : 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold flex items-center gap-1">
                            <MessageSquare className={`w-3 h-3 ${isReturned ? 'text-rose-600' : 'text-emerald-600'}`} />
                            <span>{isReturned ? 'BoS Return Comment' : 'Reviewer Note'}</span>
                          </span>
                          <span
                            className={`font-mono text-[10px] font-bold px-1.5 py-0.5 rounded ${
                              isReturned ? 'bg-rose-100 text-rose-800 border border-rose-200' : 'bg-emerald-100 text-emerald-800'
                            }`}
                          >
                            Section: {latestComment.section || 'General'}
                          </span>
                        </div>
                        <p className="line-clamp-2 leading-snug font-medium">
                          {latestComment.comment}
                        </p>
                        {c.comments.length > 1 && (
                          <span className="text-[10px] opacity-75 block">
                            +{c.comments.length - 1} more review comment{c.comments.length - 1 === 1 ? '' : 's'} inside
                          </span>
                        )}
                      </div>
                    );
                  })()}
                </div>

                {/* Card Footer Actions */}
                <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-end text-xs text-slate-500">
                  <div className="flex items-center space-x-1.5">
                    {(() => {
                      const isLockedForEditing = c.status === 'FINALIZED' || (c.status === 'APPROVED' && user?.role !== 'ADMIN');
                      return (
                        <button
                          onClick={e => {
                            e.stopPropagation();
                            navigate(`/courses/${c._id}`);
                          }}
                          title={
                            isLockedForEditing
                              ? 'Approved and locked for editing (view syllabus only)'
                              : c.status === 'RETURNED'
                              ? 'Open to view review feedback and make requested edits'
                              : 'Edit this syllabus in Course Wizard'
                          }
                          className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg border font-bold text-xs shadow-2xs transition-all cursor-pointer active:scale-95 ${
                            isLockedForEditing
                              ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-200'
                              : c.status === 'RETURNED'
                              ? 'bg-rose-50 hover:bg-rose-100 text-rose-800 border-rose-200'
                              : 'bg-sky-50 hover:bg-sky-100 text-sky-800 border-sky-200 hover:border-sky-300'
                          }`}
                        >
                          {isLockedForEditing ? (
                            <>
                              <Lock className="w-3.5 h-3.5 text-emerald-600" />
                              <span>View Syllabus</span>
                            </>
                          ) : (
                            <>
                              <Edit3 className={`w-3.5 h-3.5 ${c.status === 'RETURNED' ? 'text-rose-600' : 'text-sky-600'}`} />
                              <span>{c.status === 'RETURNED' ? 'Revise & Edit' : 'Edit Syllabus'}</span>
                            </>
                          )}
                        </button>
                      );
                    })()}
                    {c.status !== 'DRAFT' && (user?.role === 'ADMIN' || user?.role === 'BOS_COORDINATOR' || user?.role === 'HOD') && (
                      <button
                        onClick={e => handleSetAsDraft(c, e)}
                        title="Revert syllabus to DRAFT so it can be edited"
                        className="px-2 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 font-bold text-[11px] transition-colors cursor-pointer"
                      >
                        Set as Draft
                      </button>
                    )}
                    {(c.status === 'APPROVED' || c.status === 'FINALIZED') && (
                      <button
                        onClick={e => handleRevise(c._id!, e)}
                        title="Clone as new revision"
                        className="p-1 text-slate-400 hover:text-[#7B1113] rounded transition-colors"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {canDeleteCourse(c) && (
                      <button
                        onClick={e => handleDelete(c, e)}
                        title={c.status === 'SUBMITTED' ? "Delete submitted syllabus" : "Delete draft"}
                        className="p-1 text-slate-400 hover:text-rose-600 rounded transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Course Type Chooser Modal */}
      {showTypeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl shadow-2xl max-w-xl w-full border-t-4 border-[#800020] overflow-hidden">
            {/* Modal Header */}
            <div className="bg-[#F8F9FB] p-5 border-b border-slate-200">
              <div className="flex items-center space-x-2 text-[#800020] mb-1">
                <BookOpen className="w-5 h-5 text-[#800020]" />
                <h3 className="text-lg font-bold">Create New University Course</h3>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Select the course delivery category for <strong>Regulation 2026</strong>. The wizard will automatically configure institutional guidelines, contact hours, TPS outcomes and assessment schemes.
              </p>
            </div>

            {/* Modal Options */}
            <div className="p-5 space-y-3 max-h-[65vh] overflow-y-auto">
              {/* 1. Theory */}
              <button
                onClick={() => handleSelectType('THEORY')}
                className="w-full text-left p-3.5 rounded-xl border-2 border-slate-200 hover:border-[#800020] hover:bg-slate-50 transition-all flex items-start space-x-3.5 group"
              >
                <div className="w-10 h-10 rounded-lg bg-[#800020]/10 text-[#800020] flex items-center justify-center font-bold text-sm group-hover:bg-[#800020] group-hover:text-white transition-all flex-shrink-0">TH</div>
                <div>
                  <div className="font-bold text-slate-900 group-hover:text-[#800020] text-sm">1. Theory Course</div>
                  <div className="text-xs text-slate-500 mt-0.5 leading-relaxed">Classroom lecture &amp; tutorial format (e.g., 3-1-0 or 3-0-0). 6–8 Course Outcomes, CATs + Assignments + Terminal Exam, modules and book recency checks.</div>
                </div>
              </button>

              {/* 2. Practical */}
              <button
                onClick={() => handleSelectType('PRACTICAL')}
                className="w-full text-left p-3.5 rounded-xl border-2 border-slate-200 hover:border-slate-300 hover:bg-slate-50 transition-all flex items-start space-x-3.5 group"
              >
                <div className="w-10 h-10 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center font-bold text-sm group-hover:bg-slate-200 group-hover:text-slate-900 transition-all flex-shrink-0">PR</div>
                <div>
                  <div className="font-bold text-slate-900 text-sm">2. Practical (Laboratory) Course</div>
                  <div className="text-xs text-slate-500 mt-0.5 leading-relaxed">L=0, T=0, credits = P/2. General CO Pool (Cognitive, Affective, Psychomotor), 13 lab objectives, Schwab/Herron openness levels, Annexure 1 course plan.</div>
                </div>
              </button>

              {/* 3. TCP */}
              <button
                onClick={() => handleSelectType('TCP')}
                className="w-full text-left p-3.5 rounded-xl border-2 border-slate-200 hover:border-[#C59B27] hover:bg-slate-50 transition-all flex items-start space-x-3.5 group"
              >
                <div className="w-10 h-10 rounded-lg bg-[#C59B27]/15 text-[#9C7A1D] flex items-center justify-center font-bold text-sm group-hover:bg-[#C59B27] group-hover:text-white transition-all flex-shrink-0">TCP</div>
                <div>
                  <div className="font-bold text-slate-900 group-hover:text-[#9C7A1D] text-sm">3. Theory cum Practical (TCP)</div>
                  <div className="text-xs text-slate-500 mt-0.5 leading-relaxed">Integrated lecture &amp; laboratory contact hours. TCP-T or TCP-P examination type, split continuous assessment matrix, combined PO6–PO11 mapping.</div>
                </div>
              </button>

              {/* 4. Audit */}
              <button
                onClick={() => handleSelectType('AUDIT')}
                className="w-full text-left p-3.5 rounded-xl border-2 border-slate-200 hover:border-amber-600 hover:bg-amber-50/50 transition-all flex items-start space-x-3.5 group"
              >
                <div className="w-10 h-10 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center font-bold text-sm group-hover:bg-amber-700 group-hover:text-white transition-all flex-shrink-0">AU</div>
                <div>
                  <div className="font-bold text-slate-900 group-hover:text-amber-800 text-sm">4. Audit Course (Zero Credit)</div>
                  <div className="text-xs text-slate-500 mt-0.5 leading-relaxed">No academic credits assigned (Credits: 0). Mandatory institutional non-CGPA courses evaluated exclusively via Continuous Assessment (CA).</div>
                </div>
              </button>

              {/* 5. Bajaj Course */}
              <button
                onClick={() => handleSelectType('BAJAJ')}
                className="w-full text-left p-3.5 rounded-xl border-2 border-slate-200 hover:border-blue-600 hover:bg-blue-50/40 transition-all flex items-start space-x-3.5 group"
              >
                <div className="w-10 h-10 rounded-lg bg-blue-100 text-blue-800 flex items-center justify-center font-bold text-sm group-hover:bg-blue-600 group-hover:text-white transition-all flex-shrink-0">BJ</div>
                <div>
                  <div className="font-bold text-slate-900 group-hover:text-blue-700 text-sm">5. Bajaj Course</div>
                  <div className="text-xs text-slate-500 mt-0.5 leading-relaxed">Industry-supported curriculum (e.g., Electronic Manufacturing Systems). Formula: 1 hr L = 14 hrs, 2 hrs P = 28 hrs, Credits = L + T + floor(P/2). Includes Theory CAT, Practical CA, and Terminal Practical Exam.</div>
                </div>
              </button>
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end">
              <button
                onClick={() => setShowTypeModal(false)}
                className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-200 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
