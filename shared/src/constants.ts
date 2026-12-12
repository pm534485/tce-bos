// Institutional constants for SyllabusForge (Regulation 2026)

export interface ProgrammeCode {
  code: string;
  name: string;
  department: string;
}

export const PROGRAMME_CODES: ProgrammeCode[] = [
  // Civil Engineering
  { code: 'CE', name: 'Civil Engineering',                                    department: 'Civil Engineering' },
  { code: 'PA', name: 'Structural Engineering',                               department: 'Civil Engineering' },
  { code: 'PB', name: 'Construction Engineering and Management',              department: 'Civil Engineering' },
  // Mechanical Engineering
  { code: 'ME', name: 'Mechanical Engineering',                               department: 'Mechanical Engineering' },
  { code: 'WR', name: 'Mechanical Engineering - WP',                          department: 'Mechanical Engineering' },
  // Mechatronics
  { code: 'MT', name: 'Mechatronics',                                         department: 'Mechatronics' },
  // Electrical and Electronics Engineering
  { code: 'EE', name: 'Electrical and Electronics Engineering',               department: 'Electrical and Electronics Engineering' },
  { code: 'ER', name: 'Electrical and Computer Engineering',                  department: 'Electrical and Electronics Engineering' },
  // Electronics and Communication Engineering
  { code: 'EC', name: 'Electronics and Communication Engineering',            department: 'Electronics and Communication Engineering' },
  { code: 'EL', name: 'Electronics Engineering (VLSI Design and Technology)', department: 'Electronics and Communication Engineering' },
  { code: 'PC', name: 'Communication Systems',                                department: 'Electronics and Communication Engineering' },
  // Computer Science and Engineering
  { code: 'CS', name: 'Computer Science and Engineering',                     department: 'Computer Science and Engineering' },
  { code: 'PD', name: 'Computer Science and Engineering (PG)',                department: 'Computer Science and Engineering' },
  // Information Technology
  { code: 'IT', name: 'Information Technology',                               department: 'Information Technology' },
  // Computer Science and Business Systems
  { code: 'CB', name: 'Computer Science and Business Systems',                department: 'Computer Science and Business Systems' },
  // Computer Applications
  { code: 'CA', name: 'Computer Applications (MCA)',                          department: 'Computer Applications' },
  { code: 'IM', name: 'Integrated MCA (iMCA)',                                department: 'Computer Applications' },
  // AMCS (Applied Mathematics and Computational Science)
  { code: 'DS', name: 'Data Science (Five Years)',                            department: 'Applied Mathematics and Computational Science (AMCS)' },
  // Artificial Intelligence and Machine Learning
  { code: 'AM', name: 'Artificial Intelligence and Machine Learning',         department: 'Artificial Intelligence and Machine Learning' },
  // Fashion Technology
  { code: 'FT', name: 'Fashion Technology',                                   department: 'Fashion Technology' },
  // Service Departments
  { code: 'MA', name: 'Mathematics',                                          department: 'Mathematics' },
  { code: 'PH', name: 'Physics',                                              department: 'Physics' },
  { code: 'CH', name: 'Chemistry',                                            department: 'Chemistry' },
  { code: 'EG', name: 'English',                                              department: 'English' },
  // Common / First Year
  { code: 'CC', name: 'Common Course Code',                                   department: 'First Year / Interdisciplinary' },
];

export const DEPARTMENT_OPTIONS = [
  'Architecture',
  'Civil Engineering',
  'Chemistry',
  'Computer Science and Engineering',
  'Computer Science and Business Systems',
  'Computer Applications',
  'Applied Mathematics and Computational Science (AMCS)',
  'Artificial Intelligence and Machine Learning',
  'Electronics and Communication Engineering',
  'Electronics Engineering (VLSI Design and Technology)',
  'Electrical and Electronics Engineering',
  'English',
  'Fashion Technology',
  'Information Technology',
  'Mathematics',
  'Mechanical Engineering',
  'Mechatronics',
  'Physics',
  'First Year / Interdisciplinary',
] as const;

export type DepartmentName = typeof DEPARTMENT_OPTIONS[number];

export const SALUTATION_OPTIONS = ['Dr.', 'Mr.', 'Ms.', 'Mrs.', 'Er.', 'Prof.'] as const;
export type Salutation = typeof SALUTATION_OPTIONS[number];

export function formatDesignerName(designer: { salutation?: string; name?: string }): string {
  const salutation = (designer?.salutation || '').trim();
  const rawName = (designer?.name || '').trim();
  if (!rawName) return '';
  if (!salutation) return rawName;

  const salutationEscaped = salutation.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  if (new RegExp(`^${salutationEscaped}\\s*`, 'i').test(rawName)) {
    return rawName;
  }

  const prefixRegex = /^(Dr\.|Mr\.|Ms\.|Mrs\.|Er\.|Prof\.)\s*/i;
  if (prefixRegex.test(rawName)) {
    return rawName.replace(prefixRegex, `${salutation} `);
  }

  return `${salutation} ${rawName}`;
}

/**
 * Standard compact designer department names to save horizontal space in syllabus documents.
 * e.g. "Electronics and Communication Engineering" -> "Department of ECE"
 */
export function formatDesignerDepartment(dept?: string): string {
  if (!dept) return '';
  const raw = dept.trim();
  if (!raw) return '';

  // Clean common prefixes for matching
  const cleaned = raw
    .replace(/^(department\s+of|dept\.?\s+of)\s+/i, '')
    .trim();

  const lower = cleaned.toLowerCase();

  // ECE
  if (
    lower === 'electronics and communication engineering' ||
    lower === 'electronics and communication' ||
    lower === 'ece' ||
    lower === 'electronics engineering (vlsi design and technology)' ||
    lower === 'communication systems'
  ) {
    return 'Department of ECE';
  }

  // CSE
  if (
    lower === 'computer science and engineering' ||
    lower === 'computer science & engineering' ||
    lower === 'cse' ||
    lower === 'computer science and engineering (pg)'
  ) {
    return 'Department of CSE';
  }

  // EEE
  if (
    lower === 'electrical and electronics engineering' ||
    lower === 'electrical & electronics engineering' ||
    lower === 'eee' ||
    lower === 'electrical and computer engineering'
  ) {
    return 'Department of EEE';
  }

  // IT
  if (
    lower === 'information technology' ||
    lower === 'it'
  ) {
    return 'Department of IT';
  }

  // Mechanical
  if (
    lower === 'mechanical engineering' ||
    lower === 'mech' ||
    lower === 'me'
  ) {
    return 'Department of Mech';
  }

  // Civil
  if (
    lower === 'civil engineering' ||
    lower === 'civil' ||
    lower === 'ce' ||
    lower === 'structural engineering' ||
    lower === 'construction engineering and management'
  ) {
    return 'Department of Civil';
  }

  // AI & ML
  if (
    lower === 'artificial intelligence and machine learning' ||
    lower === 'artificial intelligence & machine learning' ||
    lower === 'aiml' ||
    lower === 'ai and ml' ||
    lower === 'ai & ml'
  ) {
    return 'Department of AIML';
  }

  // CSBS
  if (
    lower === 'computer science and business systems' ||
    lower === 'computer science & business systems' ||
    lower === 'csbs'
  ) {
    return 'Department of CSBS';
  }

  // Computer Applications / MCA
  if (
    lower === 'computer applications' ||
    lower === 'computer applications (mca)' ||
    lower === 'mca' ||
    lower === 'ca' ||
    lower === 'im' ||
    lower === 'imca' ||
    lower === 'integrated mca (imca)'
  ) {
    return 'Department of CA';
  }

  // AMCS (Applied Mathematics and Computational Science)
  if (
    lower === 'applied mathematics and computational science (amcs)' ||
    lower === 'applied mathematics and computational science' ||
    lower === 'amcs' ||
    lower === 'data science' ||
    lower === 'data science (five years)' ||
    lower === 'ds'
  ) {
    return 'Department of AMCS';
  }

  // Mechatronics
  if (
    lower === 'mechatronics' ||
    lower === 'mechatronics engineering' ||
    lower === 'mt' ||
    lower === 'mtr'
  ) {
    return 'Department of Mechatronics';
  }

  // Fashion Technology
  if (
    lower === 'fashion technology' ||
    lower === 'ft'
  ) {
    return 'Department of FT';
  }

  // Mathematics
  if (
    lower === 'mathematics' ||
    lower === 'maths' ||
    lower === 'ma'
  ) {
    return 'Department of Mathematics';
  }

  // Physics
  if (
    lower === 'physics' ||
    lower === 'ph'
  ) {
    return 'Department of Physics';
  }

  // Chemistry
  if (
    lower === 'chemistry' ||
    lower === 'ch'
  ) {
    return 'Department of Chemistry';
  }

  // English
  if (
    lower === 'english' ||
    lower === 'eg'
  ) {
    return 'Department of English';
  }

  // If already starts with "Department of" or "Dept. of", standardize to "Department of ..."
  if (/^(department\s+of|dept\.?\s+of)\s+/i.test(raw)) {
    return `Department of ${cleaned}`;
  }

  return raw;
}

