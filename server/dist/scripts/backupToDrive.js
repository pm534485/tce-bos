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
    const mongoUri = process.env.MONGO_URI || process.env.MONGODB_URI;
    const webhookUrl = process.env.GDRIVE_WEBHOOK_URL;
    const webhookSecret = process.env.GDRIVE_WEBHOOK_SECRET;
    if (!mongoUri) {
        console.error('[ERROR] Missing MONGO_URI (or MONGODB_URI) environment variable.');
        process.exit(1);
    }
    if (!webhookUrl) {
        console.error('[ERROR] Missing GDRIVE_WEBHOOK_URL environment variable.');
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
        const response = await fetch(webhookUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'text/plain;charset=utf-8',
            },
            redirect: 'follow',
            body: JSON.stringify({
                secret: webhookSecret,
                dateFolder,
                timeFolder,
                files: filesToUpload,
            }),
        });
        const rawText = await response.text();
        let result;
        try {
            result = JSON.parse(rawText);
        }
        catch {
            throw new Error(`Unexpected response from Google Drive webhook (HTTP ${response.status}): ${rawText.slice(0, 300)}`);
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
