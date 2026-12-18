import { Router } from 'express';
import { Course } from '../models/Course.js';
import { ConfigSettingsModel } from '../models/MasterData.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { validateCourse, computeCredits, computeCourseCode, getDepartmentForProgramme, getProgrammesForDepartment, resolveCategoryAbbr } from '@syllabusforge/shared';
import { generateDocxDocument, generateMergedCoursesDocx } from '../services/docxGenerator.js';
import { generatePdfDocument, generateMergedCoursesPdf } from '../services/pdfGenerator.js';
const router = Router();
// Helper to escape regex special characters
function escapeRegex(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
// Helper to build MongoDB query conditions for courses authored / designed by a user
function buildUserAuthoredConditions(userEmail, userId, userName) {
    const userConditions = [];
    const candidateEmails = new Set();
    const candidateNames = new Set();
    if (userEmail) {
        candidateEmails.add(userEmail);
        const prefix = userEmail.includes('@') ? userEmail.split('@')[0] : '';
        if (prefix) {
            candidateEmails.add(prefix);
            if (prefix === 'pmonica' || prefix.includes('moni')) {
                candidateEmails.add('moni@tce.edu');
                candidateEmails.add('moni');
                candidateNames.add('moni');
            }
        }
    }
    if (userName) {
        const cleanName = userName.replace(/^(Dr\.|Mr\.|Ms\.|Mrs\.|Er\.|Prof\.)\s*/i, '').trim();
        if (cleanName) {
            candidateNames.add(cleanName);
            if (cleanName.toLowerCase().includes('monica')) {
                candidateNames.add('moni');
                candidateEmails.add('moni@tce.edu');
            }
        }
    }
    for (const em of candidateEmails) {
        const escaped = escapeRegex(em);
        userConditions.push({ createdBy: { $regex: `^${escaped}$`, $options: 'i' } });
        userConditions.push({ 'designers.email': { $regex: `^${escaped}$`, $options: 'i' } });
    }
    if (userId) {
        userConditions.push({ createdBy: userId });
    }
    for (const nm of candidateNames) {
        const escaped = escapeRegex(nm);
        userConditions.push({ 'designers.name': { $regex: escaped, $options: 'i' } });
        userConditions.push({ createdBy: { $regex: escaped, $options: 'i' } });
    }
    return userConditions;
}
// GET /api/courses
router.get('/', authenticate, async (req, res) => {
    try {
        const { programme, semester, status, courseType, search, scope } = req.query;
        const filter = {};
        const andConditions = [];
        const userEmail = (req.user?.email || '').trim().toLowerCase();
        const userId = String(req.user?.id || '');
        const userName = (req.user?.name || '').trim();
        // Scope resolution:
        // 1. scope === 'review': HoD/Admin/BOS Coordinator departmental review queue
        if (scope === 'review' && (req.user?.role === 'HOD' || req.user?.role === 'ADMIN' || req.user?.role === 'BOS_COORDINATOR')) {
            const targetDept = req.query.department ? String(req.query.department).trim() : (req.user.role === 'ADMIN' ? '' : req.user.department);
            if (targetDept) {
                const deptProgs = getProgrammesForDepartment(targetDept).map(p => p.code);
                const deptAliases = [targetDept];
                if (targetDept.toLowerCase().includes('applied mathematics') || targetDept.toLowerCase().includes('amcs')) {
                    deptAliases.push('Data Science', 'Applied Mathematics and Computational Science', 'AMCS');
                }
                andConditions.push({
                    $or: [
                        ...deptAliases.map(d => ({ department: { $regex: `^${escapeRegex(d)}$`, $options: 'i' } })),
                        ...(deptProgs.length > 0 ? [{ programmeCode: { $in: deptProgs } }] : []),
                    ],
                });
            }
        }
        else if (scope === 'all' && req.user?.role === 'ADMIN') {
            // Institutional view: only available to system Administrator
        }
        else {
            // Strictly show ONLY the syllabi that are made by the particular logged-in person!
            const userConditions = buildUserAuthoredConditions(userEmail, userId, userName);
            if (userConditions.length > 0) {
                andConditions.push({ $or: userConditions });
            }
        }
        if (programme)
            filter.programmeCode = programme;
        if (semester)
            filter.semester = Number(semester);
        if (status)
            filter.status = status;
        if (courseType)
            filter.courseType = courseType;
        if (search) {
            andConditions.push({
                $or: [
                    { courseName: { $regex: search, $options: 'i' } },
                    { courseCode: { $regex: search, $options: 'i' } },
                ],
            });
        }
        if (andConditions.length > 0) {
            filter.$and = andConditions;
        }
        const courses = await Course.find(filter).sort({ updatedAt: -1 });
        const normalizedCourses = courses.map(c => {
            const obj = c.toObject();
            if (obj.programmeCode) {
                const canonicalDept = getDepartmentForProgramme(obj.programmeCode);
                if (canonicalDept)
                    obj.department = canonicalDept;
            }
            if (obj.categoryLetter) {
                obj.categoryAbbr = resolveCategoryAbbr(obj.categoryLetter, obj.categoryAbbr, obj);
            }
            return obj;
        });
        res.json(normalizedCourses);
    }
    catch (err) {
        res.status(500).json({ error: err.message });
    }
});
// POST /api/courses/export (Export document from live draft course object)
router.post('/export', async (req, res) => {
    try {
        const format = req.query.format || req.body.format || 'docx';
        const courseData = req.body.course || req.body;
        if (!courseData) {
            res.status(400).json({ error: 'Course data is required for export.' });
            return;
        }
        const { includeApprovalFooter = false, bosMeetingText, academicCouncilText, } = req.body;
        const exportOptions = {
            includeApprovalFooter: Boolean(includeApprovalFooter),
            bosMeetingText: bosMeetingText ? String(bosMeetingText) : undefined,
            academicCouncilText: academicCouncilText ? String(academicCouncilText) : undefined,
        };
        const safeCode = (courseData.courseCode || 'Course').replace(/[^a-zA-Z0-9_-]/g, '_');
        const safeName = (courseData.courseName || 'Syllabus').replace(/[^a-zA-Z0-9_-]/g, '_');
        const filename = `${safeCode}_${safeName}`;
        if (format === 'pdf') {
            const pdfBuffer = await generatePdfDocument(courseData, exportOptions);
            res.setHeader('Content-Type', 'application/pdf');
            res.setHeader('Content-Disposition', `attachment; filename="${filename}.pdf"`);
            res.send(pdfBuffer);
        }
        else {
            const docxBuffer = await generateDocxDocument(courseData, exportOptions);
            res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
            res.setHeader('Content-Disposition', `attachment; filename="${filename}.docx"`);
            res.send(docxBuffer);
        }
    }
    catch (err) {
        console.error('Export error:', err);
        res.status(500).json({ error: `Export failed: ${err.message}` });
    }
});
// GET /api/courses/existing-codes - Lightweight list of all registered course codes across all programmes
router.get('/existing-codes', authenticate, async (req, res) => {
    try {
        const list = await Course.find({}, {
            _id: 1,
            courseCode: 1,
            courseName: 1,
            programmeCode: 1,
            regulationCode: 1,
            categoryLetter: 1,
            uniqueLetter: 1,
            version: 1,
            status: 1,
            createdBy: 1,
        }).lean();
        res.json(list);
    }
    catch (err) {
        res.status(500).json({ error: err.message });
    }
});
// GET /api/courses/last-merged - Get last saved merged document record for department
router.get('/last-merged', authenticate, requireRole(['HOD', 'ADMIN', 'BOS_COORDINATOR']), async (req, res) => {
    try {
        const department = String(req.query.department || req.user?.department || 'Curriculum').trim();
        const deptSlug = department.replace(/[^a-zA-Z0-9]/g, '_');
        const doc = await ConfigSettingsModel.findOne({ key: `last_merged_${deptSlug}` });
        res.json(doc?.value || null);
    }
    catch (err) {
        res.status(500).json({ error: err.message });
    }
});
// GET /api/courses/:id
router.get('/:id', authenticate, async (req, res) => {
    try {
        const course = await Course.findById(req.params.id);
        if (!course) {
            res.status(404).json({ error: 'Course not found.' });
            return;
        }
        const obj = course.toObject();
        if (obj.programmeCode) {
            const canonicalDept = getDepartmentForProgramme(obj.programmeCode);
            if (canonicalDept)
                obj.department = canonicalDept;
        }
        if (obj.categoryLetter) {
            obj.categoryAbbr = resolveCategoryAbbr(obj.categoryLetter, obj.categoryAbbr, obj);
        }
        res.json(obj);
    }
    catch (err) {
        res.status(500).json({ error: err.message });
    }
});
// POST /api/courses (Create draft)
router.post('/', authenticate, async (req, res) => {
    try {
        const courseData = req.body;
        // Auto-calculate credits if not given
        if (courseData.L !== undefined && courseData.T !== undefined && courseData.P !== undefined) {
            courseData.credits = computeCredits(courseData.L, courseData.T, courseData.P, courseData.courseType);
        }
        if (!courseData.teExamType || courseData.teExamType === '') {
            delete courseData.teExamType;
        }
        // Auto-compute course code & canonical categoryAbbr
        if (courseData.categoryLetter) {
            courseData.categoryAbbr = resolveCategoryAbbr(courseData.categoryLetter, courseData.categoryAbbr, courseData);
        }
        courseData.courseCode = computeCourseCode({
            regulationCode: courseData.regulationCode || '26',
            programmeCode: courseData.programmeCode,
            categoryLetter: courseData.categoryLetter,
            uniqueLetter: courseData.uniqueLetter,
            version: courseData.version !== undefined ? courseData.version : 0,
        });
        courseData.createdBy = req.user?.email || courseData.createdBy || 'unknown';
        // Resolve course department strictly from course design page 1 selection, NEVER from user's email profile:
        const progDept = getDepartmentForProgramme(courseData.programmeCode);
        if (progDept) {
            courseData.department = progDept;
        }
        else if (courseData.department && courseData.department.trim()) {
            courseData.department = courseData.department.trim();
        }
        else {
            courseData.department = 'General';
        }
        courseData.status = 'DRAFT';
        // Check if course with this compound key already exists
        const existing = await Course.findOne({
            regulationCode: courseData.regulationCode || '26',
            programmeCode: courseData.programmeCode,
            courseCode: courseData.courseCode,
            version: courseData.version !== undefined ? courseData.version : 0,
        });
        if (existing) {
            const isOwner = existing.createdBy &&
                req.user?.email &&
                existing.createdBy.trim().toLowerCase() === req.user.email.trim().toLowerCase();
            // If existing course is SUBMITTED, APPROVED, or FINALIZED, it CANNOT be overwritten!
            if (existing.status !== 'DRAFT') {
                res.status(400).json({
                    error: `Course ${courseData.courseCode} v${courseData.version} is already ${existing.status} ("${existing.courseName || 'Existing syllabus'}"). It cannot be overwritten. Please choose a different unique course letter.`,
                });
                return;
            }
            // If existing draft belongs to a different faculty member, NEVER overwrite someone else's work!
            if (!isOwner && req.user?.role !== 'ADMIN') {
                res.status(400).json({
                    error: `Course code ${courseData.courseCode} is already reserved by another faculty member (${existing.createdBy}). Please choose a different unique course letter.`,
                });
                return;
            }
            // Only if it's the author's own DRAFT, update it smoothly
            const updated = await Course.findByIdAndUpdate(existing._id, {
                ...courseData,
                status: 'DRAFT',
                department: courseData.department || progDept || existing.department || 'General',
                updatedAt: new Date(),
            }, { new: true, runValidators: true });
            res.status(200).json(updated);
            return;
        }
        const course = new Course(courseData);
        await course.save();
        res.status(201).json(course);
    }
    catch (err) {
        res.status(400).json({ error: err.message });
    }
});
// POST /api/courses/:id/lock - Acquire or renew editing lock
router.post('/:id/lock', authenticate, async (req, res) => {
    try {
        const course = await Course.findById(req.params.id);
        if (!course) {
            res.status(404).json({ error: 'Course not found.' });
            return;
        }
        const currentUserId = req.user?.id || req.user?._id?.toString();
        const currentUserEmail = (req.user?.email || '').trim().toLowerCase();
        const currentUserName = req.user?.name || req.user?.email || 'Faculty';
        const now = new Date();
        const LOCK_DURATION_MS = 2 * 60 * 1000; // 2 minutes auto-extending lease
        // Check if an existing unexpired lock is held by someone else
        if (course.editingLock &&
            course.editingLock.expiresAt &&
            new Date(course.editingLock.expiresAt) > now) {
            const lockEmail = (course.editingLock.userEmail || '').trim().toLowerCase();
            const lockUserId = course.editingLock.userId;
            const isSameUser = (lockUserId && lockUserId === currentUserId) || (lockEmail && lockEmail === currentUserEmail);
            if (!isSameUser) {
                const lockedByName = course.editingLock.userName || course.editingLock.userEmail || 'Another faculty member';
                res.status(423).json({
                    locked: true,
                    error: `This syllabus is currently being edited by ${lockedByName}.`,
                    editingLock: course.editingLock,
                });
                return;
            }
        }
        // Acquire or refresh lock for current user
        const newExpiresAt = new Date(Date.now() + LOCK_DURATION_MS);
        course.editingLock = {
            userId: currentUserId,
            userName: currentUserName,
            userEmail: currentUserEmail,
            lockedAt: course.editingLock?.lockedAt && ((course.editingLock.userId === currentUserId) || (course.editingLock.userEmail === currentUserEmail))
                ? course.editingLock.lockedAt
                : now,
            expiresAt: newExpiresAt,
        };
        await course.save();
        res.json({
            locked: false,
            message: 'Editing lock acquired.',
            editingLock: course.editingLock,
        });
    }
    catch (err) {
        res.status(500).json({ error: err.message });
    }
});
// POST /api/courses/:id/unlock - Release editing lock
router.post('/:id/unlock', authenticate, async (req, res) => {
    try {
        const course = await Course.findById(req.params.id);
        if (!course) {
            res.status(404).json({ error: 'Course not found.' });
            return;
        }
        const currentUserId = req.user?.id || req.user?._id?.toString();
        const currentUserEmail = (req.user?.email || '').trim().toLowerCase();
        // Only unlock if current user holds the lock or is ADMIN
        if (course.editingLock) {
            const lockEmail = (course.editingLock.userEmail || '').trim().toLowerCase();
            const lockUserId = course.editingLock.userId;
            const isHolder = (lockUserId && lockUserId === currentUserId) || (lockEmail && lockEmail === currentUserEmail);
            const isAdmin = req.user?.role === 'ADMIN';
            if (isHolder || isAdmin) {
                course.editingLock = undefined;
                await course.save();
            }
        }
        res.json({ message: 'Editing lock released.' });
    }
    catch (err) {
        res.status(500).json({ error: err.message });
    }
});
// PUT /api/courses/:id (Update course / autosave)
router.put('/:id', authenticate, async (req, res) => {
    try {
        const existing = await Course.findById(req.params.id);
        if (!existing) {
            res.status(404).json({ error: 'Course not found.' });
            return;
        }
        // Check if course is locked:
        // - FINALIZED courses cannot be edited directly
        // - APPROVED courses cannot be edited unless returned for review (or unlocked by Admin)
        const canOverrideApprovedLock = req.user?.role === 'ADMIN';
        if (existing.status === 'FINALIZED' || (existing.status === 'APPROVED' && !canOverrideApprovedLock)) {
            res.status(403).json({
                error: existing.status === 'FINALIZED'
                    ? 'This course is finalized and locked. Create a revision to make edits.'
                    : 'This course has been approved by the BoS Coordinator and is locked. It can only be edited after it is returned for review.',
            });
            return;
        }
        // Check if another staff currently holds the editing lock
        const currentUserId = req.user?.id || req.user?._id?.toString();
        const currentUserEmail = (req.user?.email || '').trim().toLowerCase();
        const now = new Date();
        if (existing.editingLock &&
            existing.editingLock.expiresAt &&
            new Date(existing.editingLock.expiresAt) > now) {
            const lockEmail = (existing.editingLock.userEmail || '').trim().toLowerCase();
            const lockUserId = existing.editingLock.userId;
            const isSameUser = (lockUserId && lockUserId === currentUserId) || (lockEmail && lockEmail === currentUserEmail);
            if (!isSameUser) {
                const lockedByName = existing.editingLock.userName || existing.editingLock.userEmail || 'Another faculty member';
                res.status(423).json({
                    error: `This syllabus is currently being edited by ${lockedByName}. Editing is locked to prevent overwriting.`,
                    editingLock: existing.editingLock,
                });
                return;
            }
        }
        const updateData = req.body;
        // Recalculate credits
        if (updateData.L !== undefined && updateData.T !== undefined && updateData.P !== undefined) {
            updateData.credits = computeCredits(updateData.L, updateData.T, updateData.P, updateData.courseType);
        }
        if (updateData.teExamType === '') {
            delete updateData.teExamType;
        }
        // Ensure canonical categoryAbbr matches categoryLetter (e.g. F/G -> OEC, AMCS E -> PCC)
        const effectiveCategoryLetter = updateData.categoryLetter || existing.categoryLetter;
        if (effectiveCategoryLetter) {
            updateData.categoryAbbr = resolveCategoryAbbr(effectiveCategoryLetter, updateData.categoryAbbr || existing.categoryAbbr, {
                department: updateData.department || existing.department,
                programmeCode: updateData.programmeCode || existing.programmeCode,
                courseCode: updateData.courseCode || existing.courseCode,
            });
        }
        // Recalculate course code if components changed
        if (updateData.programmeCode || updateData.categoryLetter || updateData.uniqueLetter || updateData.regulationCode) {
            updateData.courseCode = computeCourseCode({
                regulationCode: updateData.regulationCode || existing.regulationCode,
                programmeCode: updateData.programmeCode || existing.programmeCode,
                categoryLetter: updateData.categoryLetter || existing.categoryLetter,
                uniqueLetter: updateData.uniqueLetter || existing.uniqueLetter,
                version: updateData.version !== undefined ? updateData.version : existing.version,
            });
        }
        // Ensure department is kept consistent with page 1 course design (programme or explicit department)
        if (updateData.programmeCode || updateData.department) {
            const progDept = getDepartmentForProgramme(updateData.programmeCode || existing.programmeCode);
            if (progDept) {
                updateData.department = progDept;
            }
            else if (updateData.department && updateData.department.trim()) {
                updateData.department = updateData.department.trim();
            }
        }
        // Check if course code collides with another existing course
        const targetCode = updateData.courseCode || existing.courseCode;
        if (targetCode) {
            const duplicate = await Course.findOne({
                _id: { $ne: existing._id },
                regulationCode: updateData.regulationCode || existing.regulationCode,
                programmeCode: updateData.programmeCode || existing.programmeCode,
                courseCode: targetCode,
                version: updateData.version !== undefined ? updateData.version : existing.version,
            });
            if (duplicate) {
                res.status(400).json({
                    error: `Course code ${targetCode} is already in use by "${duplicate.courseName || 'another course'}" (${duplicate.status}). Please choose a different unique course letter.`,
                });
                return;
            }
        }
        // Prevent direct status escalation via normal PUT
        if (updateData.status && updateData.status !== existing.status) {
            delete updateData.status;
        }
        const updated = await Course.findByIdAndUpdate(req.params.id, updateData, { new: true, runValidators: true });
        res.json(updated);
    }
    catch (err) {
        res.status(400).json({ error: err.message });
    }
});
// DELETE /api/courses/:id
router.delete('/:id', authenticate, async (req, res) => {
    try {
        const course = await Course.findById(req.params.id);
        if (!course) {
            res.status(404).json({ error: 'Course not found.' });
            return;
        }
        const userRole = req.user?.role;
        const userEmail = (req.user?.email || '').trim().toLowerCase();
        const userDept = (req.user?.department || '').trim().toLowerCase();
        const courseDept = (course.department || getDepartmentForProgramme(course.programmeCode) || '').trim().toLowerCase();
        const progAccess = (req.user?.programmeAccess || []).map((p) => p.toUpperCase());
        const isDeptMatch = (userDept && courseDept && userDept === courseDept) ||
            (course.programmeCode && progAccess.includes(course.programmeCode.toUpperCase()));
        const isDeptCoordOrHod = (userRole === 'BOS_COORDINATOR' || userRole === 'HOD') && isDeptMatch;
        const isAdmin = userRole === 'ADMIN';
        // Check if requester is designer/author
        const isAuthor = course.createdBy?.toLowerCase() === userEmail ||
            (Array.isArray(course.designers) && course.designers.some((d) => d.email?.toLowerCase() === userEmail));
        // Admin can delete any course in any status
        if (isAdmin) {
            await Course.findByIdAndDelete(req.params.id);
            res.json({ message: 'Course deleted successfully.' });
            return;
        }
        // BOS Coordinator (or HoD) of that department can delete submitted, returned, or draft courses in their department
        if (isDeptCoordOrHod && (course.status === 'SUBMITTED' || course.status === 'RETURNED' || course.status === 'DRAFT')) {
            await Course.findByIdAndDelete(req.params.id);
            res.json({ message: 'Course deleted successfully by department coordinator.' });
            return;
        }
        // Faculty author can only delete their own DRAFT courses
        if (course.status === 'DRAFT' && isAuthor) {
            await Course.findByIdAndDelete(req.params.id);
            res.json({ message: 'Course deleted successfully.' });
            return;
        }
        res.status(403).json({ error: 'You do not have permission to delete this course.' });
    }
    catch (err) {
        res.status(500).json({ error: err.message });
    }
});
// POST /api/courses/:id/validate
router.post('/:id/validate', authenticate, async (req, res) => {
    try {
        const course = await Course.findById(req.params.id);
        if (!course) {
            res.status(404).json({ error: 'Course not found.' });
            return;
        }
        // Fetch existing course codes for programme uniqueness
        const existingCourses = await Course.find({
            programmeCode: course.programmeCode,
            _id: { $ne: course._id },
        }).select('courseCode');
        const existingCodes = existingCourses.map(c => c.courseCode);
        const report = validateCourse(course.toObject(), existingCodes);
        res.json(report);
    }
    catch (err) {
        res.status(500).json({ error: err.message });
    }
});
// POST /api/courses/:id/submit
router.post('/:id/submit', authenticate, async (req, res) => {
    try {
        const course = await Course.findById(req.params.id);
        if (!course) {
            res.status(404).json({ error: 'Course not found.' });
            return;
        }
        if (course.status === 'FINALIZED' || course.status === 'APPROVED') {
            res.status(403).json({
                error: 'This course is already approved/finalized and cannot be re-submitted unless returned for review.',
            });
            return;
        }
        const existingCourses = await Course.find({
            programmeCode: course.programmeCode,
            _id: { $ne: course._id },
        }).select('courseCode');
        const existingCodes = existingCourses.map(c => c.courseCode);
        const report = validateCourse(course.toObject(), existingCodes);
        if (!report.isValid) {
            const errorMsg = report.errors.map(e => e.message).join('; ');
            res.status(400).json({
                error: `Cannot submit course due to compliance errors: ${errorMsg}`,
                errors: report.errors,
                warnings: report.warnings,
            });
            return;
        }
        course.status = 'SUBMITTED';
        await course.save();
        res.json({ message: 'Course submitted successfully for review.', course, report });
    }
    catch (err) {
        res.status(500).json({ error: err.message });
    }
});
// POST /api/courses/:id/review
router.post('/:id/review', authenticate, requireRole(['HOD', 'ADMIN', 'BOS_COORDINATOR']), async (req, res) => {
    try {
        const { action, remarks, section } = req.body; // action: 'APPROVE' | 'RETURN'
        const course = await Course.findById(req.params.id);
        if (!course) {
            res.status(404).json({ error: 'Course not found.' });
            return;
        }
        if (remarks) {
            course.comments.push({
                userId: req.user.id,
                userName: req.user.name,
                userRole: req.user.role,
                section: section || 'General',
                comment: remarks,
                createdAt: new Date(),
                resolved: false,
            });
        }
        if (action === 'APPROVE') {
            // BoS coordinators (and HoDs) can ONLY approve courses that have been submitted (never DRAFT or RETURNED)
            const isAdminFinalizingApproved = req.user?.role === 'ADMIN' && course.status === 'APPROVED';
            if (course.status !== 'SUBMITTED' && !isAdminFinalizingApproved) {
                res.status(400).json({
                    error: `Only submitted courses can be approved. This course is currently in ${course.status} status.`,
                });
                return;
            }
            course.status = req.user?.role === 'ADMIN' ? 'FINALIZED' : 'APPROVED';
        }
        else if (action === 'RETURN') {
            course.status = 'RETURNED';
        }
        else if (action === 'SET_DRAFT') {
            course.status = 'DRAFT';
        }
        else {
            res.status(400).json({ error: 'Invalid review action. Must be APPROVE, RETURN, or SET_DRAFT.' });
            return;
        }
        await course.save();
        const actionLabel = action === 'APPROVE' ? 'approved' : action === 'RETURN' ? 'returned' : 'reverted to draft';
        res.json({ message: `Course ${actionLabel} successfully.`, course });
    }
    catch (err) {
        res.status(500).json({ error: err.message });
    }
});
// POST /api/courses/:id/revise
router.post('/:id/revise', authenticate, async (req, res) => {
    try {
        const original = await Course.findById(req.params.id);
        if (!original) {
            res.status(404).json({ error: 'Course not found.' });
            return;
        }
        const newVersion = (original.version || 0) + 1;
        const newCode = computeCourseCode({
            regulationCode: original.regulationCode,
            programmeCode: original.programmeCode,
            categoryLetter: original.categoryLetter,
            uniqueLetter: original.uniqueLetter,
            version: newVersion,
        });
        const clonedData = original.toObject();
        delete clonedData._id;
        delete clonedData.id;
        delete clonedData.createdAt;
        delete clonedData.updatedAt;
        clonedData.version = newVersion;
        clonedData.courseCode = newCode;
        clonedData.status = 'DRAFT';
        clonedData.revisionOf = original._id;
        clonedData.history = [
            ...(original.history || []),
            {
                version: original.version,
                updatedBy: req.user?.email || 'unknown',
                updatedAt: new Date().toISOString(),
                changesSummary: `Revision created from version ${original.version} to version ${newVersion}.`,
            },
        ];
        const revisedCourse = new Course(clonedData);
        await revisedCourse.save();
        res.status(201).json({
            message: `Course revision ${newVersion} created successfully.`,
            course: revisedCourse,
        });
    }
    catch (err) {
        res.status(500).json({ error: err.message });
    }
});
// GET /api/courses/:id/export?format=docx|pdf
router.get('/:id/export', async (req, res) => {
    try {
        const { format = 'docx', includeApprovalFooter = 'false', bosMeetingText, academicCouncilText, } = req.query;
        const course = await Course.findById(req.params.id);
        if (!course) {
            res.status(404).json({ error: 'Course not found.' });
            return;
        }
        const exportOptions = {
            includeApprovalFooter: includeApprovalFooter === 'true',
            bosMeetingText: bosMeetingText ? String(bosMeetingText) : undefined,
            academicCouncilText: academicCouncilText ? String(academicCouncilText) : undefined,
        };
        if (format === 'pdf') {
            const pdfBuffer = await generatePdfDocument(course.toObject(), exportOptions);
            res.setHeader('Content-Type', 'application/pdf');
            res.setHeader('Content-Disposition', `attachment; filename="${course.courseCode}_${course.courseName.replace(/\s+/g, '_')}.pdf"`);
            res.send(pdfBuffer);
        }
        else {
            const docxBuffer = await generateDocxDocument(course.toObject(), exportOptions);
            res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
            res.setHeader('Content-Disposition', `attachment; filename="${course.courseCode}_${course.courseName.replace(/\s+/g, '_')}.docx"`);
            res.send(docxBuffer);
        }
    }
    catch (err) {
        res.status(500).json({ error: `Export failed: ${err.message}` });
    }
});
// POST /api/courses/merge - Merge selected courses in explicit order into one DOCX or PDF bundle (or HTML bundle for browser printing)
router.post('/merge', authenticate, async (req, res) => {
    try {
        const { courseIds, format = 'docx', regulationYear = 2026, annexureNo = '01', includeApprovalFooter = true, bosMeetingText, academicCouncilText, department: requestedDepartment, includeImcaFrontPages = false, frontPagesOnly = false, } = req.body;
        if (!Array.isArray(courseIds) || courseIds.length === 0) {
            res.status(400).json({ error: 'Please select at least one course to merge.' });
            return;
        }
        // Fetch the courses
        const fetchedCourses = await Course.find({ _id: { $in: courseIds } });
        if (fetchedCourses.length === 0) {
            res.status(404).json({ error: 'No courses found for the given IDs.' });
            return;
        }
        // Preserve the EXACT order requested by the client
        const courseMap = new Map();
        fetchedCourses.forEach(c => courseMap.set(c._id.toString(), c.toObject()));
        const orderedCourses = [];
        for (const id of courseIds) {
            const c = courseMap.get(id.toString());
            if (c) {
                orderedCourses.push(c);
            }
        }
        if (orderedCourses.length === 0) {
            res.status(404).json({ error: 'Selected courses could not be compiled.' });
            return;
        }
        // BoS coordinators can ONLY merge approved syllabi
        if (req.user?.role === 'BOS_COORDINATOR') {
            const nonApproved = orderedCourses.filter(c => c.status !== 'APPROVED' && c.status !== 'FINALIZED');
            if (nonApproved.length > 0) {
                res.status(400).json({
                    error: `Only approved syllabi can be merged. Non-approved course(s): ${nonApproved.map(c => `${c.courseCode || c.courseName} (${c.status})`).join(', ')}.`,
                });
                return;
            }
        }
        const deptName = (requestedDepartment ? String(requestedDepartment).trim() : '') || orderedCourses[0]?.department || req.user?.department || 'Curriculum';
        const deptSlug = deptName.replace(/[^a-zA-Z0-9]/g, '_');
        const mergeMetadata = {
            department: deptName,
            regulationYear: Number(regulationYear),
            includeApprovalFooter: Boolean(includeApprovalFooter),
            bosMeetingText: bosMeetingText ? String(bosMeetingText) : undefined,
            academicCouncilText: academicCouncilText ? String(academicCouncilText) : undefined,
            includeImcaFrontPages: Boolean(includeImcaFrontPages),
        };
        const saveLastMergedRecord = async (actualFormat) => {
            try {
                const record = {
                    department: deptName,
                    regulationYear: Number(regulationYear),
                    format: actualFormat,
                    fileName: `Curriculum_Bundle_${deptSlug}_${regulationYear}.${actualFormat}`,
                    mergedAt: new Date().toISOString(),
                    mergedBy: req.user?.name || req.user?.email || 'BoS Coordinator',
                    mergedByEmail: req.user?.email || '',
                    includeApprovalFooter: Boolean(includeApprovalFooter),
                    bosMeetingText: bosMeetingText ? String(bosMeetingText) : undefined,
                    academicCouncilText: academicCouncilText ? String(academicCouncilText) : undefined,
                    courseIds: orderedCourses.map(c => c._id.toString()),
                    courses: orderedCourses.map(c => ({
                        _id: c._id.toString(),
                        courseCode: c.courseCode || '',
                        courseName: c.courseName || 'Untitled Course',
                        courseType: c.courseType || '',
                        semester: c.semester || 0,
                        credits: c.credits || 0,
                        status: c.status || '',
                    })),
                };
                await ConfigSettingsModel.findOneAndUpdate({ key: `last_merged_${deptSlug}` }, {
                    key: `last_merged_${deptSlug}`,
                    value: record,
                    description: `Last merged syllabus bundle for ${deptName}`,
                }, { upsert: true, new: true });
            }
            catch (saveErr) {
                console.warn('Could not save last merged record:', saveErr);
            }
        };
        if (frontPagesOnly) {
            if (format === 'docx') {
                const { generateImcaFrontPagesDocx } = await import('../services/imcaFrontPagesGenerator.js');
                const docxBuffer = await generateImcaFrontPagesDocx(orderedCourses, mergeMetadata);
                res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
                res.setHeader('Content-Disposition', `attachment; filename="iMCA_Curriculum_Front_Pages_${regulationYear}.docx"`);
                res.send(docxBuffer);
            }
            else {
                const { generateImcaFrontPagesHtml } = await import('../services/imcaFrontPagesGenerator.js');
                const html = generateImcaFrontPagesHtml(orderedCourses, mergeMetadata);
                res.setHeader('Content-Type', 'text/html; charset=utf-8');
                if (format === 'pdf')
                    res.setHeader('X-Fallback-Print', 'true');
                res.send(html);
            }
            return;
        }
        if (format === 'html' || (format === 'pdf' && mergeMetadata.includeImcaFrontPages)) {
            const { generateMergedCoursesHtml } = await import('../services/pdfGenerator.js');
            const html = generateMergedCoursesHtml(orderedCourses, mergeMetadata);
            await saveLastMergedRecord('pdf');
            res.setHeader('Content-Type', 'text/html; charset=utf-8');
            if (format === 'pdf')
                res.setHeader('X-Fallback-Print', 'true');
            res.send(html);
        }
        else if (format === 'pdf') {
            try {
                const pdfBuffer = await generateMergedCoursesPdf(orderedCourses, mergeMetadata);
                await saveLastMergedRecord('pdf');
                res.setHeader('Content-Type', 'application/pdf');
                res.setHeader('Content-Disposition', `attachment; filename="Curriculum_Bundle_${deptSlug}_${regulationYear}.pdf"`);
                res.send(pdfBuffer);
            }
            catch (pdfErr) {
                // Fallback: If Puppeteer or Chromium is missing in the hosting environment (e.g. AWS Lambda / Vercel),
                // send back the printable HTML so the client can trigger instant pixel-perfect PDF print dialog!
                console.warn('Server Puppeteer unavailable, falling back to printable HTML bundle:', pdfErr.message);
                const { generateMergedCoursesHtml } = await import('../services/pdfGenerator.js');
                const html = generateMergedCoursesHtml(orderedCourses, mergeMetadata);
                await saveLastMergedRecord('pdf');
                res.setHeader('Content-Type', 'text/html; charset=utf-8');
                res.setHeader('X-Fallback-Print', 'true');
                res.send(html);
            }
        }
        else {
            const docxBuffer = await generateMergedCoursesDocx(orderedCourses, mergeMetadata);
            await saveLastMergedRecord('docx');
            res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
            res.setHeader('Content-Disposition', `attachment; filename="Curriculum_Bundle_${deptSlug}_${regulationYear}.docx"`);
            res.send(docxBuffer);
        }
    }
    catch (err) {
        res.status(500).json({ error: `Merge compilation failed: ${err.message}` });
    }
});
export default router;