export const DESIGNER_DEPARTMENT_OPTIONS = [
  'Department of ECE',
  'Department of CSE',
  'Department of EEE',
  'Department of IT',
  'Department of Mech',
  'Department of Civil',
  'Department of AIML',
  'Department of CSBS',
  'Department of CA',
  'Department of AMCS',
  'Department of Mechatronics',
  'Department of FT',
  'Department of Mathematics',
  'Department of Physics',
  'Department of Chemistry',
  'Department of English',
] as const;

/**
 * Standardize module heading title to ensure consistent numbering and bold formatting.
 * e.g. "MOSFET Physics" -> "Module 1: MOSFET Physics"
 */
export function formatModuleHeading(mod: { moduleNo?: number | string; mainTopic?: string }, index = 0): string {
  const modNo = mod?.moduleNo !== undefined && mod?.moduleNo !== null && String(mod.moduleNo).trim() !== ''
    ? String(mod.moduleNo).trim()
    : String(index + 1);
  const rawTopic = (mod?.mainTopic || `Module ${modNo}`).trim();
  if (/^module\s+\d+/i.test(rawTopic) || /^\d+[\.\:]\s*/.test(rawTopic)) {
    return rawTopic;
  }
  return `Module ${modNo}: ${rawTopic}`;
}

/**
 * Calculates total allocated lecture periods/hours for a given module from lecture schedule items or module definition.
 */
export function calculateModuleHours(
  mod: { moduleNo?: number | string; periods?: number | string },
  scheduleItems?: Array<{ moduleNo?: string; periods?: number | string }>,
  totalLectureHours?: number,
  totalModulesCount?: number
): number {
  const modNoStr = String(mod?.moduleNo || '').trim();

  // 1. From lecture schedule subtopics (e.g. 1.1, 1.2...)
  if (scheduleItems && scheduleItems.length > 0 && modNoStr) {
    const subItems = scheduleItems.filter(item => {
      const itemNo = (item.moduleNo || '').trim();
      return itemNo.startsWith(`${modNoStr}.`);
    });
    if (subItems.length > 0) {
      const sum = subItems.reduce((acc, curr) => acc + (Number(curr.periods) || 0), 0);
      if (sum > 0) return sum;
    }

    // Direct module header item (e.g. "1")
    const directItem = scheduleItems.find(item => (item.moduleNo || '').trim() === modNoStr);
    if (directItem && Number(directItem.periods) > 0) {
      return Number(directItem.periods);
    }
  }

  // 2. Direct periods property on the module
  if (mod?.periods !== undefined && mod?.periods !== null && Number(mod.periods) > 0) {
    return Number(mod.periods);
  }

  // 3. Fallback: Total lecture hours / module count
  if (totalLectureHours && totalLectureHours > 0 && totalModulesCount && totalModulesCount > 0) {
    return Math.round(totalLectureHours / totalModulesCount);
  }

  return 0;
}

export function getProgrammesForDepartment(dept?: string): ProgrammeCode[] {
  if (!dept) return PROGRAMME_CODES;
  const map: Record<string, string[]> = {
    'Civil Engineering':                          ['CE', 'PA', 'PB'],
    'Chemistry':                                  ['CH'],
    'Computer Science and Engineering':           ['CS', 'PD'],
    'Artificial Intelligence and Machine Learning':  ['AM'],
    'Computer Science and Business Systems':      ['CB'],
    'Computer Applications':                      ['CA', 'IM'],
    'Applied Mathematics and Computational Science (AMCS)': ['DS'],
    'Applied Mathematics and Computational Science': ['DS'],
    'AMCS':                                       ['DS'],
    'Data Science':                               ['DS'],
    'Electronics and Communication Engineering':  ['EC', 'EL', 'PC'],
    'Electronics Engineering (VLSI Design and Technology)': ['EL'],
    'Electrical and Electronics Engineering':     ['EE', 'ER'],
    'English':                                    ['EG'],
    'Fashion Technology':                         ['FT'],
    'Information Technology':                     ['IT'],
    'Mathematics':                                ['MA'],
    'Mechanical Engineering':                     ['ME', 'WR'],
    'Mechatronics':                               ['MT'],
    'Physics':                                    ['PH'],
    'First Year / Interdisciplinary':             ['CC'],
  };
  const codes = map[dept] ?? [];
  return PROGRAMME_CODES.filter(p => codes.includes(p.code));
}

export function getDepartmentForProgramme(code?: string): string {
  if (!code) return '';
  const prog = PROGRAMME_CODES.find(p => p.code === code);
  return prog?.department || '';
}

/**
 * Check whether an academic programme is Postgraduate (PG)
 * - TCE PG Engineering / M.E. programmes start with 'P' (PA, PB, PC, PD, etc.)
 * - Computer Applications MCA (CA) is a Postgraduate degree
 */
export function isPgProgramme(code?: string): boolean {
  if (!code) return false;
  const p = code.trim().toUpperCase();
  return p.startsWith('P') || p === 'CA' || p === 'MCA' || p === 'IM';
}

/**
 * Check whether a course belongs to a Postgraduate (PG) programme
 * Uses programmeCode, courseCode (e.g. 26PACD0 -> PA), or degree indicators
 */
