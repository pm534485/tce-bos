// Paste this entire script into https://script.google.com (under the Google account that owns the target Drive folder)
// 1. Replace REPLACE_WITH_YOUR_SECRET_TOKEN below with a secret passphrase of your choice
//    (and set the exact same value in GitHub Repository Secret: GDRIVE_WEBHOOK_SECRET).
// 2. Click Deploy -> New deployment -> Select type: Web app
//    - Execute as: Me
//    - Who has access: Anyone
// 3. Authorize Google Drive permissions when prompted, then copy the Web App URL
//    into GitHub Repository Secret: GDRIVE_WEBHOOK_URL.

const ROOT_FOLDER_ID = '1PDyNm_iAWc7rMyJoO_scEBpphri0HN9j';
const SECRET_TOKEN = 'REPLACE_WITH_YOUR_SECRET_TOKEN';

function getOrCreateSubfolder_(parent, name) {
  const iter = parent.getFoldersByName(name);
  if (iter.hasNext()) return iter.next();
  return parent.createFolder(name);
}

function upsertJsonFile_(folder, filename, content) {
  const existing = folder.getFilesByName(filename);
  while (existing.hasNext()) {
    existing.next().setTrashed(true);
  }
  return folder.createFile(filename, content, 'application/json');
}

function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents);
    if (!SECRET_TOKEN || SECRET_TOKEN === 'REPLACE_WITH_YOUR_SECRET_TOKEN') {
      return ContentService.createTextOutput(
        JSON.stringify({ ok: false, error: 'SECRET_TOKEN is not configured in Apps Script.' })
      ).setMimeType(ContentService.MimeType.JSON);
    }
    if (body.secret !== SECRET_TOKEN) {
      return ContentService.createTextOutput(
        JSON.stringify({ ok: false, error: 'Unauthorized: invalid secret token.' })
      ).setMimeType(ContentService.MimeType.JSON);
    }

    const dateFolderName = String(body.dateFolder || '').trim();
    const timeFolderName = String(body.timeFolder || '').trim();
    const files = Array.isArray(body.files) ? body.files : [];

    if (!dateFolderName || !timeFolderName || files.length === 0) {
      return ContentService.createTextOutput(
        JSON.stringify({ ok: false, error: 'Missing dateFolder, timeFolder, or files.' })
      ).setMimeType(ContentService.MimeType.JSON);
    }

    const rootFolder = DriveApp.getFolderById(ROOT_FOLDER_ID);
    // Top-level inside the shared link: Date folders ONLY (e.g. 2026-12-04)
    const dateFolder = getOrCreateSubfolder_(rootFolder, dateFolderName);
    // Inside each Date folder: Time subfolder (e.g. 06-00-AM or 06-00-PM)
    const timeFolder = getOrCreateSubfolder_(dateFolder, timeFolderName);

    let uploadedCount = 0;
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      if (!f || !f.name || typeof f.content !== 'string') continue;
      upsertJsonFile_(timeFolder, String(f.name), f.content);
      uploadedCount++;
    }

    return ContentService.createTextOutput(
      JSON.stringify({
        ok: true,
        dateFolder: dateFolderName,
        timeFolder: timeFolderName,
        uploadedCount: uploadedCount,
        folderUrl: dateFolder.getUrl(),
      })
    ).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(
      JSON.stringify({
        ok: false,
        error: err && err.message ? err.message : String(err),
      })
    ).setMimeType(ContentService.MimeType.JSON);
  }
}
