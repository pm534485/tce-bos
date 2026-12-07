export interface ProgrammeCode {
    code: string;
    name: string;
    department: string;
}
export declare const PROGRAMME_CODES: ProgrammeCode[];
export declare const DEPARTMENT_OPTIONS: readonly ["Architecture", "Civil Engineering", "Chemistry", "Computer Science and Engineering", "Computer Science and Business Systems", "Computer Applications", "Applied Mathematics and Computational Science (AMCS)", "Artificial Intelligence and Machine Learning", "Electronics and Communication Engineering", "Electronics Engineering (VLSI Design and Technology)", "Electrical and Electronics Engineering", "English", "Fashion Technology", "Information Technology", "Mathematics", "Mechanical Engineering", "Mechatronics", "Physics", "First Year / Interdisciplinary"];
export type DepartmentName = typeof DEPARTMENT_OPTIONS[number];
export declare const SALUTATION_OPTIONS: readonly ["Dr.", "Mr.", "Ms.", "Mrs.", "Er.", "Prof."];
export type Salutation = typeof SALUTATION_OPTIONS[number];
export declare function formatDesignerName(designer: {
    salutation?: string;
    name?: string;
}): string;
/**
 * Standard compact designer department names to save horizontal space in syllabus documents.
 * e.g. "Electronics and Communication Engineering" -> "Department of ECE"
 */
export declare function formatDesignerDepartment(dept?: string): string;
export declare const DESIGNER_DEPARTMENT_OPTIONS: readonly ["Department of ECE", "Department of CSE", "Department of EEE", "Department of IT", "Department of Mech", "Department of Civil", "Department of AIML", "Department of CSBS", "Department of CA", "Department of AMCS", "Department of Mechatronics", "Department of FT", "Department of Mathematics", "Department of Physics", "Department of Chemistry", "Department of English"];
/**
 * Standardize module heading title to ensure consistent numbering and bold formatting.
 * e.g. "MOSFET Physics" -> "Module 1: MOSFET Physics"
 */
export declare function formatModuleHeading(mod: {
    moduleNo?: number | string;
    mainTopic?: string;
}, index?: number): string;
/**
 * Calculates total allocated lecture periods/hours for a given module from lecture schedule items or module definition.
 */
export declare function calculateModuleHours(mod: {
    moduleNo?: number | string;
    periods?: number | string;
}, scheduleItems?: Array<{
    moduleNo?: string;
    periods?: number | string;
}>, totalLectureHours?: number, totalModulesCount?: number): number;
export declare function getProgrammesForDepartment(dept?: string): ProgrammeCode[];
export declare function getDepartmentForProgramme(code?: string): string;
/**
 * Check whether an academic programme is Postgraduate (PG)
 * - TCE PG Engineering / M.E. programmes start with 'P' (PA, PB, PC, PD, etc.)
 * - Computer Applications MCA (CA) is a Postgraduate degree
 */
export declare function isPgProgramme(code?: string): boolean;
/**
 * Check whether a course belongs to a Postgraduate (PG) programme
 * Uses programmeCode, courseCode (e.g. 26PACD0 -> PA), or degree indicators
 */
export declare function isPgCourse(course?: {
    programmeCode?: string;
    courseCode?: string;
    degree?: string;
} | null): boolean;
export interface CategoryCode {
    code: string;
    name: string;
    defaultAbbr: string;
    allowedTypes: ('THEORY' | 'PRACTICAL' | 'TCP' | 'BAJAJ')[];
}
export declare const CATEGORY_CODES: CategoryCode[];
export interface CourseCategoryTable3 {
    name: string;
    codes: string[];
    defaultAbbr: CategoryAbbreviation;
}
export declare const COURSE_CATEGORIES_TABLE_3: CourseCategoryTable3[];
export declare const AMCS_CATEGORY_CODES: CategoryCode[];
export declare const AMCS_CATEGORIES_TABLE_3: CourseCategoryTable3[];
export declare function isAmcsCourse(course?: {
    department?: string;
    programmeCode?: string;
    courseCode?: string;
} | null): boolean;
export declare function isItBasedCourse(course?: {
    department?: string;
    programmeCode?: string;
    courseCode?: string;
} | null): boolean;
export declare function getCategoriesTableForCourse(course?: {
    department?: string;
    programmeCode?: string;
    courseCode?: string;
} | null): CourseCategoryTable3[];
export declare function getCategoryCodesForCourse(course?: {
    department?: string;
    programmeCode?: string;
    courseCode?: string;
} | null): CategoryCode[];
export declare function resolveCategoryAbbr(categoryLetter?: string, currentAbbr?: string, course?: {
    department?: string;
    programmeCode?: string;
    courseCode?: string;
} | null): string;
/**
 * Split subtopic strings by commas, semicolons, newlines, en/em dashes, bullets, or dashes.
 * When preserveHyphenatedWords is true (AMCS department), bare hyphens inside words like
 * "Z-Transforms" are preserved while space-separated dashes ("Topic A - Topic B") still split.
 */