export function isPgCourse(course?: { programmeCode?: string; courseCode?: string; degree?: string } | null): boolean {
  if (!course) return false;
  if (course.programmeCode && isPgProgramme(course.programmeCode)) {
    return true;
  }
  if (course.courseCode && course.courseCode.length >= 4) {
    const pCode = course.courseCode.substring(2, 4).toUpperCase();
    if (isPgProgramme(pCode)) {
      return true;
    }
  }
  if (course.degree) {
    const d = course.degree.toUpperCase();
    if (d.includes('M.E.') || d.includes('M.TECH') || d.includes('MCA') || d.includes('POSTGRADUATE') || d.includes('PG')) {
      return true;
    }
  }
  return false;
}

export interface CategoryCode {
  code: string;
  name: string;
  defaultAbbr: string;
  allowedTypes: ('THEORY' | 'PRACTICAL' | 'TCP' | 'BAJAJ')[];
}

export const CATEGORY_CODES: CategoryCode[] = [
  { code: 'C', name: 'Programme Core Courses', defaultAbbr: 'PCC', allowedTypes: ['THEORY', 'PRACTICAL', 'TCP', 'BAJAJ'] },
  { code: 'D', name: 'Programme Core Courses', defaultAbbr: 'PCC', allowedTypes: ['THEORY', 'PRACTICAL', 'TCP', 'BAJAJ'] },
  { code: 'S', name: 'Basic Science Courses', defaultAbbr: 'BSC', allowedTypes: ['THEORY', 'PRACTICAL', 'TCP', 'BAJAJ'] },
  { code: 'E', name: 'Engineering Science Courses', defaultAbbr: 'ESC', allowedTypes: ['THEORY', 'PRACTICAL', 'TCP', 'BAJAJ'] },
  { code: 'L', name: 'Employment Enhancement Courses', defaultAbbr: 'EEC', allowedTypes: ['THEORY', 'PRACTICAL', 'TCP', 'BAJAJ'] },
  { code: 'H', name: 'Humanities, including Management Studies/ Research methodology & IPR courses of PG', defaultAbbr: 'HSMC', allowedTypes: ['THEORY', 'PRACTICAL', 'TCP', 'BAJAJ'] },
  { code: 'P', name: 'Programme Elective Courses', defaultAbbr: 'PEC', allowedTypes: ['THEORY', 'PRACTICAL', 'TCP', 'BAJAJ'] },
  { code: 'Q', name: 'Programme Elective Courses', defaultAbbr: 'PEC', allowedTypes: ['THEORY', 'PRACTICAL', 'TCP', 'BAJAJ'] },
  { code: 'R', name: 'Programme Elective Courses', defaultAbbr: 'PEC', allowedTypes: ['THEORY', 'PRACTICAL', 'TCP', 'BAJAJ'] },
  { code: 'G', name: 'Interdisciplinary / Open Electives', defaultAbbr: 'OEC', allowedTypes: ['THEORY', 'PRACTICAL', 'TCP', 'BAJAJ'] },
  { code: 'F', name: 'Basic Science / Foreign Language Electives', defaultAbbr: 'OEC', allowedTypes: ['THEORY', 'PRACTICAL', 'TCP', 'BAJAJ'] },
  { code: 'K', name: 'Foundation Courses', defaultAbbr: 'FC', allowedTypes: ['THEORY', 'PRACTICAL', 'TCP', 'BAJAJ'] },
  { code: '1', name: 'Industry-Supported Course', defaultAbbr: 'PEC', allowedTypes: ['THEORY', 'PRACTICAL', 'TCP', 'BAJAJ'] },
  { code: '2', name: 'Industry-Supported Course', defaultAbbr: 'PEC', allowedTypes: ['THEORY', 'PRACTICAL', 'TCP', 'BAJAJ'] },
  { code: 'A', name: 'Audit Courses', defaultAbbr: 'AC', allowedTypes: ['THEORY', 'PRACTICAL', 'TCP', 'BAJAJ'] },
  { code: 'V', name: 'Value-Added Course', defaultAbbr: 'AC', allowedTypes: ['THEORY', 'PRACTICAL', 'TCP', 'BAJAJ'] },
  { code: 'N', name: 'NPTEL Courses', defaultAbbr: 'OEC', allowedTypes: ['THEORY', 'PRACTICAL', 'TCP', 'BAJAJ'] },
  { code: 'M', name: 'TCE MOOCS Courses', defaultAbbr: 'OEC', allowedTypes: ['THEORY', 'PRACTICAL', 'TCP', 'BAJAJ'] },
  { code: 'T', name: 'Internship', defaultAbbr: 'EEC', allowedTypes: ['PRACTICAL'] },
];

export interface CourseCategoryTable3 {
  name: string;
  codes: string[];
  defaultAbbr: CategoryAbbreviation;
}

export const COURSE_CATEGORIES_TABLE_3: CourseCategoryTable3[] = [
  { name: 'Programme Core Courses', codes: ['C', 'D'], defaultAbbr: 'PCC' },
  { name: 'Basic Science Courses', codes: ['S'], defaultAbbr: 'BSC' },
  { name: 'Engineering Science Courses', codes: ['E'], defaultAbbr: 'ESC' },
  { name: 'Employment Enhancement Courses', codes: ['L'], defaultAbbr: 'EEC' },
  { name: 'Humanities, including Management Studies/ Research methodology & IPR courses of PG', codes: ['H'], defaultAbbr: 'HSMC' },
  { name: 'Programme Elective Courses', codes: ['P', 'Q', 'R'], defaultAbbr: 'PEC' },
  { name: 'Interdisciplinary / Open Electives', codes: ['G'], defaultAbbr: 'OEC' },
  { name: 'Basic Science / Foreign Language Electives', codes: ['F'], defaultAbbr: 'OEC' },
  { name: 'Foundation Courses', codes: ['K'], defaultAbbr: 'FC' },
  { name: 'Industry-Supported Course', codes: ['1', '2'], defaultAbbr: 'PEC' },
  { name: 'Value-Added Course', codes: ['V'], defaultAbbr: 'AC' },
  { name: 'Audit Courses', codes: ['A'], defaultAbbr: 'AC' },
  { name: 'NPTEL Courses', codes: ['N'], defaultAbbr: 'OEC' },
  { name: 'TCE MOOCS Courses', codes: ['M'], defaultAbbr: 'OEC' },
  { name: 'Internship', codes: ['T'], defaultAbbr: 'EEC' },
];

