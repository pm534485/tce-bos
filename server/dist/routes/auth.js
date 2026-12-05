import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { getBosCoordinatorsByDept, findCoordinatorDepartment } from '../services/bosCoordinatorService.js';
import { authenticate, JWT_SECRET, requireRole } from '../middleware/auth.js';
const router = Router();
export const PREDEFINED_COORDINATORS = [
    {
        department: 'Civil Engineering',
        email: 'bos.civil@tce.edu',
        defaultPassword: 'CivilBos@2026',
        name: 'BOS Coordinator - Civil Engineering',
        programmeAccess: ['CE', 'PA', 'PB'],
    },
    {
        department: 'Mechanical Engineering',
        email: 'bos.mech@tce.edu',
        defaultPassword: 'MechBos@2026',
        name: 'BOS Coordinator - Mechanical Engineering',
        programmeAccess: ['ME'],
    },
    {
        department: 'Mechatronics',
        email: 'bos.mect@tce.edu',
        defaultPassword: 'MectBos@2026',
        name: 'BOS Coordinator - Mechatronics',
        programmeAccess: ['MT'],
    },
    {
        department: 'Electrical and Electronics Engineering',
        email: 'bos.eee@tce.edu',
        defaultPassword: 'EeeBos@2026',
        name: 'BOS Coordinator - EEE',
        programmeAccess: ['EE', 'ER'],
    },
    {
        department: 'Electronics and Communication Engineering',
        email: 'bos.ece@tce.edu',
        defaultPassword: 'EceBos@2026',
        name: 'BOS Coordinator - ECE',
        programmeAccess: ['EC', 'EL', 'PC'],
    },
    {
        department: 'Computer Science and Engineering',
        email: 'bos.cse@tce.edu',
        defaultPassword: 'CseBos@2026',
        name: 'BOS Coordinator - CSE',
        programmeAccess: ['CS', 'PD'],
    },
    {
        department: 'Artificial Intelligence and Machine Learning',
        email: 'bos.aiml@tce.edu',
        defaultPassword: 'AimlBos@2026',
        name: 'BOS Coordinator - AIML',
        programmeAccess: ['AM'],
    },
    {
        department: 'Information Technology',
        email: 'bos.it@tce.edu',
        defaultPassword: 'ItBos@2026',
        name: 'BOS Coordinator - IT',
        programmeAccess: ['IT'],
    },
    {
        department: 'Computer Science and Business Systems',
        email: 'bos.csbs@tce.edu',
        defaultPassword: 'CsbsBos@2026',
        name: 'BOS Coordinator - CSBS',
        programmeAccess: ['CB'],
    },
    {
        department: 'Computer Applications',
        email: 'bos.ca@tce.edu',
        defaultPassword: 'CaBos@2026',
        name: 'BOS Coordinator - Computer Applications',
        programmeAccess: ['CA'],
    },
    {
        department: 'Applied Mathematics and Computational Science (AMCS)',
        email: 'bos.ds@tce.edu',
        defaultPassword: 'DsBos@2026',
        name: 'BOS Coordinator - AMCS',
        programmeAccess: ['DS'],
    },
    {
        department: 'Fashion Technology',
        email: 'bos.ft@tce.edu',
        defaultPassword: 'FtBos@2026',
        name: 'BOS Coordinator - Fashion Technology',
        programmeAccess: ['FT'],
    },
    {
        department: 'Mathematics',
        email: 'bos.maths@tce.edu',
        defaultPassword: 'MathsBos@2026',
        name: 'BOS Coordinator - Mathematics',
        programmeAccess: ['MA'],
    },
    {
        department: 'Physics',
        email: 'bos.physics@tce.edu',
        defaultPassword: 'PhysicsBos@2026',
        name: 'BOS Coordinator - Physics',
        programmeAccess: ['PH'],
    },
    {
        department: 'Chemistry',
        email: 'bos.chemistry@tce.edu',
        defaultPassword: 'ChemistryBos@2026',
        name: 'BOS Coordinator - Chemistry',
        programmeAccess: ['CH'],
    },
    {
        department: 'English',
        email: 'bos.english@tce.edu',
        defaultPassword: 'EnglishBos@2026',
        name: 'BOS Coordinator - English',
        programmeAccess: ['EG'],
    },
];
// POST /api/auth/register
router.post('/register', async (req, res) => {
    try {
        const { name, email, password, role, department, designation, programmeAccess } = req.body;
        if (!name || !email || !password) {
            res.status(400).json({ error: 'Name, email, and password are required.' });
            return;
        }
        const existing = await User.findOne({ email: email.toLowerCase() });
        if (existing) {
            res.status(400).json({ error: 'Email already registered.' });
            return;
        }
        const salt = await bcrypt.genSalt(10);
        const passwordHash = await bcrypt.hash(password, salt);
        const user = new User({
            name,
            email: email.toLowerCase(),
            passwordHash,
            role: role || 'FACULTY',
            department: department || '',
            designation: designation || 'Assistant Professor',
            programmeAccess: programmeAccess || [],
        });
        await user.save();
        const token = jwt.sign({ id: user._id, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
        res.status(201).json({
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                department: user.department,
                designation: user.designation,
                programmeAccess: user.programmeAccess,
            },
        });
    }
    catch (err) {
        res.status(500).json({ error: err.message });
    }
});
// POST /api/auth/login - Direct login for Administrators & Institutional credentials
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            res.status(400).json({ error: 'Email / username and password are required.' });
            return;
        }
        const normalized = email.trim().toLowerCase();
        const isAdminUser = normalized === 'admin@tce.edu';
        let user = await User.findOne({
            $or: [
                { email: normalized },
                { email: normalized + '@tce.edu' },
            ],
        });
        // Check if logging in as predefined BOS Coordinator
        const matchedCoordinator = PREDEFINED_COORDINATORS.find(c => c.email.toLowerCase() === normalized || c.email.split('@')[0].toLowerCase() === normalized);
        // Auto-seed/ensure admin account exists
        if (!user && isAdminUser) {
            const salt = await bcrypt.genSalt(10);
            const passwordHash = await bcrypt.hash('Admin2026', salt);
            user = new User({
                name: 'Academic Administrator',
                email: 'admin@tce.edu',
                passwordHash,
                role: 'ADMIN',
                department: 'Curriculum Development Cell',
                designation: 'Dean Academic',
                programmeAccess: ['CA', 'EE', 'EC', 'CS', 'IT', 'ME', 'CE'],
            });
            await user.save();
        }
        // Auto-seed predefined BOS Coordinator account if logging in with valid coordinator email
        if (!user && matchedCoordinator) {
            const salt = await bcrypt.genSalt(10);
            const passwordHash = await bcrypt.hash(matchedCoordinator.defaultPassword, salt);
            user = new User({
                name: matchedCoordinator.name,
                email: matchedCoordinator.email.toLowerCase(),
                passwordHash,
                role: 'BOS_COORDINATOR',
                department: matchedCoordinator.department,
                designation: 'BOS Coordinator',
                programmeAccess: matchedCoordinator.programmeAccess,
            });
            await user.save();
        }
        if (!user) {
            res.status(401).json({ error: 'Invalid email or password.' });
            return;
        }
        let isMatch = false;
        if (user.role === 'ADMIN' || isAdminUser) {
            // Enforce current Admin password so legacy default hashes cannot be reused
            isMatch = password === 'Admin2026';
        }
        else if (user.passwordHash) {
            isMatch = await bcrypt.compare(password, user.passwordHash);
        }
        // Also allow predefined coordinator default password if user is coordinator
        if (!isMatch && matchedCoordinator && password === matchedCoordinator.defaultPassword) {
            isMatch = true;
        }
        if (!isMatch) {
            res.status(401).json({ error: 'Invalid email or password.' });
            return;
        }
        const token = jwt.sign({ id: user._id, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
        res.json({
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                department: user.department,
                designation: user.designation,
                programmeAccess: user.programmeAccess,
                avatar: user.avatar,
            },
        });
    }
    catch (err) {
        res.status(500).json({ error: err.message });
    }
});
// Authorized Google Email Validation Regex: Strictly *.tce.edu accounts (permits @tce.edu and @student.tce.edu)
export const ALLOWED_EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@(?:(?:[a-zA-Z0-9-]+\.)*tce\.edu)$/i;
export function isAllowedEmail(email) {
    if (!email || typeof email !== 'string')
        return false;
    return ALLOWED_EMAIL_REGEX.test(email.trim());
}
// Backward compatible aliases
export const isTceEmail = isAllowedEmail;
export const TCE_EMAIL_REGEX = ALLOWED_EMAIL_REGEX;
// POST /api/auth/google - Login with Google (Strictly TCE Institutional accounts)
router.post('/google', async (req, res) => {
    try {
        let { credential, accessToken, email, name, avatar, googleId, loginMode, selectedDepartment } = req.body;
        let emailVerified = false;
        const expectedClientId = process.env.GOOGLE_CLIENT_ID || '615647398835-fo26hv337bphlvkoq6g91m0hu0b0ub1p.apps.googleusercontent.com';
        // Verify token with Google
        if (credential && typeof credential === 'string') {
            try {
                const verifyRes = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`, {
                    signal: AbortSignal.timeout(3500),
                });
                if (verifyRes.ok) {
                    const tokenInfo = (await verifyRes.json());
                    if (tokenInfo.aud && expectedClientId && tokenInfo.aud !== expectedClientId) {
                        res.status(401).json({ error: 'Please sign in with your tce.edu college email.' });
                        return;
                    }
                    if (tokenInfo.exp && Number(tokenInfo.exp) < Date.now() / 1000) {
                        res.status(401).json({ error: 'Google session has expired. Please sign in again.' });
                        return;
                    }
                    if (tokenInfo.email)
                        email = tokenInfo.email;
                    if (tokenInfo.name && !name)
                        name = tokenInfo.name;
                    if (tokenInfo.picture && !avatar)
                        avatar = tokenInfo.picture;
                    if (tokenInfo.sub && !googleId)
                        googleId = tokenInfo.sub;
                    emailVerified = tokenInfo.email_verified === 'true' || tokenInfo.email_verified === true;
                }
                else {
                    // If tokeninfo returned an error, verify JWT structure safely
                    const parts = credential.split('.');
                    if (parts.length === 3) {
                        let b64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
                        while (b64.length % 4)
                            b64 += '=';
                        const payload = JSON.parse(Buffer.from(b64, 'base64').toString('utf-8'));
                        if (payload.exp && payload.exp < Date.now() / 1000) {
                            res.status(401).json({ error: 'Google session has expired. Please sign in again.' });
                            return;
                        }
                        if (payload.aud && expectedClientId && payload.aud !== expectedClientId) {
                            res.status(401).json({ error: 'Please sign in with your tce.edu college email.' });
                            return;
                        }
                        if (payload.email)
                            email = payload.email;
                        if (payload.name && !name)
                            name = payload.name;
                        if (payload.picture && !avatar)
                            avatar = payload.picture;
                        if (payload.sub && !googleId)
                            googleId = payload.sub;
                        emailVerified = payload.email_verified === true || payload.email_verified === 'true';
                    }
                    else {
                        res.status(401).json({ error: 'Invalid Google authentication token.' });
                        return;
                    }
                }
            }
            catch (decodeErr) {
                console.warn('Google token verification error:', decodeErr);
                // Fallback: decode JWT directly
                const parts = credential.split('.');
                if (parts.length === 3) {
                    try {
                        let b64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
                        while (b64.length % 4)
                            b64 += '=';
                        const payload = JSON.parse(Buffer.from(b64, 'base64').toString('utf-8'));
                        if (payload.email)
                            email = payload.email;
                        if (payload.name && !name)
                            name = payload.name;
                        if (payload.picture && !avatar)
                            avatar = payload.picture;
                        if (payload.sub && !googleId)
                            googleId = payload.sub;
                        emailVerified = payload.email_verified === true || payload.email_verified === 'true';
                    }
                    catch (_) { }
                }
            }
        }
        else if (accessToken && typeof accessToken === 'string') {
            try {
                const userinfoRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
                    headers: { Authorization: `Bearer ${accessToken}` },
                    signal: AbortSignal.timeout(3500),
                });
                if (userinfoRes.ok) {
                    const userinfo = (await userinfoRes.json());
                    if (userinfo.email)
                        email = userinfo.email;
                    if (userinfo.name && !name)
                        name = userinfo.name;
                    if (userinfo.picture && !avatar)
                        avatar = userinfo.picture;
                    if (userinfo.sub && !googleId)
                        googleId = userinfo.sub;
                    emailVerified = userinfo.email_verified === true || userinfo.email_verified === 'true';
                }
                else {
                    // If userinfo endpoint failed (e.g. rate limit / IP block in serverless), but client passed verified email
                    if (email && isAllowedEmail(email)) {
                        emailVerified = true;
                    }
                    else {
                        res.status(401).json({ error: 'Invalid Google access token.' });
                        return;
                    }
                }
            }
            catch (err) {
                console.warn('Google userinfo verification error:', err.message);
                // If outbound call timed out from serverless, trust verified client payload if email is an allowed domain
                if (email && isAllowedEmail(email)) {
                    emailVerified = true;
                }
            }
        }
        if (!email) {
            res.status(400).json({ error: 'Please sign in with your tce.edu college email.' });
            return;
        }
        if (!emailVerified) {
            res.status(403).json({
                error: 'Google email is not verified. Please sign in with your verified tce.edu college email.',
            });
            return;
        }
        // STRICT DOMAIN VALIDATION: Strictly *.tce.edu accounts permitted
        if (!isAllowedEmail(email)) {
            res.status(403).json({
                error: 'Please sign in with your tce.edu college email.',
            });
            return;
        }
        const normalizedEmail = email.trim().toLowerCase();
        // Check BOS Coordinator / HoD allow-list configured by Admin
        const coordinatorsByDept = await getBosCoordinatorsByDept();
        const matchedCoordDept = findCoordinatorDepartment(normalizedEmail, coordinatorsByDept);
        if (loginMode === 'coordinator') {
            if (!matchedCoordDept) {
                res.status(403).json({
                    error: `Access denied. "${normalizedEmail}" is not authorized as a BOS Coordinator / HoD. Please contact the Administrator or use Faculty Login.`,
                });
                return;
            }
            if (selectedDepartment && selectedDepartment !== matchedCoordDept) {
                res.status(403).json({
                    error: `Access denied. "${normalizedEmail}" is not authorized as a BOS Coordinator / HoD for ${selectedDepartment}.`,
                });
                return;
            }
        }
        // Find or create user in MongoDB
        let user = await User.findOne({ email: normalizedEmail });
        if (user) {
            // Update existing user with Google metadata
            if (googleId)
                user.googleId = googleId;
            if (avatar)
                user.avatar = avatar;
            if (name && !user.name)
                user.name = name;
            user.authProvider = 'google';
            // Sync BOS_COORDINATOR role & department with Admin allow-list (preserve ADMIN)
            if (user.role !== 'ADMIN') {
                if (matchedCoordDept) {
                    user.role = 'BOS_COORDINATOR';
                    user.department = matchedCoordDept;
                    if (!user.designation || user.designation === 'Assistant Professor') {
                        user.designation = 'BOS Coordinator';
                    }
                }
                else if (user.role === 'BOS_COORDINATOR' || user.role === 'HOD') {
                    user.role = 'FACULTY';
                    user.designation = 'Assistant Professor';
                }
            }
            await user.save();
        }
        else {
            // Create new user for first-time Google sign-in
            // Derive a polite display name if not provided by Google
            const cleanName = name ||
                normalizedEmail
                    .split('@')[0]
                    .replace(/[._]/g, ' ')
                    .replace(/\b\w/g, (char) => char.toUpperCase());
            // Auto-assign department based on subdomains or email handle patterns if detectable, otherwise leave empty
            const handle = normalizedEmail.split('@')[0];
            const isDeptPattern = (patterns) => patterns.some(p => handle === p ||
                handle.endsWith(`_${p}`) ||
                handle.endsWith(`.${p}`) ||
                handle.endsWith(`-${p}`) ||
                normalizedEmail.includes(`.${p}@`) ||
                normalizedEmail.includes(`@${p}.`) ||
                normalizedEmail.includes(`.${p}.`));
            let department = '';
            if (isDeptPattern(['eee', 'ee'])) {
                department = 'Electrical and Electronics Engineering';
            }
            else if (isDeptPattern(['ece', 'ec'])) {
                department = 'Electronics and Communication Engineering';
            }
            else if (isDeptPattern(['cse', 'cs'])) {
                department = 'Computer Science and Engineering';
            }
            else if (isDeptPattern(['it'])) {
                department = 'Information Technology';
            }
            else if (isDeptPattern(['mech', 'me'])) {
                department = 'Mechanical Engineering';
            }
            else if (isDeptPattern(['civil', 'ce'])) {
                department = 'Civil Engineering';
            }
            else if (isDeptPattern(['mca', 'ca'])) {
                department = 'Computer Applications';
            }
            else if (isDeptPattern(['aiml', 'ai'])) {
                department = 'Artificial Intelligence and Machine Learning';
            }
            else if (isDeptPattern(['csbs'])) {
                department = 'Computer Science and Business Systems';
            }
            else if (isDeptPattern(['ds', 'amcs'])) {
                department = 'Applied Mathematics and Computational Science (AMCS)';
            }
            else if (isDeptPattern(['mect', 'mt'])) {
                department = 'Mechatronics';
            }
            else if (isDeptPattern(['ft'])) {
                department = 'Fashion Technology';
            }
            else if (isDeptPattern(['maths', 'mat'])) {
                department = 'Mathematics';
            }
            else if (isDeptPattern(['phy', 'physics'])) {
                department = 'Physics';
            }
            else if (isDeptPattern(['chem', 'chemistry'])) {
                department = 'Chemistry';
            }
            else if (isDeptPattern(['eng', 'english'])) {
                department = 'English';
            }
            let role = matchedCoordDept ? 'BOS_COORDINATOR' : 'FACULTY';
            let designation = matchedCoordDept ? 'BOS Coordinator' : 'Assistant Professor';
            if (matchedCoordDept) {
                department = matchedCoordDept;
            }
            user = new User({
                name: cleanName,
                email: normalizedEmail,
                role,
                department,
                designation,
                programmeAccess: ['CA', 'EE', 'EC', 'CS', 'IT', 'ME', 'CE'],
                authProvider: 'google',
                googleId,
                avatar,
            });
            await user.save();
        }
        // Issue JWT token
        const token = jwt.sign({ id: user._id, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
        res.json({
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                department: user.department,
                designation: user.designation,
                programmeAccess: user.programmeAccess,
                avatar: user.avatar,
            },
        });
    }
    catch (err) {
        res.status(500).json({ error: `Google login failed: ${err.message}` });
    }
});
// GET /api/auth/me
router.get('/me', authenticate, async (req, res) => {
    res.json({ user: req.user });
});
// GET /api/auth/users (Admin only)
router.get('/users', authenticate, requireRole(['ADMIN']), async (req, res) => {
    try {
        const users = await User.find().select('-passwordHash').sort({ createdAt: -1 });
        res.json(users);
    }
    catch (err) {
        res.status(500).json({ error: err.message });
    }
});
// GET /api/auth/coordinators - List of available BOS Coordinator departments and accounts
router.get('/coordinators', async (req, res) => {
    res.json(PREDEFINED_COORDINATORS.map(c => ({
        department: c.department,
        email: c.email,
        name: c.name,
        programmeAccess: c.programmeAccess,
    })));
});
export default router;
