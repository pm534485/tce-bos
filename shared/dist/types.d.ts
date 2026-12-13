import { CategoryAbbreviation } from './constants.js';
export type CourseType = 'THEORY' | 'PRACTICAL' | 'TCP' | 'AUDIT' | 'BAJAJ';
export type CourseStatus = 'DRAFT' | 'SUBMITTED' | 'RETURNED' | 'APPROVED' | 'FINALIZED';
export type UserRole = 'FACULTY' | 'HOD' | 'BOS_COORDINATOR' | 'ADMIN';
export interface User {
    id: string;
    name: string;
    email: string;
    role: UserRole;
    department: string;
    designation: string;
    programmeAccess: string[];
    avatar?: string;
    authProvider?: 'local' | 'google';
}
export interface Prerequisite {
    courseCode: string;
    courseName: string;
}
export interface CourseOutcome {
    coNo: string;
    statement: string;
    tpsLevel: number;
    pi: string;
    weightage?: number;
    objectiveNo?: number;
    objectiveName?: string;
    domain?: 'Cognitive' | 'Psychomotor' | 'Affective';
    generalCoRef?: string;
    sdgNo: number | 'NC' | string;
    sdgLevel: number;
    expectedProficiency?: number;
    expectedAttainment?: number;
    questionLevelSplit?: {
        ownLevelPercent: number;
        lowerLevelPercent: number;
    };
}
export interface BajajAssessmentRow {
    coNo: string;
    theoryMarks?: Record<number, number>;
    practicalMarks?: Record<number, number>;
    terminalMarks?: Record<number, number>;
}
export interface BajajAssessmentPattern {
    catName?: string;
    theoryTpsLevels: number[];
    practicalTpsLevels: number[];
    terminalTpsLevels: number[];
    rows: BajajAssessmentRow[];
}
export interface AssessmentMatrixCell {
    coNo: string;
    cat1?: number;
    assignment1?: number;
    cat2?: number;
    assignment2?: number;
    terminalExam?: number;
    theoryCat1?: number;
    theoryCat2?: number;
    practicalCa?: number;
    practicalModel?: number;
    tcpTerminal?: number;
}
export interface PoPsoMappingRow {
    coNo: string;
    po1?: string;
    po2?: string;
    po3?: string;
    po4?: string;
    po5?: string;
    po6?: string;
    po7?: string;
    po8?: string;
    po9?: string;
    po10?: string;
    po11?: string;
    po12?: string;
    pso1?: string;
    pso2?: string;
    pso3?: string;
}
export interface CognitiveAssessmentRow {
    level: 'Remember' | 'Understand' | 'Apply' | 'Analyze' | 'Evaluate' | 'Create';
    cat1: number;
    cat2: number;
    cat3: number;
    terminalExam: number;
}
export interface CourseOutcomeQuestions {
    coNo: string;
    questions: string[];
}
export interface LectureScheduleItem {
    moduleNo: string;
    topic: string;
    periods?: number | string;
    coMapping?: string[] | string;
    source?: 'auto' | 'manual';
    isEdited?: boolean;
    originalTopic?: string;
}
export interface SyllabusModule {
    moduleNo: number;
    mainTopic: string;
    subtopics: string[];
    periods?: number;
    coMapping?: string[];
}
export interface LearningResource {
    type: 'TEXT' | 'REFERENCE' | 'WEB';
    authors: string;
    title: string;
    publisher?: string;
    edition?: string;
    year: number | string;
    chapters?: string;
    url?: string;
    caseStudy?: string;
}
export interface SdgActivity {
    sdgNo: number;
    activity: string;
    linkedModuleNo?: number;
    deliverable: string;
}
export interface LabExperiment {
    slNo: number;
    name: string;
    hours?: number;
    level: 1 | 2 | 3;
    objectiveNos: number[];
    coNos: string[];
}
export interface LabCoursePlanItem {
    experimentNo: number;
    name: string;
    preLabActivity: string;
    inLabActivity: string;
    postLabActivity: string;
    level: 1 | 2 | 3;
    preMarks: number;
    inMarks: number;
    postMarks: number;
}
export interface CourseDesigner {
    salutation?: string;
    name: string;
    designation: string;
    department: string;
    company?: string;
    email: string;
}
export interface ReviewComment {
    id: string;
    userId: string;
    userName: string;
    userRole: UserRole;
    section: string;
    comment: string;
    createdAt: string;
    resolved?: boolean;
}
export interface Course {
    _id?: string;
    id?: string;
    courseType: CourseType;
    regulationYear: number;
    regulationCode: string;
    programmeCode: string;
    categoryLetter: string;
    uniqueLetter: string;
    version: number;
    courseCode: string;
    courseName: string;
    courseSubtitle?: string;
    categoryAbbr: CategoryAbbreviation;
    semester?: number;
    semesterOrder?: number;
    semesterType?: 'ODD' | 'EVEN';
    L: number;
    T: number;
    P: number;
    credits: number;
    teExamType?: 'TCP-T' | 'TCP-P' | '100% Theory' | '100% Practical' | string;
    preamble: string;
    isAdvanced?: boolean;
    prerequisites: Prerequisite[] | 'Nil' | string;
    courseOutcomes: CourseOutcome[];
    assessmentMatrix: AssessmentMatrixCell[];
    assessmentNote?: string;
    modules: SyllabusModule[];
    textBooks: LearningResource[];
    referenceBooks: LearningResource[];
    webResources: LearningResource[];
    webLinks?: LearningResource[];
    sdgActivities: SdgActivity[];
    experiments?: LabExperiment[];
    coursePlan?: LabCoursePlanItem[];
    poPsoMapping?: PoPsoMappingRow[];
    bajajAssessmentPattern?: BajajAssessmentPattern;
    cognitiveAssessmentPattern?: CognitiveAssessmentRow[];
    courseAssessmentQuestions?: CourseOutcomeQuestions[];
    lectureScheduleItems?: LectureScheduleItem[];
    designers: CourseDesigner[];
    status: CourseStatus;
    createdBy: string;
    department: string;
    comments: ReviewComment[];
    revisionOf?: string;
    history?: Array<{
        version: number;
        updatedBy: string;
        updatedAt: string;
        changesSummary: string;
    }>;
    bosMeetingDate?: string;
    academicCouncilDate?: string;
    editingLock?: {
        userId?: string;
        userName?: string;
        userEmail?: string;
        lockedAt?: string;
        expiresAt?: string;
    };
    createdAt?: string;
    updatedAt?: string;
}
export interface ValidationRuleResult {
    id: string;
    field: string;
    severity: 'error' | 'warning';
    message: string;
    fixHint: string;
}
export interface CourseValidationReport {
    isValid: boolean;
    hasWarnings: boolean;
    errors: ValidationRuleResult[];
    warnings: ValidationRuleResult[];
    checklist: Array<{
        id: number;
        title: string;
        passed: boolean;
        reason?: string;
    }>;
}
//# sourceMappingURL=types.d.ts.map