export const AMCS_CATEGORY_CODES: CategoryCode[] = [
  { code: 'C', name: 'Professional Core Courses (Theory)', defaultAbbr: 'PCC', allowedTypes: ['THEORY', 'PRACTICAL', 'TCP', 'BAJAJ'] },
  { code: 'D', name: 'Professional Core Courses (Theory)', defaultAbbr: 'PCC', allowedTypes: ['THEORY', 'PRACTICAL', 'TCP', 'BAJAJ'] },
  { code: 'E', name: 'Professional Core Courses (Lab)', defaultAbbr: 'PCC', allowedTypes: ['THEORY', 'PRACTICAL', 'TCP', 'BAJAJ'] },
  { code: 'K', name: 'Foundation Courses', defaultAbbr: 'FC', allowedTypes: ['THEORY', 'PRACTICAL', 'TCP', 'BAJAJ'] },
  { code: 'L', name: 'Employability Enhancement Courses', defaultAbbr: 'EEC', allowedTypes: ['THEORY', 'PRACTICAL', 'TCP', 'BAJAJ'] },
  { code: 'P', name: 'Programme Elective Courses', defaultAbbr: 'PEC', allowedTypes: ['THEORY', 'PRACTICAL', 'TCP', 'BAJAJ'] },
  { code: 'Q', name: 'Programme Elective Courses', defaultAbbr: 'PEC', allowedTypes: ['THEORY', 'PRACTICAL', 'TCP', 'BAJAJ'] },
  { code: 'R', name: 'Programme Elective Courses', defaultAbbr: 'PEC', allowedTypes: ['THEORY', 'PRACTICAL', 'TCP', 'BAJAJ'] },
  { code: 'V', name: 'Value-Added Course', defaultAbbr: 'AC', allowedTypes: ['THEORY', 'PRACTICAL', 'TCP', 'BAJAJ'] },
  { code: 'N', name: 'NPTEL Courses', defaultAbbr: 'OEC', allowedTypes: ['THEORY', 'PRACTICAL', 'TCP', 'BAJAJ'] },
  { code: 'M', name: 'TCE MOOCS Courses', defaultAbbr: 'OEC', allowedTypes: ['THEORY', 'PRACTICAL', 'TCP', 'BAJAJ'] },
  { code: 'A', name: 'Audit Courses', defaultAbbr: 'AC', allowedTypes: ['THEORY', 'PRACTICAL', 'TCP', 'BAJAJ'] },
];

export const AMCS_CATEGORIES_TABLE_3: CourseCategoryTable3[] = [
  { name: 'Professional Core Courses (Theory)', codes: ['C', 'D'], defaultAbbr: 'PCC' },
  { name: 'Professional Core Courses (Lab)', codes: ['E'], defaultAbbr: 'PCC' },
  { name: 'Foundation Courses', codes: ['K'], defaultAbbr: 'FC' },
  { name: 'Employability Enhancement Courses', codes: ['L'], defaultAbbr: 'EEC' },
  { name: 'Programme Elective Courses', codes: ['P', 'Q', 'R'], defaultAbbr: 'PEC' },
  { name: 'Value-Added Course', codes: ['V'], defaultAbbr: 'AC' },
  { name: 'NPTEL Courses', codes: ['N'], defaultAbbr: 'OEC' },
  { name: 'TCE MOOCS Courses', codes: ['M'], defaultAbbr: 'OEC' },
  { name: 'Audit Courses', codes: ['A'], defaultAbbr: 'AC' },
];

export function isAmcsCourse(course?: { department?: string; programmeCode?: string; courseCode?: string } | null): boolean {
  if (!course) return false;
  const dept = (course.department || '').trim().toLowerCase();
  if (dept.includes('applied mathematics') || dept.includes('amcs') || dept.includes('data science')) return true;
  const prog = (course.programmeCode || '').trim().toUpperCase();
  if (prog === 'DS') return true;
  const code = (course.courseCode || '').trim().toUpperCase();
  if (code.length >= 4 && code.substring(2, 4) === 'DS') return true;
  return false;
}

const IT_BASED_PROGRAMME_CODES = new Set(['CS', 'PD', 'IT', 'DS', 'CA', 'IM', 'AM', 'CB']);

export function isItBasedCourse(course?: { department?: string; programmeCode?: string; courseCode?: string } | null): boolean {
  if (!course) return false;
  if (isAmcsCourse(course)) return true;
  const dept = (course.department || '').trim().toLowerCase();
  if (
    dept.includes('computer science') ||
    dept.includes('information technology') ||
    dept.includes('computer applications') ||
    dept.includes('mca') ||
    dept.includes('artificial intelligence') ||
    dept.includes('aiml') ||
    dept.includes('csbs')
  ) {
    return true;
  }
  const prog = (course.programmeCode || '').trim().toUpperCase();
  if (IT_BASED_PROGRAMME_CODES.has(prog)) return true;
  const code = (course.courseCode || '').trim().toUpperCase();
  if (code.length >= 4 && IT_BASED_PROGRAMME_CODES.has(code.substring(2, 4))) return true;
  return false;
}

export function getCategoriesTableForCourse(course?: { department?: string; programmeCode?: string; courseCode?: string } | null): CourseCategoryTable3[] {
  return isAmcsCourse(course) ? AMCS_CATEGORIES_TABLE_3 : COURSE_CATEGORIES_TABLE_3;
}

export function getCategoryCodesForCourse(course?: { department?: string; programmeCode?: string; courseCode?: string } | null): CategoryCode[] {
  return isAmcsCourse(course) ? AMCS_CATEGORY_CODES : CATEGORY_CODES;
}

export function resolveCategoryAbbr(
  categoryLetter?: string,
  currentAbbr?: string,
  course?: { department?: string; programmeCode?: string; courseCode?: string } | null
): string {
  const letter = (categoryLetter || '').trim().toUpperCase();
  if (letter) {
    const matched = getCategoryCodesForCourse(course).find(c => c.code === letter);
    if (matched) return matched.defaultAbbr;
  }
  return currentAbbr || '';
}

/**
 * Split subtopic strings by commas, semicolons, newlines, en/em dashes, bullets, or dashes.
 * When preserveHyphenatedWords is true (AMCS department), bare hyphens inside words like
 * "Z-Transforms" are preserved while space-separated dashes ("Topic A - Topic B") still split.
 */
export function splitSubtopics(raw: string | string[], preserveHyphenatedWords = true): string[] {
  if (!raw) return [];
  const parts = Array.isArray(raw) ? raw : [raw];
  const delimiterPattern = preserveHyphenatedWords
    ? /[,;\n\r–—]+|\s+-\s+|\s*•\s*/
    : /[,;\n\r–—]+|\s*-\s*|\s*•\s*/;
  const out: string[] = [];
  for (const p of parts) {
    if (typeof p !== 'string') continue;
    const items = p
      .split(delimiterPattern)
      .map(s => s.trim().replace(/^[-–—•*]\s*/, '').trim())
      .filter(Boolean);
    out.push(...items);
  }
  return out;
}

export function isMechanicalCourse(course?: { department?: string; programmeCode?: string; courseCode?: string } | null): boolean {
  if (!course) return false;
  const dept = (course.department || '').trim().toLowerCase();
  if (dept.includes('mechanical')) return true;
  const prog = (course.programmeCode || '').trim().toUpperCase();
  if (prog === 'ME' || prog === 'WR') return true;
  const code = (course.courseCode || '').trim().toUpperCase();
  if (code.length >= 4) {
    const pCode = code.substring(2, 4);
    if (pCode === 'ME' || pCode === 'WR') return true;
  }
  return false;
}

export function formatAssessmentNoteText(note?: string): string {
  const raw = (note || '').trim();
  if (!raw) return '';
  return raw.replace(/^\*?\s*note\s*:\s*/i, '').trim();
}

export const CATEGORY_ABBREVIATIONS = [
  'HSMC', // Humanities and Social Sciences including Management Courses
  'BSC',  // Basic Science Courses
  'ESC',  // Engineering Science Courses
  'FC',   // Foundation Courses
  'PCC',  // Program Core Courses
  'PEC',  // Program Elective Courses
  'OEC',  // Open Elective Courses
  'EEC',  // Employability Enhancement Courses
  'AC',   // Audit Courses
] as const;