export declare function splitSubtopics(raw: string | string[], preserveHyphenatedWords?: boolean): string[];
export declare function isMechanicalCourse(course?: {
    department?: string;
    programmeCode?: string;
    courseCode?: string;
} | null): boolean;
export declare function formatAssessmentNoteText(note?: string): string;
export declare const CATEGORY_ABBREVIATIONS: readonly ["HSMC", "BSC", "ESC", "FC", "PCC", "PEC", "OEC", "EEC", "AC"];
export type CategoryAbbreviation = typeof CATEGORY_ABBREVIATIONS[number];
export interface CategoryOption {
    abbr: CategoryAbbreviation;
    name: string;
    fullName: string;
}
export declare const CATEGORY_OPTIONS: CategoryOption[];
export declare const TPS_VERBS: Record<number, string[]>;
export interface LabObjective {
    no: number;
    name: string;
    description: string;
    domain: 'Cognitive' | 'Psychomotor' | 'Affective';
}
export declare const LAB_OBJECTIVES: LabObjective[];
export declare const LAB_OBJECTIVES_LEGEND_TEXT = "* Laboratory Objectives: 1. Instrumentation, 2. Models, 3. Experimentation, 4. Data Analysis, 5. Design, 6. Psychomotor Skills, 7. Sensory Awareness, 8. Learn from Failure, 9. Creativity, 10. Safety, 11. Communication, 12. Teamwork, 13. Ethics & Integrity";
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
export declare const GENERAL_CO_POOL: GeneralCo[];
export interface PerformanceIndicator {
    piNumber: string;
    descriptor: string;
    tpsLevel: number;
}
export declare const PERFORMANCE_INDICATORS: PerformanceIndicator[];
export interface SdgInfo {
    no: number;
    name: string;
    description: string;
}
export declare const SDG_LIST: SdgInfo[];
export interface DomainSdgMap {
    domain: string;
    suggestedSdgs: number[];
    rationale: string;
}
export declare const DOMAIN_TO_SDG_MAP: DomainSdgMap[];
export interface TcpWeightageRow {
    ltp: string;
    credits: number;
    teType: 'TCP-T' | 'TCP-P';
    caTheoryPercent: number;
    caPracticalPercent: number;
    eseTheoryPercent: number;
    esePracticalPercent: number;
}
export declare function getDisplayTeType(teType?: string): 'TCP-T' | 'TCP-P';
export declare const TCP_WEIGHTAGE_TABLE: TcpWeightageRow[];
export interface CourseCategoryWeightage {
    category: string;
    continuousAssessmentPercent: number;
    endSemesterExaminationPercent: number;
}
export declare const REGULATION_ASSESSMENT_SUMMARY: CourseCategoryWeightage[];
export declare const LAB_ASSESSMENT_SPLITS: Record<number, {
    preLab: number;
    inLab: number;
    postLab: number;
    total: number;
}>;
export declare const LAB_ACTIVITY_CHIPS: {
    preLab: string[];
    inLab: string[];
    postLab: string[];
};
export declare const SCHWAB_HERRON_LEVELS: {
    level: number;
    problem: string;
    waysMeans: string;
    answers: string;
    description: string;
}[];
export declare const DEFAULT_CONFIG_SETTINGS: {
    regulationYear: number;
    regulationCode: string;
    bosDate: string;
    acmText: string;
    acmDate: string;
    acmMeetingName: string;
    coShareTolerance: number;
    allowTps1: boolean;
    assessmentComponentWeights: {
        cat1: number;
        assignment1: number;
        cat2: number;
        assignment2: number;
        terminal: number;
    };
    labCoRanges: {
        cognitiveMin: number;
        cognitiveMax: number;
        affectiveMin: number;
        affectiveMax: number;
        psychomotorMin: number;
        psychomotorMax: number;
        totalMin: number;
        totalMax: number;
    };
};
export declare const BOS_DEPARTMENTS: string[];
export declare const DEFAULT_BOS_COORDINATORS_BY_DEPT: Record<string, string[]>;
//# sourceMappingURL=constants.d.ts.map