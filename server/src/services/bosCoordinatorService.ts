import { BOS_DEPARTMENTS, DEFAULT_BOS_COORDINATORS_BY_DEPT } from '@syllabusforge/shared';
import { ConfigSettingsModel } from '../models/MasterData.js';
import { User } from '../models/User.js';

const CONFIG_KEY = 'bosCoordinatorsByDept';

export function normalizeBosCoordinatorsMap(raw?: unknown): Record<string, string[]> {
  const result: Record<string, string[]> = {};
  const source = (raw && typeof raw === 'object') ? (raw as Record<string, unknown>) : {};

  for (const dept of BOS_DEPARTMENTS) {
    const rawList = Array.isArray(source[dept]) ? source[dept] : [];
    const seen = new Set<string>();
    const cleaned: string[] = [];
    for (const item of rawList) {
      if (typeof item !== 'string') continue;
      const email = item.trim().toLowerCase();
      if (!email || !email.includes('@') || seen.has(email)) continue;
      seen.add(email);
      cleaned.push(email);
    }
    result[dept] = cleaned;
  }

  return result;
}

export function findCoordinatorDepartment(
  email: string,
  coordinatorsByDept: Record<string, string[]>
): string | null {
  const normalized = (email || '').trim().toLowerCase();
  if (!normalized) return null;

  for (const [dept, emails] of Object.entries(coordinatorsByDept)) {
    if (Array.isArray(emails) && emails.some(e => e.trim().toLowerCase() === normalized)) {
      return dept;
    }
  }
  return null;
}

export async function getBosCoordinatorsByDept(): Promise<Record<string, string[]>> {
  const doc = await ConfigSettingsModel.findOne({ key: CONFIG_KEY });
  if (!doc || !doc.value || typeof doc.value !== 'object') {
    const seeded = normalizeBosCoordinatorsMap(DEFAULT_BOS_COORDINATORS_BY_DEPT);
    await ConfigSettingsModel.findOneAndUpdate(
      { key: CONFIG_KEY },
      {
        key: CONFIG_KEY,
        value: seeded,
        description: 'Department-wise authorized BOS Coordinator and HoD email IDs',
      },
      { upsert: true, new: true }
    );
    return seeded;
  }
  return normalizeBosCoordinatorsMap(doc.value);
}

export async function saveBosCoordinatorsByDept(
  rawMap: Record<string, string[]>
): Promise<Record<string, string[]>> {
  const normalized = normalizeBosCoordinatorsMap(rawMap);

  await ConfigSettingsModel.findOneAndUpdate(
    { key: CONFIG_KEY },
    {
      key: CONFIG_KEY,
      value: normalized,
      description: 'Department-wise authorized BOS Coordinator and HoD email IDs',
    },
    { upsert: true, new: true }
  );

  // Sync existing non-Admin users in MongoDB so additions/removals take effect immediately
  const emailToDept = new Map<string, string>();
  for (const [dept, emails] of Object.entries(normalized)) {
    for (const email of emails) {
      emailToDept.set(email, dept);
    }
  }

  const allAllowedEmails = Array.from(emailToDept.keys());

  // Promote/update users in the allow-list (except ADMIN)
  for (const [email, dept] of emailToDept.entries()) {
    await User.updateMany(
      { email, role: { $ne: 'ADMIN' } },
      { $set: { role: 'BOS_COORDINATOR', department: dept } }
    );
  }

  // Demote any existing BOS_COORDINATOR / HOD users who were removed from the allow-list
  await User.updateMany(
    {
      role: { $in: ['BOS_COORDINATOR', 'HOD'] },
      email: { $nin: allAllowedEmails },
    },
    { $set: { role: 'FACULTY' } }
  );

  return normalized;
}