export type CategoryAbbreviation = typeof CATEGORY_ABBREVIATIONS[number];

export interface CategoryOption {
  abbr: CategoryAbbreviation;
  name: string;
  fullName: string;
}

export const CATEGORY_OPTIONS: CategoryOption[] = [
  { abbr: 'PCC', name: 'Programme Core Courses', fullName: 'PCC � Programme Core Courses' },
  { abbr: 'PEC', name: 'Programme Elective Courses', fullName: 'PEC � Programme Elective Courses' },
  { abbr: 'BSC', name: 'Basic Science Courses', fullName: 'BSC � Basic Science Courses' },
  { abbr: 'ESC', name: 'Engineering Science Courses', fullName: 'ESC � Engineering Science Courses' },
  { abbr: 'EEC', name: 'Employability Enhancement Courses', fullName: 'EEC � Employability Enhancement Courses' },
  { abbr: 'HSMC', name: 'Humanities, Social Sciences & Management', fullName: 'HSMC � Humanities & Management' },
  { abbr: 'OEC', name: 'Open Elective Courses', fullName: 'OEC � Open Elective Courses' },
  { abbr: 'AC', name: 'Audit Courses', fullName: 'AC � Audit Courses' },
  { abbr: 'FC', name: 'Foundation Courses', fullName: 'FC – Foundation Courses' },
];

export const TPS_VERBS: Record<number, string[]> = {
  1: ['Define', 'Identify', 'List', 'Name', 'Recall', 'Recognize', 'Record', 'Relate', 'Repeat', 'Underline', 'State'],
  2: ['Explain', 'Describe', 'Interpret', 'Classify', 'Discuss', 'Illustrate', 'Infer', 'Paraphrase', 'Summarize', 'Compare'],
  3: ['Solve', 'Compute', 'Demonstrate', 'Use', 'Apply', 'Operate', 'Measure', 'Execute', 'Implement', 'Perform', 'Conduct', 'Determine', 'Simulate', 'Calculate', 'Experiment', 'Test', 'Build'],
  4: ['Compare', 'Differentiate', 'Examine', 'Break down', 'Analyse', 'Analyze', 'Distinguish', 'Investigate', 'Categorize', 'Deconstruct'],
  5: ['Assess', 'Conclude', 'Critique', 'Decide', 'Evaluate', 'Justify', 'Prioritise', 'Prioritize', 'Recommend', 'Validate', 'Verify', 'Appraise', 'Judge'],
  6: ['Construct', 'Design', 'Develop', 'Formulate', 'Invent', 'Create', 'Plan', 'Produce', 'Synthesize', 'Compose'],
};

export interface LabObjective {
  no: number;
  name: string;
  description: string;
  domain: 'Cognitive' | 'Psychomotor' | 'Affective';
}

export const LAB_OBJECTIVES: LabObjective[] = [
  { no: 1, name: 'Instrumentation', description: 'Select, calibrate, and operate instruments and sensors for engineering measurement.', domain: 'Cognitive' },
  { no: 2, name: 'Models', description: 'Connect theoretical models to real-world experimental behavior; explain and quantify deviations.', domain: 'Cognitive' },
  { no: 3, name: 'Experimentation', description: 'Design and conduct systematic experiments with appropriate controls and documentation.', domain: 'Cognitive' },
  { no: 4, name: 'Data Analysis', description: 'Apply statistical methods to interpret data, quantify uncertainty, and draw valid conclusions.', domain: 'Cognitive' },
  { no: 5, name: 'Design', description: 'Design, build, and test engineering systems using iterative experimental validation.', domain: 'Cognitive' },
  { no: 6, name: 'Psychomotor Skills', description: 'Demonstrate manual dexterity and procedural proficiency in operating laboratory equipment.', domain: 'Psychomotor' },
  { no: 7, name: 'Sensory Awareness', description: 'Use sight, hearing, touch, and other senses as diagnostic tools in engineering contexts.', domain: 'Psychomotor' },
  { no: 8, name: 'Learn from Failure', description: 'Systematically diagnose experimental failures, extract lessons, and implement improvements.', domain: 'Affective' },
  { no: 9, name: 'Creativity', description: 'Generate novel solutions, adapt to unexpected challenges, and extend experimental scope.', domain: 'Affective' },
  { no: 10, name: 'Safety', description: 'Identify hazards, follow safety protocols, and maintain a safety-first professional mindset.', domain: 'Affective' },
  { no: 11, name: 'Communication', description: 'Communicate experimental findings effectively in professional written and oral formats.', domain: 'Affective' },
  { no: 12, name: 'Teamwork', description: 'Contribute equitably to collaborative experimental work and resolve differences constructively.', domain: 'Affective' },
  { no: 13, name: 'Ethics & Integrity', description: 'Maintain honesty, accuracy, and professional integrity in all aspects of experimental conduct.', domain: 'Affective' },
];

export const LAB_OBJECTIVES_LEGEND_TEXT =
  '* Laboratory Objectives: 1. Instrumentation, 2. Models, 3. Experimentation, 4. Data Analysis, 5. Design, 6. Psychomotor Skills, 7. Sensory Awareness, 8. Learn from Failure, 9. Creativity, 10. Safety, 11. Communication, 12. Teamwork, 13. Ethics & Integrity';


export interface GeneralCo {
  code: string;
  statement: string;
  tpsLevel: number;
  pi: string;
  objectiveNo: number;
  objectiveName: string;
  domain: 'Cognitive' | 'Psychomotor' | 'Affective';
  firstVerb: string;
}

