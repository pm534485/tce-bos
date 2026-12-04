import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { fetchFullDataset } from '../services/backupService.js';
dotenv.config();
function getConnectOptions(uri) {
    const withoutProto = uri.split('://')[1] || '';
    const pathPart = withoutProto.split('?')[0];
    const slashIdx = pathPart.indexOf('/');
    const db = slashIdx !== -1 ? pathPart.substring(slashIdx + 1) : '';
    return {
        serverSelectionTimeoutMS: 10000,
        connectTimeoutMS: 10000,
        ...(db ? {} : { dbName: 'syllabusforge' }),
    };
}
function getIstDateAndTimeStrings(now = new Date()) {
    const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Kolkata',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
    }).formatToParts(now);
    const map = {};
    for (const p of parts) {
        if (p.type !== 'literal')
            map[p.type] = p.value;
    }
    const dateFolder = `${map.year}-${map.month}-${map.day}`;
    const dayPeriod = (map.dayPeriod || 'AM').toUpperCase();
    const timeFolder = `${map.hour}-${map.minute}-${dayPeriod}`;
    const isoIst = `${dateFolder} ${map.hour}:${map.minute} ${dayPeriod} IST`;
    return { dateFolder, timeFolder, isoIst };
}
async function runDriveBackup() {
    const mongoUri = (process.env.MONGO_URI || process.env.MONGODB_URI || '').trim();
    const webhookUrl = (process.env.GDRIVE_WEBHOOK_URL || '').trim();
    const webhookSecret = (process.env.GDRIVE_WEBHOOK_SECRET || '').trim();
    if (!mongoUri) {
        console.error('[ERROR] Missing MONGO_URI (or MONGODB_URI) environment variable.');
        process.exit(1);
    }
    if (!webhookUrl) {
        console.error('[ERROR] Missing GDRIVE_WEBHOOK_URL environment variable.');
        process.exit(1);
    }
    if (!webhookUrl.startsWith('https://script.google.com/macros/s/') || !webhookUrl.endsWith('/exec')) {
        let urlInfo = 'invalid URL';
        try {
            const u = new URL(webhookUrl);
            urlInfo = `host=${u.hostname}, pathEndsWith=${u.pathname.slice(-12)}`;
        }
        catch { }
        console.error(`[ERROR] GDRIVE_WEBHOOK_URL must be a deployed Web App URL ending in /exec (${urlInfo}).`);
        process.exit(1);
    }
    if (!webhookSecret) {
        console.error('[ERROR] Missing GDRIVE_WEBHOOK_SECRET environment variable.');
        process.exit(1);
    }
    const { dateFolder, timeFolder, isoIst } = getIstDateAndTimeStrings();
    console.log('----------------------------------------------------');
    console.log('   TCE BoS - MongoDB to Google Drive Backup Job     ');
    console.log('----------------------------------------------------');
    console.log(`[1/4] IST Slot      : ${dateFolder} / ${timeFolder} (${isoIst})`);
    console.log('[2/4] Connecting to MongoDB...');
    try {
        await mongoose.connect(mongoUri, getConnectOptions(mongoUri));
        console.log(`[3/4] Connected to database: ${mongoose.connection.name}. Exporting dataset...`);
        const data = await fetchFullDataset();
        const metadata = {
            backupId: `tce_bos_backup_${dateFolder}_${timeFolder}`,
            backupDate: dateFolder,
            createdAt: new Date().toISOString(),
            institution: 'Thiagarajar College of Engineering, Madurai (Autonomous)',
            version: '1.0.0',
            counts: {
                courses: data.courses.length,
                programmes: data.programmes.length,
                users: data.users.length,
                masterData: {
                    programmeCodes: data.masterData.programmeCodes.length,
                    categoryCodes: data.masterData.categoryCodes.length,
                    verbs: data.masterData.verbs.length,
                    objectives: data.masterData.objectives.length,
                    generalCos: data.masterData.generalCos.length,
                    pis: data.masterData.pis.length,
                    sdgs: data.masterData.sdgs.length,
                    domainSdgMap: data.masterData.domainSdgMap.length,
                    tcpWeightage: data.masterData.tcpWeightage.length,
                    config: data.masterData.config.length,
                },
            },
            files: [
                'courses.json',
                'programmes.json',
                'users.json',
                'masterdata.json',
                'tce_bos_full_backup.json',
                'metadata.json',
            ],
        };
        const fullPayload = {
            _backupMetadata: { ...metadata, backupTimeIst: isoIst },
            ...data,
        };
        const filesToUpload = [
            { name: 'courses.json', content: JSON.stringify(data.courses, null, 2) },
            { name: 'programmes.json', content: JSON.stringify(data.programmes, null, 2) },
            { name: 'users.json', content: JSON.stringify(data.users, null, 2) },
            { name: 'masterdata.json', content: JSON.stringify(data.masterData, null, 2) },
            { name: 'tce_bos_full_backup.json', content: JSON.stringify(fullPayload, null, 2) },
            { name: 'metadata.json', content: JSON.stringify({ ...metadata, backupTimeIst: isoIst }, null, 2) },
        ];
        console.log(`[4/4] Uploading ${filesToUpload.length} files to Google Drive (${dateFolder}/${timeFolder})...`);
        let response = await fetch(webhookUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'text/plain;charset=utf-8',
            },
            redirect: 'manual',
            body: JSON.stringify({
                secret: webhookSecret,
                dateFolder,
                timeFolder,
                files: filesToUpload,
            }),
        });
        if (response.status >= 300 && response.status < 400) {
            const location = response.headers.get('location') || '';
            if (!location) {
                throw new Error(`Google Drive webhook returned HTTP ${response.status} without a Location header.`);
            }
            const locHost = new URL(location).hostname;
            if (locHost.includes('accounts.google.com')) {
                throw new Error('Google Apps Script redirected to Google Sign-In. In Deploy -> Manage deployments, set "Who has access" to "Anyone" and click Deploy.');
            }
            response = await fetch(location, { method: 'GET', redirect: 'follow' });
        }
        const rawText = await response.text();
        let result;
        try {
            result = JSON.parse(rawText);
        }
        catch {
            const readableBody = rawText
                .replace(/<script[\s\S]*?<\/script>/gi, ' ')
                .replace(/<style[\s\S]*?<\/style>/gi, ' ')
                .replace(/<[^>]+>/g, ' ')
                .replace(/\s+/g, ' ')
                .trim();
            throw new Error(`Unexpected response from Google Drive webhook (HTTP ${response.status}): ${readableBody.slice(0, 400) || rawText.slice(0, 300)}`);
        }
        if (!response.ok || !result?.ok) {
            throw new Error(result?.error || `Google Drive upload failed (HTTP ${response.status})`);
        }
        console.log('====================================================');
        console.log('      GOOGLE DRIVE BACKUP COMPLETED SUCCESSFULLY    ');
        console.log('====================================================');
        console.log(`Date Folder   : ${result.dateFolder}`);
        console.log(`Time Folder   : ${result.timeFolder}`);
        console.log(`Files Uploaded: ${result.uploadedCount}`);
        console.log(`Courses Count : ${metadata.counts.courses}`);
        console.log('====================================================');
        await mongoose.disconnect();
        process.exit(0);
    }
    catch (err) {
        console.error('[ERROR] Google Drive backup failed:', err?.message || err);
        try {
            await mongoose.disconnect();
        }
        catch { }
        process.exit(1);
    }
}
runDriveBackup();