export const GENERAL_CO_POOL: GeneralCo[] = [
  // Cognitive (CO-C1 to CO-C5)
  {
    code: 'CO-C1',
    statement: 'Operate appropriate instruments and sensors to measure physical quantities aligned to experimental objectives.',
    tpsLevel: 3,
    pi: '5.2.1',
    objectiveNo: 1,
    objectiveName: 'Instrumentation',
    domain: 'Cognitive',
    firstVerb: 'Operate'
  },
  {
    code: 'CO-C2',
    statement: 'Analyse deviations between theoretical model predictions and experimentally observed behaviour, citing real-world assumptions.',
    tpsLevel: 4,
    pi: '2.3.1',
    objectiveNo: 2,
    objectiveName: 'Models',
    domain: 'Cognitive',
    firstVerb: 'Analyse'
  },
  {
    code: 'CO-C3',
    statement: 'Evaluate experimental procedures for adequacy of controls, documentation standards, and reproducibility.',
    tpsLevel: 5,
    pi: '4.2.1',
    objectiveNo: 3,
    objectiveName: 'Experimentation',
    domain: 'Cognitive',
    firstVerb: 'Evaluate'
  },
  {
    code: 'CO-C4',
    statement: 'Examine experimental data using statistical methods to quantify uncertainty and draw valid conclusions.',
    tpsLevel: 4,
    pi: '4.3.1',
    objectiveNo: 4,
    objectiveName: 'Data Analysis',
    domain: 'Cognitive',
    firstVerb: 'Examine'
  },
  {
    code: 'CO-C5',
    statement: 'Validate the performance of a designed engineering system through iterative experimental testing against defined specifications.',
    tpsLevel: 5,
    pi: '3.3.1',
    objectiveNo: 5,
    objectiveName: 'Design',
    domain: 'Cognitive',
    firstVerb: 'Validate'
  },

  // Affective (CO-A1 to CO-A7)
  {
    code: 'CO-A1',
    statement: 'Demonstrate ethical responsibility in recording observations and reporting experimental results.',
    tpsLevel: 3,
    pi: '7.2.1',
    objectiveNo: 13,
    objectiveName: 'Ethics & Integrity',
    domain: 'Affective',
    firstVerb: 'Demonstrate'
  },
  {
    code: 'CO-A2',
    statement: 'Apply safety protocols and sustainability principles consistently throughout experimentation.',
    tpsLevel: 3,
    pi: '6.4.1',
    objectiveNo: 10,
    objectiveName: 'Safety',
    domain: 'Affective',
    firstVerb: 'Apply'
  },
  {
    code: 'CO-A3',
    statement: 'Implement assigned team roles equitably across data collection, discussion, and report preparation.',
    tpsLevel: 3,
    pi: '8.2.1',
    objectiveNo: 12,
    objectiveName: 'Teamwork',
    domain: 'Affective',
    firstVerb: 'Implement'
  },
  {
    code: 'CO-A4',
    statement: 'Prepare structured laboratory reports communicating experimental methodology, results, and conclusions.',
    tpsLevel: 3,
    pi: '9.1.2',
    objectiveNo: 11,
    objectiveName: 'Communication (Written)',
    domain: 'Affective',
    firstVerb: 'Prepare'
  },
  {
    code: 'CO-A5',
    statement: 'Demonstrate clarity in communicating experimental findings during viva voce examinations.',
    tpsLevel: 3,
    pi: '9.2.1',
    objectiveNo: 11,
    objectiveName: 'Communication (Oral)',
    domain: 'Affective',
    firstVerb: 'Demonstrate'
  },
  {
    code: 'CO-A6',
    statement: 'Analyse experimental failures to determine root causes and corrective actions in reports and viva.',
    tpsLevel: 4,
    pi: '11.1.1',
    objectiveNo: 8,
    objectiveName: 'Learn from Failure',
    domain: 'Affective',
    firstVerb: 'Analyse'
  },
  {
    code: 'CO-A7',
    statement: 'Recommend alternative experimental approaches when standard methods are inadequate, with justification.',
    tpsLevel: 5,
    pi: '4.3.1',
    objectiveNo: 9,
    objectiveName: 'Creativity',
    domain: 'Affective',
    firstVerb: 'Recommend'
  },

  // Psychomotor (CO-P1 to CO-P6)
  {
    code: 'CO-P1',
    statement: 'Operate laboratory instruments with precision, systematically executing procedures and recording observations.',
    tpsLevel: 3,
    pi: '5.2.1',
    objectiveNo: 6,
    objectiveName: 'Psychomotor Skills',
    domain: 'Psychomotor',
    firstVerb: 'Operate'
  },
  {
    code: 'CO-P2',
    statement: 'Apply sensory judgment to monitor experimental progress and detect anomalies in instrument responses.',
    tpsLevel: 3,
    pi: '4.1.1',
    objectiveNo: 7,
    objectiveName: 'Sensory Awareness',
    domain: 'Psychomotor',
    firstVerb: 'Apply'
  },
  {
    code: 'CO-P3',
    statement: 'Use modern laboratory tools and software to collect and present experimental data in structured formats.',
    tpsLevel: 3,
    pi: '5.1.1',
    objectiveNo: 6,
    objectiveName: 'Psychomotor Skills',
    domain: 'Psychomotor',
    firstVerb: 'Use'
  },
  {
    code: 'CO-P4',
    statement: 'Demonstrate manual dexterity in assembling experimental setups following defined procedural protocols.',
    tpsLevel: 3,
    pi: '5.3.1',
    objectiveNo: 6,
    objectiveName: 'Psychomotor Skills',
    domain: 'Psychomotor',
    firstVerb: 'Demonstrate'
  },
  {
    code: 'CO-P5',
    statement: 'Examine experimental errors to determine and implement corrective modifications in setups and procedures.',
    tpsLevel: 4,
    pi: '4.3.1',
    objectiveNo: 6,
    objectiveName: 'Psychomotor Skills',
    domain: 'Psychomotor',
    firstVerb: 'Examine'
  },
  {
    code: 'CO-P6',
    statement: 'Execute standard operating procedures precisely in laboratory experiments.',
    tpsLevel: 3,
    pi: '5.2.1',
    objectiveNo: 6,
    objectiveName: 'Psychomotor Skills',
    domain: 'Psychomotor',
    firstVerb: 'Execute'
  },
];

export interface PerformanceIndicator {
  piNumber: string;
  descriptor: string;
  tpsLevel: number;
}

export const PERFORMANCE_INDICATORS: PerformanceIndicator[] = [
  { piNumber: '1.1.1', descriptor: 'Apply fundamental concepts of mathematics and science to solve engineering problems', tpsLevel: 3 },
  { piNumber: '1.2.1', descriptor: 'Apply engineering principles to formulate mathematical models', tpsLevel: 3 },
  { piNumber: '2.1.1', descriptor: 'Identify and formulate engineering problems based on fundamental principles', tpsLevel: 2 },
  { piNumber: '2.2.1', descriptor: 'Analyze and formulate engineering problems into operational specifications', tpsLevel: 4 },
  { piNumber: '2.3.1', descriptor: 'Analyse deviations between theoretical model predictions and observed behaviour', tpsLevel: 4 },
  { piNumber: '3.1.1', descriptor: 'Formulate system specifications meeting stakeholder requirements', tpsLevel: 3 },
  { piNumber: '3.2.1', descriptor: 'Design components or processes that meet specific needs', tpsLevel: 4 },
  { piNumber: '3.3.1', descriptor: 'Validate performance of designed systems through iterative testing', tpsLevel: 5 },
  { piNumber: '4.1.1', descriptor: 'Apply sensory and procedural judgment to conduct experimental investigations', tpsLevel: 3 },
  { piNumber: '4.2.1', descriptor: 'Evaluate experimental procedures for adequacy of controls and reproducibility', tpsLevel: 5 },
  { piNumber: '4.3.1', descriptor: 'Examine and interpret experimental data using statistical tools', tpsLevel: 4 },
  { piNumber: '5.1.1', descriptor: 'Select and use modern engineering tools, resources, and IT software', tpsLevel: 3 },
  { piNumber: '5.2.1', descriptor: 'Operate and calibrate laboratory instruments and measuring devices', tpsLevel: 3 },
  { piNumber: '5.3.1', descriptor: 'Assemble and configure hardware/software experimental test setups', tpsLevel: 3 },
  { piNumber: '6.4.1', descriptor: 'Apply safety protocols, regulatory codes, and sustainability practices', tpsLevel: 3 },
  { piNumber: '7.2.1', descriptor: 'Demonstrate professional integrity, data ethics, and academic honesty', tpsLevel: 3 },
  { piNumber: '8.2.1', descriptor: 'Perform team roles equitably and collaborate constructively', tpsLevel: 3 },
  { piNumber: '9.1.2', descriptor: 'Prepare clear and structured technical reports and documentation', tpsLevel: 3 },
  { piNumber: '9.2.1', descriptor: 'Deliver effective oral presentations and defend technical choices in viva', tpsLevel: 3 },
  { piNumber: '10.1.1', descriptor: 'Assess engineering solutions within environmental and societal contexts', tpsLevel: 5 },
  { piNumber: '11.1.1', descriptor: 'Analyze failures, evaluate project risks, and formulate remedial strategies', tpsLevel: 4 },
  { piNumber: '12.1.1', descriptor: 'Identify emerging technological trends and engage in self-directed learning', tpsLevel: 2 },
];

export interface SdgInfo {
  no: number;
  name: string;
  description: string;
}

export const SDG_LIST: SdgInfo[] = [
  { no: 1, name: 'No Poverty', description: 'End poverty in all its forms everywhere.' },
  { no: 2, name: 'Zero Hunger', description: 'End hunger, achieve food security and improved nutrition.' },
  { no: 3, name: 'Good Health and Well-being', description: 'Ensure healthy lives and promote well-being for all at all ages.' },
  { no: 4, name: 'Quality Education', description: 'Ensure inclusive and equitable quality education and lifelong learning.' },
  { no: 5, name: 'Gender Equality', description: 'Achieve gender equality and empower all women and girls.' },
  { no: 6, name: 'Clean Water and Sanitation', description: 'Ensure availability and sustainable management of water and sanitation.' },
  { no: 7, name: 'Affordable and Clean Energy', description: 'Ensure access to affordable, reliable, sustainable and modern energy.' },
  { no: 8, name: 'Decent Work and Economic Growth', description: 'Promote sustained, inclusive and sustainable economic growth.' },
  { no: 9, name: 'Industry, Innovation and Infrastructure', description: 'Build resilient infrastructure, foster innovation.' },
  { no: 10, name: 'Reduced Inequalities', description: 'Reduce inequality within and among countries.' },
  { no: 11, name: 'Sustainable Cities and Communities', description: 'Make cities inclusive, safe, resilient and sustainable.' },
  { no: 12, name: 'Responsible Consumption and Production', description: 'Ensure sustainable consumption and production patterns.' },
  { no: 13, name: 'Climate Action', description: 'Take urgent action to combat climate change and its impacts.' },
  { no: 14, name: 'Life Below Water', description: 'Conserve and sustainably use the oceans, seas and marine resources.' },
  { no: 15, name: 'Life on Land', description: 'Protect, restore and promote sustainable use of terrestrial ecosystems.' },
  { no: 16, name: 'Peace, Justice and Strong Institutions', description: 'Promote peaceful and inclusive societies for sustainable development.' },
  { no: 17, name: 'Partnerships for the Goals', description: 'Strengthen means of implementation and revitalize global partnerships.' },
];

export interface DomainSdgMap {
  domain: string;
  suggestedSdgs: number[];
  rationale: string;
}

export const DOMAIN_TO_SDG_MAP: DomainSdgMap[] = [
  { domain: 'Power Systems, Renewable Energy, Energy Efficiency', suggestedSdgs: [7, 13], rationale: 'Affordable and clean energy; climate action through low-carbon technologies' },
  { domain: 'Water Treatment, Environmental Engineering, Fluid Systems', suggestedSdgs: [6, 14], rationale: 'Clean water access; aquatic ecosystem protection' },
  { domain: 'Communication Networks, Internet of Things, Smart Systems', suggestedSdgs: [9, 11], rationale: 'Industry, innovation, infrastructure; sustainable cities and communities' },
  { domain: 'Biomedical Engineering, Healthcare Technology', suggestedSdgs: [3], rationale: 'Good health and well-being through enabling medical technologies' },
  { domain: 'Structural Engineering, Construction, Urban Planning', suggestedSdgs: [11, 9], rationale: 'Sustainable infrastructure and resilient cities' },
  { domain: 'Agriculture, Food Technology, Biosystems Engineering', suggestedSdgs: [2, 12], rationale: 'Zero hunger; responsible production and consumption' },
  { domain: 'Data Science, Machine Learning, AI', suggestedSdgs: [4, 9], rationale: 'Quality education (accessible AI tools); industry and innovation' },
  { domain: 'Thermodynamics, Heat Transfer, HVAC', suggestedSdgs: [7, 13], rationale: 'Energy efficiency; reduced carbon footprint in buildings' },
  { domain: 'Transportation Engineering, Autonomous Vehicles', suggestedSdgs: [11, 9], rationale: 'Sustainable transport systems; resilient infrastructure' },
  { domain: 'Materials Science, Waste Management, Recycling', suggestedSdgs: [12], rationale: 'Responsible consumption and production through circular economy' },
  { domain: 'Computer Science, Software Engineering (general)', suggestedSdgs: [4, 8, 9], rationale: 'Digital education access; decent work via tech; innovation infrastructure' },
  { domain: 'Environmental Science, Ecology, Climate Modelling', suggestedSdgs: [13, 15], rationale: 'Climate action; life on land' },
];

export interface TcpWeightageRow {
  ltp: string;
  credits: number;
  teType: 'TCP-T' | 'TCP-P';
  caTheoryPercent: number;
  caPracticalPercent: number;
  eseTheoryPercent: number;
  esePracticalPercent: number;
}

export function getDisplayTeType(teType?: string): 'TCP-T' | 'TCP-P' {
  if (!teType) return 'TCP-T';
  const val = String(teType).trim();
  if (val === 'TCP-P' || val === '100% Practical' || val.toLowerCase().includes('practical')) {
    return 'TCP-P';
  }
  return 'TCP-T';
}

// Table 5: Weightage for Continuous Assessments in TCP Courses / End Semester (Regulation 2026, Page 22/26)
export const TCP_WEIGHTAGE_TABLE: TcpWeightageRow[] = [
  { ltp: '1-0-2', credits: 2, teType: 'TCP-T', caTheoryPercent: 15, caPracticalPercent: 35, eseTheoryPercent: 50, esePracticalPercent: 0 },
  { ltp: '1-0-2', credits: 2, teType: 'TCP-P', caTheoryPercent: 35, caPracticalPercent: 15, eseTheoryPercent: 0, esePracticalPercent: 50 },
  { ltp: '1-0-3', credits: 2.5, teType: 'TCP-P', caTheoryPercent: 35, caPracticalPercent: 15, eseTheoryPercent: 0, esePracticalPercent: 50 },
  { ltp: '2-0-2', credits: 3, teType: 'TCP-P', caTheoryPercent: 30, caPracticalPercent: 20, eseTheoryPercent: 0, esePracticalPercent: 50 },
  { ltp: '2-0-2', credits: 3, teType: 'TCP-T', caTheoryPercent: 20, caPracticalPercent: 30, eseTheoryPercent: 50, esePracticalPercent: 0 },
  { ltp: '2-0-3', credits: 3.5, teType: 'TCP-P', caTheoryPercent: 35, caPracticalPercent: 15, eseTheoryPercent: 0, esePracticalPercent: 50 },
  { ltp: '2-0-4', credits: 4, teType: 'TCP-T', caTheoryPercent: 15, caPracticalPercent: 35, eseTheoryPercent: 50, esePracticalPercent: 0 },
  { ltp: '2-0-4', credits: 4, teType: 'TCP-P', caTheoryPercent: 35, caPracticalPercent: 15, eseTheoryPercent: 0, esePracticalPercent: 50 },
  { ltp: '1-0-6', credits: 4, teType: 'TCP-P', caTheoryPercent: 15, caPracticalPercent: 35, eseTheoryPercent: 0, esePracticalPercent: 50 },
  { ltp: '3-0-2', credits: 4, teType: 'TCP-T', caTheoryPercent: 20, caPracticalPercent: 30, eseTheoryPercent: 50, esePracticalPercent: 0 },
];

// Table 8: Summary of Weightages for Continuous Assessments & End Semester Examination (Regulation 2026, Page 28/32)
export interface CourseCategoryWeightage {
  category: string;
  continuousAssessmentPercent: number;
  endSemesterExaminationPercent: number;
}

export const REGULATION_ASSESSMENT_SUMMARY: CourseCategoryWeightage[] = [
  { category: 'Theory', continuousAssessmentPercent: 40, endSemesterExaminationPercent: 60 },
  { category: 'Theory cum practical', continuousAssessmentPercent: 50, endSemesterExaminationPercent: 50 },
  { category: 'Laboratory', continuousAssessmentPercent: 60, endSemesterExaminationPercent: 40 },
  { category: 'Project Work / Internship cum Project Work', continuousAssessmentPercent: 60, endSemesterExaminationPercent: 40 },
  { category: 'Internship / Industrial Training', continuousAssessmentPercent: 100, endSemesterExaminationPercent: 0 },
  { category: 'Industry Supported Course', continuousAssessmentPercent: 100, endSemesterExaminationPercent: 0 },
  { category: 'Employability Enhancement Courses', continuousAssessmentPercent: 60, endSemesterExaminationPercent: 40 },
  { category: 'Audit Course', continuousAssessmentPercent: 100, endSemesterExaminationPercent: 0 },
];

export const LAB_ASSESSMENT_SPLITS: Record<number, { preLab: number; inLab: number; postLab: number; total: number }> = {
  1: { preLab: 20, inLab: 35, postLab: 20, total: 75 },
  2: { preLab: 15, inLab: 30, postLab: 30, total: 75 },
  3: { preLab: 10, inLab: 25, postLab: 40, total: 75 },
};

export const LAB_ACTIVITY_CHIPS = {
  preLab: [
    'Concept Review Quiz',
    'Equipment Familiarization',
    'Hypothesis Formulation',
    'Safety Briefing',
    'Procedure Walk-Through',
    'Variable Identification',
  ],
  inLab: [
    'Guided Experiment',
    'Live Data Recording',
    'Observation Sketching',
    'Collaborative Roles',
    'Mid-Lab Questioning',
    'Repeat Trials',
  ],
  postLab: [
    'Data Analysis & Graphing',
    'Lab Report Writing',
    'Class Discussion',
    'Error Analysis',
    'Concept Linkage',
    'Extension Questioning',
  ],
};

export const SCHWAB_HERRON_LEVELS = [
  { level: 0, problem: 'Given', waysMeans: 'Given', answers: 'Given', description: 'Level 0 � Fully Given: All three elements provided by teacher/textbook.' },
  { level: 1, problem: 'Given', waysMeans: 'Given', answers: 'Open', description: 'Level 1 � Open Answers: Problem and methods given; students find answers.' },
  { level: 2, problem: 'Given', waysMeans: 'Open', answers: 'Open', description: 'Level 2 � Open Methods & Answers: Problem given; students choose how to investigate.' },
  { level: 3, problem: 'Open', waysMeans: 'Open', answers: 'Open', description: 'Level 3 � Fully Open: Problem, methods, and answers all student-determined inquiry.' },
];

export const DEFAULT_CONFIG_SETTINGS = {
  regulationYear: 2026,
  regulationCode: '26',
  bosDate: '01.06.2026',
  acmText: 'Passed in BoS Meeting 01.06.2026 | Approved in Academic Council meeting on 27.06.2026',
  acmDate: '27.06.2026',
  acmMeetingName: 'Academic Council Meeting',
  coShareTolerance: 3, // +/- 3 percentage points
  allowTps1: false,
  // Regulation 2026 Table 4 & Table 8: Theory CA is 40% (Test1 30%, Act1 20%, Test2 30%, Act2 20%), Terminal Exam is 60%
  assessmentComponentWeights: {
    cat1: 12,       // 30% of CA (40 marks) = 12%
    assignment1: 8, // 20% of CA (40 marks) = 8%
    cat2: 12,       // 30% of CA (40 marks) = 12%
    assignment2: 8, // 20% of CA (40 marks) = 8%
    terminal: 60,   // End Semester Examination = 60%
  },
  labCoRanges: {
    cognitiveMin: 2,
    cognitiveMax: 4,
    affectiveMin: 2,
    affectiveMax: 3,
    psychomotorMin: 2,
    psychomotorMax: 3,
    totalMin: 6,
    totalMax: 8,
  },
};

export const BOS_DEPARTMENTS: string[] = [
  'Civil Engineering',
  'Computer Science and Engineering',
  'Artificial Intelligence and Machine Learning',
  'Electronics and Communication Engineering',
  'Electrical and Electronics Engineering',
  'Mechanical Engineering',
  'Information Technology',
  'Mechatronics',
  'Applied Mathematics and Computational Science (AMCS)',
  'Computer Applications',
  'Computer Science and Business Systems',
  'Fashion Technology',
  'Architecture',
  'Mathematics',
  'Physics',
  'Chemistry',
  'English',
];

export const DEFAULT_BOS_COORDINATORS_BY_DEPT: Record<string, string[]> = {
  'Civil Engineering': ['sanjaykumar@tce.edu'],
  'Computer Science and Engineering': ['shalinie@tce.edu', 'bscse@tce.edu'],
  'Artificial Intelligence and Machine Learning': ['sjacse@tce.edu'],
  'Electronics and Communication Engineering': [
    'naveenmegaa@tce.edu',
    'venthiru@tce.edu',
    'pgsvels@tce.edu',
    'javece@tce.edu',
    'jdaece@tce.edu',
  ],
  'Electrical and Electronics Engineering': [
    'sbeee@tce.edu',
    'ashokudt@tce.edu',
    'gsivasankar@tce.edu',
    'ljseee@tce.edu',
  ],
  'Mechanical Engineering': ['pmmech@tce.edu', 'govardhanans@tce.edu'],
  'Information Technology': ['cdcse@tce.edu', 'spmit@tce.edu', 'krplit@tce.edu'],
  'Mechatronics': ['mrimect@tce.edu', 'psmeee@tce.edu'],
  'Applied Mathematics and Computational Science (AMCS)': ['anithad@tce.edu'],
  'Computer Applications': ['pccse@tce.edu', 'svlcse@tce.edu', 'srmca@tce.edu'],
  'Computer Science and Business Systems': ['mkkdit@tce.edu', 'psica@tce.edu'],
  'Fashion Technology': [],
  'Architecture': ['svlarch@tce.edu'],
  'Mathematics': ['anithavalli@tce.edu', 'pkamat@tce.edu'],
  'Physics': ['akphy@tce.edu', 'skphy@tce.edu'],
  'Chemistry': ['mvchem@tce.edu'],
  'English': ['nbaeng@tce.edu'],
};
