import { describe, it, expect } from 'vitest';
import {
  validateCourseName,
  validateCourseCode,
  computeCourseCode,
  validateLtpCredits,
  computeCredits,
  validatePreamble,
  validateCourseOutcomes,
  validateAssessmentPattern,
  validateSyllabusModules,
  validateExperimentsAndPlan,
  validateLectureSchedule,
  validateLearningResources,
  validateSdgAlignment,
  validatePrerequisitesAndDesigners,
  evaluateTheoryChecklist,
  validateCourse,
  suggestCoWeightages,
} from './validation.js';
import { Course, CourseOutcome, SyllabusModule, LearningResource, SdgActivity } from './types.js';
import { getDisplayTeType, PERFORMANCE_INDICATORS, isPgProgramme, isPgCourse, formatDesignerDepartment } from './constants.js';
import { getDepartmentPerformanceIndicators } from './departmentPerformanceIndicators.js';

describe('B1: Course Name Validation', () => {
  it('should accept valid alphanumeric Title Case name <= 60 chars', () => {
    const res = validateCourseName('Data Structures and Applications', 'THEORY');
    expect(res.filter(r => r.severity === 'error')).toHaveLength(0);
  });

  it('should accept course name containing comma like Probability, Statistics and Optimization', () => {
    const res = validateCourseName('Probability, Statistics and Optimization', 'THEORY');
    expect(res.filter(r => r.severity === 'error')).toHaveLength(0);
  });

  it('should reject special characters like hyphens, ampersands, slashes', () => {
    const res = validateCourseName('Data Structures & Algorithms - Part 1', 'THEORY');
    const errors = res.filter(r => r.severity === 'error');
    expect(errors.some(e => e.id === 'B1_SPECIAL_CHARS')).toBe(true);
  });

  it('should reject names longer than 60 characters', () => {
    const longName = 'Advanced Artificial Intelligence And Machine Learning For Intelligent Robotics Systems';
    const res = validateCourseName(longName, 'THEORY');
    expect(res.some(e => e.id === 'B1_MAX_LENGTH')).toBe(true);
  });

  it('should reject standalone word "Lab" and require "Laboratory"', () => {
    const res = validateCourseName('Microprocessor Lab', 'PRACTICAL');
    expect(res.some(e => e.id === 'B1_LAB_FORBIDDEN')).toBe(true);
  });

  it('should require practical course name to end with "Laboratory"', () => {
    const res = validateCourseName('Microprocessor Practical Work', 'PRACTICAL');
    expect(res.some(e => e.id === 'B1_PRACTICAL_SUFFIX')).toBe(true);
  });

  it('should accept practical course ending with "Laboratory"', () => {
    const res = validateCourseName('AC Machines Laboratory', 'PRACTICAL');
    expect(res.filter(r => r.severity === 'error')).toHaveLength(0);
  });

  it('should warn on redundant "Introduction to"', () => {
    const res = validateCourseName('Introduction to Data Structures', 'THEORY');
    expect(res.some(w => w.id === 'B1_REDUNDANT_INTRO' && w.severity === 'warning')).toBe(true);
  });

  it('should warn on all-caps acronyms like DSP or VLSI', () => {
    const res = validateCourseName('Advanced DSP Systems', 'THEORY');
    expect(res.some(w => w.id === 'B1_ACRONYMS' && w.severity === 'warning')).toBe(true);
  });
});

describe('B2: Course Code Validation (RR AA C U V)', () => {
  it('should compose course code correctly', () => {
    const code = computeCourseCode({
      regulationCode: '26',
      programmeCode: 'EE',
      categoryLetter: 'C',
      uniqueLetter: 'A',
      version: 0,
    });
    expect(code).toBe('26EECA0');
  });

  it('should validate valid course code components', () => {
    const res = validateCourseCode({
      regulationCode: '26',
      programmeCode: 'CA',
      categoryLetter: 'C',
      uniqueLetter: 'A',
      version: 0,
    });
    expect(res.filter(r => r.severity === 'error')).toHaveLength(0);
  });

  it('should accept EL (ECE VLSI) as a valid programme code', () => {
    const res = validateCourseCode({
      regulationCode: '26',
      programmeCode: 'EL',
      categoryLetter: 'C',
      uniqueLetter: 'A',
      version: 0,
    });
    expect(res.filter(r => r.severity === 'error')).toHaveLength(0);
  });

  it('should reject invalid regulation code (not 2 digits)', () => {
    const res = validateCourseCode({
      regulationCode: '2026',
      programmeCode: 'CA',
      categoryLetter: 'C',
      uniqueLetter: 'A',
      version: 0,
    });
    expect(res.some(e => e.id === 'B2_REGULATION_CODE')).toBe(true);
  });

  it('should reject invalid programme code', () => {
    const res = validateCourseCode({
      regulationCode: '26',
      programmeCode: 'ZZ',
      categoryLetter: 'C',
      uniqueLetter: 'A',
      version: 0,
    });
    expect(res.some(e => e.id === 'B2_PROGRAMME_CODE')).toBe(true);
  });

  it('should reject unique letter I and O', () => {
    const resI = validateCourseCode({
      regulationCode: '26',
      programmeCode: 'CA',
      categoryLetter: 'C',
      uniqueLetter: 'I',
      version: 0,
    });
    expect(resI.some(e => e.id === 'B2_UNIQUE_LETTER')).toBe(true);

    const resO = validateCourseCode({
      regulationCode: '26',
      programmeCode: 'CA',
      categoryLetter: 'C',
      uniqueLetter: 'O',
      version: 0,
    });
    expect(resO.some(e => e.id === 'B2_UNIQUE_LETTER')).toBe(true);
  });

  it('should reject letter "O" used as version instead of digit 0', () => {
    const res = validateCourseCode({
      regulationCode: '26',
      programmeCode: 'CA',
      categoryLetter: 'C',
      uniqueLetter: 'A',
      version: 'O',
    });
    expect(res.some(e => e.id === 'B2_VERSION_DIGIT')).toBe(true);
  });

  it('should check course code uniqueness in programme', () => {
    const res = validateCourseCode(
      {
        regulationCode: '26',
        programmeCode: 'CA',
        categoryLetter: 'C',
        uniqueLetter: 'A',
        version: 0,
      },
      ['26EECA0', '26CACA0']
    );
    expect(res.some(e => e.id === 'B2_UNIQUE_CONFLICT')).toBe(true);
  });
});

describe('B3: Category, L-T-P, Credits Validation', () => {
  it('should compute credits according to formula L + T + P/2', () => {
    expect(computeCredits(3, 1, 0)).toBe(4);
    expect(computeCredits(2, 1, 0)).toBe(3);
    expect(computeCredits(1, 0, 2)).toBe(2);
    expect(computeCredits(1, 0, 3)).toBe(2.5);
    expect(computeCredits(2, 0, 3)).toBe(3.5);
    expect(computeCredits(1, 0, 6)).toBe(4);
    expect(computeCredits(2, 0, 6)).toBe(5);
    expect(computeCredits(3, 0, 4)).toBe(5);
    expect(computeCredits(0, 0, 3)).toBe(1.5);
  });

  it('should validate TCP courses with L-T-P 2-0-6 and 3-0-4 (5 credits)', () => {
    const res1 = validateLtpCredits('TCP', 'PCC', 2, 0, 6, 5);
    expect(res1.filter(e => e.severity === 'error')).toHaveLength(0);
    const res2 = validateLtpCredits('TCP', 'PCC', 3, 0, 4, 5);
    expect(res2.filter(e => e.severity === 'error')).toHaveLength(0);
  });

  it('should display TCP-T for theory options and TCP-P for practical options', () => {
    expect(getDisplayTeType('TCP-T')).toBe('TCP-T');
    expect(getDisplayTeType('100% Theory')).toBe('TCP-T');
    expect(getDisplayTeType('Theory Examination 50%')).toBe('TCP-T');
    expect(getDisplayTeType('TCP-P')).toBe('TCP-P');
    expect(getDisplayTeType('100% Practical')).toBe('TCP-P');
    expect(getDisplayTeType('Practical Examination 50%')).toBe('TCP-P');
    expect(getDisplayTeType(undefined)).toBe('TCP-T');
  });

  it('should reject negative L, T, or P', () => {
    const res = validateLtpCredits('THEORY', 'PCC', -1, 0, 0, 0);
    expect(res.some(e => e.id === 'B3_NEGATIVE_LTP')).toBe(true);
  });

  it('should reject Practical courses with L > 0 or T > 0', () => {
    const res = validateLtpCredits('PRACTICAL', 'PCC', 1, 0, 3, 2.5);
    expect(res.some(e => e.id === 'B3_PRACTICAL_LT_ZERO')).toBe(true);
  });

  it('should reject credit mismatch with LTP values', () => {
    const res = validateLtpCredits('THEORY', 'PCC', 3, 1, 0, 3.5);
    expect(res.some(e => e.id === 'B3_CREDIT_MISMATCH')).toBe(true);
  });
});

describe('B4: Preamble Validation', () => {
  const compliantPreamble =
    'Wireless Communication addresses the principles and design of modern radio communication systems, encompassing modulation techniques, channel modelling, diversity schemes, and multiple access technologies. The course bridges fundamental signal processing theory with contemporary wireless standards such as 5G and Wi-Fi, equipping students to analyse and evaluate real-world system performance. It lays the foundation for advanced specialisations in telecommunications and embedded IoT systems.';

  it('should accept valid single-paragraph preamble regardless of word count', () => {
    const res = validatePreamble(compliantPreamble);
    expect(res.filter(r => r.severity === 'error')).toHaveLength(0);

    const shortText = 'This is a short preamble about computer science principles and software development fundamentals.';
    const shortRes = validatePreamble(shortText);
    expect(shortRes.filter(r => r.severity === 'error')).toHaveLength(0);
  });

  it('should reject preamble exceeding 90 words', () => {
    const longPreamble = new Array(95).fill('word').join(' ');
    const res = validatePreamble(longPreamble);
    expect(res.some(e => e.id === 'B4_MAX_WORDS')).toBe(true);
  });

  it('should reject multiple paragraphs in preamble', () => {
    const multiPara = `${compliantPreamble}\n\nSecond paragraph should not be present here.`;
    const res = validatePreamble(multiPara);
    expect(res.some(e => e.id === 'B4_SINGLE_PARAGRAPH')).toBe(true);
  });

  it('should warn on generic cliché phrases', () => {
    const clicheText =
      'This course covers important topics in data structures and algorithm design. Students will learn about trees, graphs, sorting methods, complexity analysis, and modern hashing techniques. The course also bridges fundamental algorithmic concepts with contemporary industry practices, equipping students to analyse and evaluate real-world system performance across distributed computing platforms and scalable database management systems.';
    const res = validatePreamble(clicheText);
    expect(res.some(w => w.id === 'B4_CLICHE_PHRASE' && w.severity === 'warning')).toBe(true);
  });
});

describe('B5: Course Outcomes Validation', () => {
  const validTheoryCos: CourseOutcome[] = [
    { coNo: 'CO1', statement: 'Explain the fundamentals of linear and non-linear data structures with space complexity.', tpsLevel: 2, pi: '2.1.1', weightage: 12, sdgNo: 4, sdgLevel: 2 },
    { coNo: 'CO2', statement: 'Describe tree balancing operations and priority queue mechanisms.', tpsLevel: 2, pi: '12.1.1', weightage: 12, sdgNo: 4, sdgLevel: 2 },
    { coNo: 'CO3', statement: 'Solve sorting and searching problems using balanced search trees and hashing.', tpsLevel: 3, pi: '1.1.1', weightage: 18, sdgNo: 9, sdgLevel: 3 },
    { coNo: 'CO4', statement: 'Compute asymptotic performance bounds for multiway tree traversals and graph algorithms.', tpsLevel: 3, pi: '1.2.1', weightage: 18, sdgNo: 9, sdgLevel: 3 },
    { coNo: 'CO5', statement: 'Analyse collision resolution strategies and disjoint set union algorithms for efficiency.', tpsLevel: 4, pi: '2.2.1', weightage: 20, sdgNo: 9, sdgLevel: 4 },
    { coNo: 'CO6', statement: 'Evaluate trade-offs between memory footprint and execution latency in enterprise data structures.', tpsLevel: 5, pi: '3.3.1', weightage: 20, sdgNo: 9, sdgLevel: 4 },
  ];

  it('should accept 6 valid theory COs with >=70% TPS>=3 and proper weightage sum', () => {
    const res = validateCourseOutcomes(validTheoryCos, 'THEORY');
    expect(res.filter(r => r.severity === 'error')).toHaveLength(0);
  });

  it('should reject CO count less than 6 or greater than 8', () => {
    const tooFew = validTheoryCos.slice(0, 5);
    const res = validateCourseOutcomes(tooFew, 'THEORY');
    expect(res.some(e => e.id === 'B5_COUNT_RANGE')).toBe(true);
  });

  it('should reject TPS 1 by default', () => {
    const cosWithTps1 = [...validTheoryCos];
    cosWithTps1[0] = { ...cosWithTps1[0], tpsLevel: 1 };
    const res = validateCourseOutcomes(cosWithTps1, 'THEORY');
    expect(res.some(e => e.id.includes('B5_CO_TPS1_DISALLOWED'))).toBe(true);
  });

  it('should reject CO when first verb does not match TPS level', () => {
    const cosMismatchedVerb = [...validTheoryCos];
    // "Explain" is TPS 2, but level set to 4
    cosMismatchedVerb[4] = { ...cosMismatchedVerb[4], statement: 'Explain collision resolution strategies in hash tables.', tpsLevel: 4 };
    const res = validateCourseOutcomes(cosMismatchedVerb, 'THEORY');
    expect(res.some(e => e.id.includes('B5_CO_VERB_MISMATCH'))).toBe(true);
  });

  it('should reject CO when TPS does not match PI TPS level', () => {
    const cosMismatchedPi = [...validTheoryCos];
    // PI 1.1.1 is TPS 3, set to TPS 2
    cosMismatchedPi[0] = { ...cosMismatchedPi[0], tpsLevel: 2, pi: '1.1.1' };
    const res = validateCourseOutcomes(cosMismatchedPi, 'THEORY');
    expect(res.some(e => e.id.includes('B5_CO_PI_TPS_MISMATCH'))).toBe(true);
  });

  it('should reject when less than 70% of COs are TPS >= 3', () => {
    const cosLowTps: CourseOutcome[] = [
      { coNo: 'CO1', statement: 'Explain concept one.', tpsLevel: 2, pi: '2.1.1', weightage: 16, sdgNo: 'NC', sdgLevel: 0 },
      { coNo: 'CO2', statement: 'Describe concept two.', tpsLevel: 2, pi: '2.1.1', weightage: 16, sdgNo: 'NC', sdgLevel: 0 },
      { coNo: 'CO3', statement: 'Classify concept three.', tpsLevel: 2, pi: '2.1.1', weightage: 16, sdgNo: 'NC', sdgLevel: 0 },
      { coNo: 'CO4', statement: 'Interpret concept four.', tpsLevel: 2, pi: '2.1.1', weightage: 16, sdgNo: 'NC', sdgLevel: 0 },
      { coNo: 'CO5', statement: 'Solve problem five.', tpsLevel: 3, pi: '1.1.1', weightage: 18, sdgNo: 'NC', sdgLevel: 0 },
      { coNo: 'CO6', statement: 'Compute result six.', tpsLevel: 3, pi: '1.2.1', weightage: 18, sdgNo: 'NC', sdgLevel: 0 },
    ];
    const res = validateCourseOutcomes(cosLowTps, 'THEORY');
    expect(res.some(e => e.id === 'B5_TPS_70_PERCENT')).toBe(true);
  });

  it('should accept multiple SDGs and multiple PIs in a Course Outcome', () => {
    const cosMulti: CourseOutcome[] = validTheoryCos.map((c, i) =>
      i === 0 ? { ...c, pi: '2.1.1, 12.1.1', sdgNo: '4, 9', sdgLevel: 3 } : c
    );
    const res = validateCourseOutcomes(cosMulti, 'THEORY');
    expect(res.filter(r => r.severity === 'error')).toHaveLength(0);
  });

  it('should reject when CO weightage does not sum to 100', () => {
    const cosBadWeightSum = validTheoryCos.map((c, i) => i === 0 ? { ...c, weightage: 10 } : c);
    const res = validateCourseOutcomes(cosBadWeightSum, 'THEORY');
    expect(res.some(e => e.id === 'B5_WEIGHTAGE_SUM')).toBe(true);
  });

  it('should allow equal CO weightages as long as total sums to 100%', () => {
    const cosEqualWeights = validTheoryCos.map((c, idx) => ({ ...c, weightage: idx < 4 ? 17 : 16 }));
    const res = validateCourseOutcomes(cosEqualWeights, 'THEORY');
    expect(res.some(e => e.id === 'B5_WEIGHTAGE_ALL_EQUAL' || e.id === 'B5_WEIGHTAGE_SUM')).toBe(false);
  });

  it('should suggest valid proportional CO weightages summing to 100 within 5% to 25%', () => {
    const suggested = suggestCoWeightages(validTheoryCos);
    expect(suggested).toHaveLength(validTheoryCos.length);
    const sum = suggested.reduce((a, b) => a + b, 0);
    expect(sum).toBe(100);
    expect(suggested.every(w => w >= 5 && w <= 25)).toBe(true);
    expect(new Set(suggested).size).toBeGreaterThan(1);
  });

  it('should reject when TPS 2 (Understand) is selected more than twice', () => {
    const cosThreeTps2 = [
      ...validTheoryCos.slice(0, 2),
      { ...validTheoryCos[2], tpsLevel: 2, statement: 'Interpret sorting and searching methods.' },
      ...validTheoryCos.slice(3),
    ];
    const res = validateCourseOutcomes(cosThreeTps2, 'THEORY');
    expect(res.some(e => e.id === 'B5_TPS2_MAX_LIMIT')).toBe(true);
  });

  it('should allow any individual CO weightage values as long as total sums to 100%', () => {
    const cosCustomWeights = validTheoryCos.map((c, i) =>
      i === 0 ? { ...c, weightage: 4 } : i === 1 ? { ...c, weightage: 36 } : { ...c, weightage: 15 }
    );
    const res = validateCourseOutcomes(cosCustomWeights, 'THEORY');
    expect(res.some(e => e.id.includes('B5_WEIGHTAGE_RANGE') || e.id === 'B5_WEIGHTAGE_SUM')).toBe(false);
  });

  it('should validate Practical CO domain requirements (Cognitive 2-4, Affective 2-3, Psychomotor 2-3)', () => {
    const labCos: CourseOutcome[] = [
      { coNo: 'CO1', statement: 'Operate instruments properly.', tpsLevel: 3, pi: '5.2.1', domain: 'Cognitive', objectiveNo: 1, sdgNo: 'NC', sdgLevel: 0 },
      { coNo: 'CO2', statement: 'Analyse experimental data.', tpsLevel: 4, pi: '4.3.1', domain: 'Cognitive', objectiveNo: 4, sdgNo: 'NC', sdgLevel: 0 },
      { coNo: 'CO3', statement: 'Apply safety protocols.', tpsLevel: 3, pi: '6.4.1', domain: 'Affective', objectiveNo: 10, sdgNo: 'NC', sdgLevel: 0 },
      { coNo: 'CO4', statement: 'Demonstrate ethical responsibility.', tpsLevel: 3, pi: '7.2.1', domain: 'Affective', objectiveNo: 13, sdgNo: 'NC', sdgLevel: 0 },
      { coNo: 'CO5', statement: 'Operate laboratory instruments with precision.', tpsLevel: 3, pi: '5.2.1', domain: 'Psychomotor', objectiveNo: 6, sdgNo: 'NC', sdgLevel: 0 },
      { coNo: 'CO6', statement: 'Apply sensory judgment.', tpsLevel: 3, pi: '4.1.1', domain: 'Psychomotor', objectiveNo: 7, sdgNo: 'NC', sdgLevel: 0 },
    ];
    const res = validateCourseOutcomes(labCos, 'PRACTICAL');
    expect(res.filter(r => r.severity === 'error')).toHaveLength(0);
  });

  it('should require at least 2 COs addressing PO6 to PO11 in TCP courses', () => {
    const tcpCosNoPo6_11: CourseOutcome[] = validTheoryCos.map(c => ({ ...c, pi: '1.1.1' }));
    const res = validateCourseOutcomes(tcpCosNoPo6_11, 'TCP');
    expect(res.some(e => e.id === 'B5_TCP_PO6_11')).toBe(true);
  });

  it('should validate credit-based CO counts for practical and theory courses', () => {
    const labCos3: CourseOutcome[] = [
      { coNo: 'CO1', statement: 'Demonstrate fundamental laboratory safety protocols.', tpsLevel: 3, pi: 'custom-pi-1', domain: 'Affective', objectiveNo: 1, sdgNo: 'NC', sdgLevel: 0 },
      { coNo: 'CO2', statement: 'Apply experimental measurement techniques.', tpsLevel: 3, pi: 'custom-pi-2', domain: 'Cognitive', objectiveNo: 3, sdgNo: 'NC', sdgLevel: 0 },
      { coNo: 'CO3', statement: 'Operate precision measurement instruments accurately.', tpsLevel: 3, pi: 'custom-pi-3', domain: 'Psychomotor', objectiveNo: 6, sdgNo: 'NC', sdgLevel: 0 },
    ];
    // 1-credit practical with 3 COs -> passes with 0 errors
    const res1Credit = validateCourseOutcomes(labCos3, 'PRACTICAL', false, 1);
    expect(res1Credit.filter(r => r.severity === 'error')).toHaveLength(0);

    // 2-credit practical with 3 COs -> requires minimum 4
    const res2CreditFail = validateCourseOutcomes(labCos3, 'PRACTICAL', false, 2);
    expect(res2CreditFail.some(e => e.id === 'B5_COUNT_RANGE')).toBe(true);

    // 2-credit practical with 4 COs -> passes with 0 errors
    const labCos4: CourseOutcome[] = [
      ...labCos3,
      { coNo: 'CO4', statement: 'Compute error analysis of experimental data.', tpsLevel: 3, pi: 'custom-pi-4', domain: 'Cognitive', objectiveNo: 4, sdgNo: 'NC', sdgLevel: 0 },
    ];
    const res2CreditPass = validateCourseOutcomes(labCos4, 'PRACTICAL', false, 2);
    expect(res2CreditPass.filter(r => r.severity === 'error')).toHaveLength(0);

    // 3-credit theory with 6 COs -> passes
    const res3CreditTheory = validateCourseOutcomes(validTheoryCos, 'THEORY', false, 3);
    expect(res3CreditTheory.filter(r => r.severity === 'error')).toHaveLength(0);
  });
});

describe('B6: Assessment Pattern Validation', () => {
  const dummyCos: CourseOutcome[] = [
    { coNo: 'CO1', statement: 'Explain one', tpsLevel: 2, pi: '2.1.1', weightage: 12, sdgNo: 'NC', sdgLevel: 0 },
    { coNo: 'CO2', statement: 'Describe two', tpsLevel: 2, pi: '12.1.1', weightage: 12, sdgNo: 'NC', sdgLevel: 0 },
    { coNo: 'CO3', statement: 'Solve three', tpsLevel: 3, pi: '1.1.1', weightage: 18, sdgNo: 'NC', sdgLevel: 0 },
    { coNo: 'CO4', statement: 'Compute four', tpsLevel: 3, pi: '1.2.1', weightage: 18, sdgNo: 'NC', sdgLevel: 0 },
    { coNo: 'CO5', statement: 'Analyse five', tpsLevel: 4, pi: '2.2.1', weightage: 20, sdgNo: 'NC', sdgLevel: 0 },
    { coNo: 'CO6', statement: 'Evaluate six', tpsLevel: 5, pi: '3.3.1', weightage: 20, sdgNo: 'NC', sdgLevel: 0 },
  ];

  const validMatrix = [
    { coNo: 'CO1', cat1: 30, assignment1: 20, cat2: 0, assignment2: 0, terminalExam: 10 },
    { coNo: 'CO2', cat1: 30, assignment1: 20, cat2: 0, assignment2: 0, terminalExam: 10 },
    { coNo: 'CO3', cat1: 40, assignment1: 30, cat2: 10, assignment2: 10, terminalExam: 15 },
    { coNo: 'CO4', cat1: 0, assignment1: 30, cat2: 30, assignment2: 20, terminalExam: 20 },
    { coNo: 'CO5', cat1: 0, assignment1: 0, cat2: 30, assignment2: 35, terminalExam: 20 },
    { coNo: 'CO6', cat1: 0, assignment1: 0, cat2: 30, assignment2: 35, terminalExam: 25 },
  ];

  it('should accept valid assessment matrix where columns sum to 100', () => {
    const res = validateAssessmentPattern('THEORY', dummyCos, validMatrix);
    expect(res.filter(r => r.severity === 'error')).toHaveLength(0);
  });

  it('should reject matrix when any column does not sum to 100', () => {
    const badMatrix = validMatrix.map((r, i) => i === 0 ? { ...r, cat1: 50 } : r);
    const res = validateAssessmentPattern('THEORY', dummyCos, badMatrix);
    expect(res.some(e => e.id === 'B6_COL_SUM_cat1')).toBe(true);
  });

  it('should reject when a CO is missing from all assessment components', () => {
    const missingCoMatrix = validMatrix.map((r, i) => i === 0 ? { coNo: 'CO1', cat1: 0, assignment1: 0, cat2: 0, assignment2: 0, terminalExam: 0 } : r);
    const res = validateAssessmentPattern('THEORY', dummyCos, missingCoMatrix);
    expect(res.some(e => e.id === 'B6_CO_MISSING_CO1')).toBe(true);
  });

  it('should accept valid 1-credit industry supported course assessment matrix with 1 CAT and 1 Terminal', () => {
    const oneCreditMatrix: AssessmentMatrixCell[] = [
      { coNo: 'CO1', cat1: 50, terminalExam: 50 },
      { coNo: 'CO2', cat1: 50, terminalExam: 50 },
    ];
    const cos2 = dummyCos.slice(0, 2);
    const res = validateAssessmentPattern('THEORY', cos2, oneCreditMatrix, 3, undefined, undefined, 1, '1');
    expect(res.filter(r => r.severity === 'error')).toHaveLength(0);
  });

  it('should reject 1-credit industry course assessment when CAT or Terminal does not sum to 100', () => {
    const badOneCreditMatrix: AssessmentMatrixCell[] = [
      { coNo: 'CO1', cat1: 40, terminalExam: 50 },
      { coNo: 'CO2', cat1: 50, terminalExam: 50 },
    ];
    const cos2 = dummyCos.slice(0, 2);
    const res = validateAssessmentPattern('THEORY', cos2, badOneCreditMatrix, 3, undefined, undefined, 1, '1');
    expect(res.some(e => e.id === 'B6_COL_SUM_cat1')).toBe(true);
  });

  it('should validate question level split (70-100% own TPS, 0-30% lower)', () => {
    const cosWithSplit: CourseOutcome[] = [
      {
        ...dummyCos[0],
        questionLevelSplit: { ownLevelPercent: 60, lowerLevelPercent: 40 },
      },
    ];
    const res = validateAssessmentPattern('THEORY', cosWithSplit, validMatrix);
    expect(res.some(e => e.id.includes('B6_TPS_SPLIT_OWN'))).toBe(true);
    expect(res.some(e => e.id.includes('B6_TPS_SPLIT_LOWER'))).toBe(true);
  });

  describe('B6: Practical Course Assessment Pattern Validation', () => {
    const labCos: CourseOutcome[] = [
      { coNo: 'CO1', statement: 'Cog 1', tpsLevel: 3, pi: '1.1.1', domain: 'Cognitive', sdgNo: 'NC', sdgLevel: 0 },
      { coNo: 'CO2', statement: 'Cog 2', tpsLevel: 4, pi: '1.1.1', domain: 'Cognitive', sdgNo: 'NC', sdgLevel: 0 },
      { coNo: 'CO3', statement: 'Aff 1', tpsLevel: 3, pi: '8.1.1', domain: 'Affective', sdgNo: 'NC', sdgLevel: 0 },
      { coNo: 'CO4', statement: 'Aff 2', tpsLevel: 3, pi: '8.1.1', domain: 'Affective', sdgNo: 'NC', sdgLevel: 0 },
      { coNo: 'CO5', statement: 'Psy 1', tpsLevel: 3, pi: '6.1.1', domain: 'Psychomotor', sdgNo: 'NC', sdgLevel: 0 },
      { coNo: 'CO6', statement: 'Psy 2', tpsLevel: 3, pi: '6.1.1', domain: 'Psychomotor', sdgNo: 'NC', sdgLevel: 0 },
    ];

    it('should validate 60% Cognitive, 20% Affective, 20% Psychomotor across all 3 practical columns', () => {
      const validMatrix = [
        { coNo: 'CO1', practicalCa: 30, practicalModel: 30, terminalExam: 30 },
        { coNo: 'CO2', practicalCa: 30, practicalModel: 30, terminalExam: 30 },
        { coNo: 'CO3', practicalCa: 10, practicalModel: 10, terminalExam: 10 },
        { coNo: 'CO4', practicalCa: 10, practicalModel: 10, terminalExam: 10 },
        { coNo: 'CO5', practicalCa: 10, practicalModel: 10, terminalExam: 10 },
        { coNo: 'CO6', practicalCa: 10, practicalModel: 10, terminalExam: 10 },
      ];
      const res = validateAssessmentPattern('PRACTICAL', labCos, validMatrix);
      expect(res.filter(r => r.severity === 'error')).toHaveLength(0);
    });

    it('should flag errors when model test or terminal exam do not meet 60/20/20', () => {
      const badMatrix = [
        { coNo: 'CO1', practicalCa: 30, practicalModel: 20, terminalExam: 20 },
        { coNo: 'CO2', practicalCa: 30, practicalModel: 20, terminalExam: 20 },
        { coNo: 'CO3', practicalCa: 10, practicalModel: 15, terminalExam: 15 },
        { coNo: 'CO4', practicalCa: 10, practicalModel: 15, terminalExam: 15 },
        { coNo: 'CO5', practicalCa: 10, practicalModel: 15, terminalExam: 15 },
        { coNo: 'CO6', practicalCa: 10, practicalModel: 15, terminalExam: 15 },
      ];
      const res = validateAssessmentPattern('PRACTICAL', labCos, badMatrix);
      expect(res.some(e => e.id.includes('B6_LAB_DOMAIN_WEIGHTS_practicalModel'))).toBe(true);
      expect(res.some(e => e.id.includes('B6_LAB_DOMAIN_WEIGHTS_terminalExam'))).toBe(true);
    });
  });
});

describe('B7: Syllabus Modules Validation', () => {
  const cos: CourseOutcome[] = [
    { coNo: 'CO1', statement: 'CO 1', tpsLevel: 2, pi: '2.1.1', sdgNo: 'NC', sdgLevel: 0 },
    { coNo: 'CO2', statement: 'CO 2', tpsLevel: 3, pi: '1.1.1', sdgNo: 'NC', sdgLevel: 0 },
  ];

  const validModules: SyllabusModule[] = [
    { moduleNo: 1, mainTopic: 'Introduction to Algorithms', subtopics: ['Asymptotic notations', 'Divide and conquer'], coMapping: ['CO1'], periods: 6 },
    { moduleNo: 2, mainTopic: 'Advanced Data Structures', subtopics: ['Red-black trees', 'B-trees'], coMapping: ['CO2'], periods: 6 },
  ];

  it('should accept valid modules covering all COs', () => {
    const res = validateSyllabusModules(validModules, cos);
    expect(res.filter(r => r.severity === 'error')).toHaveLength(0);
  });

  it('should accept modules without mandatory CO mapping', () => {
    const modulesWithoutCoMapping: SyllabusModule[] = [
      { moduleNo: 1, mainTopic: 'Introduction to Algorithms', subtopics: ['Asymptotic notations', 'Divide and conquer'] },
    ];
    const res = validateSyllabusModules(modulesWithoutCoMapping, cos);
    expect(res.filter(r => r.severity === 'error')).toHaveLength(0);
  });
});

describe('B8: Lab-specific Sections Validation', () => {
  const cos: CourseOutcome[] = [
    { coNo: 'CO1', statement: 'CO 1', tpsLevel: 3, pi: '5.2.1', sdgNo: 'NC', sdgLevel: 0 },
    { coNo: 'CO2', statement: 'CO 2', tpsLevel: 4, pi: '4.3.1', sdgNo: 'NC', sdgLevel: 0 },
  ];

  const experiments = [
    { slNo: 1, name: 'Measurement of Machine Parameters', level: 1 as const, objectiveNos: [1], coNos: ['CO1'] },
    { slNo: 2, name: 'Investigation of Induction Motor Loading', level: 2 as const, objectiveNos: [4], coNos: ['CO2'] },
  ];

  const plan = [
    { experimentNo: 1, name: 'Exp 1', preLabActivity: 'Quiz', inLabActivity: 'Wiring', postLabActivity: 'Report', level: 1 as const, preMarks: 20, inMarks: 35, postMarks: 20 },
    { experimentNo: 2, name: 'Exp 2', preLabActivity: 'Quiz', inLabActivity: 'Loading', postLabActivity: 'Analysis', level: 2 as const, preMarks: 15, inMarks: 30, postMarks: 30 },
  ];

  it('should accept valid experiments and Annexure 1 plan summing to 75 marks', () => {
    const res = validateExperimentsAndPlan(experiments, plan, cos);
    expect(res.filter(r => r.severity === 'error')).toHaveLength(0);
  });

  it('should error when experiment plan marks do not sum to 75', () => {
    const badPlan = [{ ...plan[0], preMarks: 10, inMarks: 10, postMarks: 10 }];
    const res = validateExperimentsAndPlan(experiments, badPlan, cos);
    expect(res.some(e => e.id === 'B8_PLAN_MARKS_SUM_1')).toBe(true);
  });
});

describe('B9: Lecture Schedule Validation', () => {
  it('should enforce 1 credit criteria (12 to 14 hours)', () => {
    const mod12: SyllabusModule[] = [{ moduleNo: 1, mainTopic: 'M1', subtopics: ['S1'], coMapping: ['CO1'], periods: 12 }];
    expect(validateLectureSchedule('THEORY', mod12, 1).filter(r => r.severity === 'error')).toHaveLength(0);

    const mod14: SyllabusModule[] = [{ moduleNo: 1, mainTopic: 'M1', subtopics: ['S1'], coMapping: ['CO1'], periods: 14 }];
    expect(validateLectureSchedule('THEORY', mod14, 1).filter(r => r.severity === 'error')).toHaveLength(0);

    const mod11: SyllabusModule[] = [{ moduleNo: 1, mainTopic: 'M1', subtopics: ['S1'], coMapping: ['CO1'], periods: 11 }];
    expect(validateLectureSchedule('THEORY', mod11, 1).some(e => e.id === 'B9_THEORY_PERIODS_MISMATCH')).toBe(true);

    const mod15: SyllabusModule[] = [{ moduleNo: 1, mainTopic: 'M1', subtopics: ['S1'], coMapping: ['CO1'], periods: 15 }];
    expect(validateLectureSchedule('THEORY', mod15, 1).some(e => e.id === 'B9_THEORY_PERIODS_MISMATCH')).toBe(true);
  });

  it('should enforce 2 credits criteria (24 to 28 hours)', () => {
    const mod24: SyllabusModule[] = [{ moduleNo: 1, mainTopic: 'M1', subtopics: ['S1'], coMapping: ['CO1'], periods: 24 }];
    expect(validateLectureSchedule('THEORY', mod24, 2).filter(r => r.severity === 'error')).toHaveLength(0);

    const mod28: SyllabusModule[] = [{ moduleNo: 1, mainTopic: 'M1', subtopics: ['S1'], coMapping: ['CO1'], periods: 28 }];
    expect(validateLectureSchedule('THEORY', mod28, 2).filter(r => r.severity === 'error')).toHaveLength(0);

    const mod23: SyllabusModule[] = [{ moduleNo: 1, mainTopic: 'M1', subtopics: ['S1'], coMapping: ['CO1'], periods: 23 }];
    expect(validateLectureSchedule('THEORY', mod23, 2).some(e => e.id === 'B9_THEORY_PERIODS_MISMATCH')).toBe(true);

    const mod29: SyllabusModule[] = [{ moduleNo: 1, mainTopic: 'M1', subtopics: ['S1'], coMapping: ['CO1'], periods: 29 }];
    expect(validateLectureSchedule('THEORY', mod29, 2).some(e => e.id === 'B9_THEORY_PERIODS_MISMATCH')).toBe(true);
  });

  it('should enforce 3 credits criteria (strictly 36 hours)', () => {
    const mod36: SyllabusModule[] = [{ moduleNo: 1, mainTopic: 'M1', subtopics: ['S1'], coMapping: ['CO1'], periods: 36 }];
    expect(validateLectureSchedule('THEORY', mod36, 3).filter(r => r.severity === 'error')).toHaveLength(0);

    const mod35: SyllabusModule[] = [{ moduleNo: 1, mainTopic: 'M1', subtopics: ['S1'], coMapping: ['CO1'], periods: 35 }];
    expect(validateLectureSchedule('THEORY', mod35, 3).some(e => e.id === 'B9_THEORY_PERIODS_MISMATCH')).toBe(true);

    const mod37: SyllabusModule[] = [{ moduleNo: 1, mainTopic: 'M1', subtopics: ['S1'], coMapping: ['CO1'], periods: 37 }];
    expect(validateLectureSchedule('THEORY', mod37, 3).some(e => e.id === 'B9_THEORY_PERIODS_MISMATCH')).toBe(true);
  });

  it('should enforce 4 credits criteria (strictly 48 hours)', () => {
    const mod48: SyllabusModule[] = [
      { moduleNo: 1, mainTopic: 'M1', subtopics: ['S1'], coMapping: ['CO1'], periods: 24 },
      { moduleNo: 2, mainTopic: 'M2', subtopics: ['S2'], coMapping: ['CO2'], periods: 24 },
    ];
    expect(validateLectureSchedule('THEORY', mod48, 4).filter(r => r.severity === 'error')).toHaveLength(0);

    const mod47: SyllabusModule[] = [{ moduleNo: 1, mainTopic: 'M1', subtopics: ['S1'], coMapping: ['CO1'], periods: 47 }];
    expect(validateLectureSchedule('THEORY', mod47, 4).some(e => e.id === 'B9_THEORY_PERIODS_MISMATCH')).toBe(true);

    const mod49: SyllabusModule[] = [{ moduleNo: 1, mainTopic: 'M1', subtopics: ['S1'], coMapping: ['CO1'], periods: 49 }];
    expect(validateLectureSchedule('THEORY', mod49, 4).some(e => e.id === 'B9_THEORY_PERIODS_MISMATCH')).toBe(true);
  });
});

describe('B10: Learning Resources Validation', () => {
  const validBooks: LearningResource[] = [
    { type: 'TEXT', authors: 'Mark Allen Weiss', title: 'Data Structures and Algorithm Analysis in C++', edition: '4th', publisher: 'Pearson', year: 2022 },
  ];

  const validRefs: LearningResource[] = [
    { type: 'REFERENCE', authors: 'Thomas H. Cormen', title: 'Introduction to Algorithms', edition: '4th', publisher: 'MIT Press', year: 2022 },
    { type: 'REFERENCE', authors: 'Robert Sedgewick', title: 'Algorithms', edition: '4th', publisher: 'Addison-Wesley', year: 2021 },
    { type: 'REFERENCE', authors: 'Michael T. Goodrich', title: 'Data Structures and Algorithms in Java', edition: '6th', publisher: 'Wiley', year: 2023 },
  ];

  it('should accept 1-2 text books and 3-6 reference books with publication years, edition, and publisher', () => {
    const res = validateLearningResources(validBooks, validRefs, 2026);
    expect(res.filter(r => r.severity === 'error')).toHaveLength(0);
  });

  it('should reject missing publication year', () => {
    const missingYear: LearningResource[] = [{ ...validBooks[0], year: '' }];
    const res = validateLearningResources(missingYear, validRefs, 2026);
    expect(res.some(e => e.id.includes('B10_YEAR_MISSING'))).toBe(true);
  });

  it('should reject missing edition', () => {
    const missingEdition: LearningResource[] = [{ ...validBooks[0], edition: '' }];
    const res = validateLearningResources(missingEdition, validRefs, 2026);
    expect(res.some(e => e.id.includes('B10_EDITION_MISSING'))).toBe(true);
  });

  it('should reject missing publisher', () => {
    const missingPublisher: LearningResource[] = [{ ...validBooks[0], publisher: '' }];
    const res = validateLearningResources(missingPublisher, validRefs, 2026);
    expect(res.some(e => e.id.includes('B10_PUBLISHER_MISSING'))).toBe(true);
  });

  it('should require at least 1 textbook within the last 5 years while allowing other textbooks & reference books to be older across all course types & categories', () => {
    const oldBooks: LearningResource[] = [
      { type: 'TEXT', authors: 'Old Author', title: 'Classic Algorithms', edition: '1st', publisher: 'Old Press', year: 2010 },
    ];
    const oldRefs: LearningResource[] = [
      { type: 'REFERENCE', authors: 'Ref 1', title: 'Ref Title 1', edition: '1st', publisher: 'Press 1', year: 2005 },
      { type: 'REFERENCE', authors: 'Ref 2', title: 'Ref Title 2', edition: '1st', publisher: 'Press 2', year: 2010 },
      { type: 'REFERENCE', authors: 'Ref 3', title: 'Ref Title 3', edition: '1st', publisher: 'Press 3', year: 2015 },
    ];

    // All-old textbooks fail across PCC, PEC, OEC, THEORY, TCP, BAJAJ
    expect(validateLearningResources(oldBooks, oldRefs, 2026, false, 'THEORY', 'PCC').some(e => e.id === 'B10_NO_RECENT_TEXTBOOK')).toBe(true);
    expect(validateLearningResources(oldBooks, oldRefs, 2026, true, 'THEORY', 'PEC').some(e => e.id === 'B10_NO_RECENT_TEXTBOOK')).toBe(true);
    expect(validateLearningResources(oldBooks, oldRefs, 2026, true, 'TCP', 'OEC').some(e => e.id === 'B10_NO_RECENT_TEXTBOOK')).toBe(true);
    expect(validateLearningResources(oldBooks, oldRefs, 2026, false, 'BAJAJ', 'PEC').some(e => e.id === 'B10_NO_RECENT_TEXTBOOK')).toBe(true);

    // 1 recent textbook (2022) + 1 older textbook (> 5 yrs, 2008) + all older reference books (> 5 yrs) passes cleanly
    const mixedBooks: LearningResource[] = [
      { type: 'TEXT', authors: 'Classic Author', title: 'Foundations', edition: '1st', publisher: 'Classic Press', year: 2008 },
      { type: 'TEXT', authors: 'Recent Author', title: 'Modern Methods', edition: '2nd', publisher: 'Pearson', year: 2022 },
    ];
    expect(validateLearningResources(mixedBooks, oldRefs, 2026, false, 'THEORY', 'PCC').filter(r => r.severity === 'error')).toHaveLength(0);
    expect(validateLearningResources(mixedBooks, oldRefs, 2026, true, 'THEORY', 'PEC').filter(r => r.severity === 'error')).toHaveLength(0);
    expect(validateLearningResources(mixedBooks, oldRefs, 2026, true, 'TCP', 'OEC').filter(r => r.severity === 'error')).toHaveLength(0);
    expect(validateLearningResources(mixedBooks, oldRefs, 2026, false, 'BAJAJ', 'PCC').filter(r => r.severity === 'error')).toHaveLength(0);
  });

  it('should exempt 26MAFA0 from textbook recency while still enforcing textbook count', () => {
    const oldBooks: LearningResource[] = [
      { type: 'TEXT', authors: 'West D.B.', title: 'Introduction to Graph Theory', edition: '2nd', publisher: 'Prentice Hall', year: 2001 },
    ];
    const validRefs: LearningResource[] = [
      { type: 'REFERENCE', authors: 'Ref 1', title: 'Ref Title 1', edition: '1st', publisher: 'Press 1', year: 2005 },
      { type: 'REFERENCE', authors: 'Ref 2', title: 'Ref Title 2', edition: '1st', publisher: 'Press 2', year: 2010 },
      { type: 'REFERENCE', authors: 'Ref 3', title: 'Ref Title 3', edition: '1st', publisher: 'Press 3', year: 2015 },
    ];

    const exemptReport = validateCourse({
      courseCode: '26MAFA0',
      courseType: 'THEORY',
      regulationYear: 2026,
      textBooks: oldBooks,
      referenceBooks: validRefs,
    });
    expect(exemptReport.errors.some(e => e.id === 'B10_NO_RECENT_TEXTBOOK')).toBe(false);
    expect(exemptReport.checklist.find(item => item.id === 15)?.passed).toBe(true);

    const exemptMissingBookReport = validateCourse({
      courseCode: '26MAFA0',
      courseType: 'THEORY',
      regulationYear: 2026,
      textBooks: [],
      referenceBooks: validRefs,
    });
    expect(exemptMissingBookReport.errors.some(e => e.id === 'B10_TEXTBOOK_COUNT')).toBe(true);

    // More than 2 textbooks should be allowed
    const threeBooks: LearningResource[] = [
      { type: 'TEXT', authors: 'Author 1', title: 'Book 1', edition: '1st', publisher: 'Press A', year: 2023 },
      { type: 'TEXT', authors: 'Author 2', title: 'Book 2', edition: '2nd', publisher: 'Press B', year: 2018 },
      { type: 'TEXT', authors: 'Author 3', title: 'Book 3', edition: '3rd', publisher: 'Press C', year: 2012 },
    ];
    expect(validateLearningResources(threeBooks, validRefs, 2026).filter(r => r.severity === 'error')).toHaveLength(0);
  });

  it('should resolve category F and G to OEC even if legacy categoryAbbr was saved as BSC', async () => {
    const { resolveCategoryAbbr } = await import('./constants.js');
    expect(resolveCategoryAbbr('F', 'BSC')).toBe('OEC');
    expect(resolveCategoryAbbr('G', 'BSC')).toBe('OEC');
    expect(resolveCategoryAbbr('S', 'BSC')).toBe('BSC');
  });
});

describe('B11: SDG Alignment Validation', () => {
  const cos: CourseOutcome[] = [
    { coNo: 'CO1', statement: 'CO 1', tpsLevel: 3, pi: '1.1.1', sdgNo: 9, sdgLevel: 3 },
  ];

  const modules: SyllabusModule[] = [
    { moduleNo: 1, mainTopic: 'M1', subtopics: ['S1'], coMapping: ['CO1'] },
  ];

  const activities: SdgActivity[] = [
    { sdgNo: 9, activity: 'Analyze algorithmic energy efficiency for sustainable computing infrastructure.', deliverable: 'Report', linkedModuleNo: 1 },
  ];

  it('should accept active SDG with concrete module-linked activity and deliverable', () => {
    const res = validateSdgAlignment(cos, activities, modules);
    expect(res.filter(r => r.severity === 'error')).toHaveLength(0);
  });

  it('should error when an SDG assigned to COs lacks an activity', () => {
    const res = validateSdgAlignment(cos, [], modules);
    expect(res.some(e => e.id === 'B11_SDG_MISSING_ACTIVITY_9')).toBe(true);
  });
});

describe('B12: Prerequisites and Designers Validation', () => {
  it('should require at least one designer with valid email', () => {
    const res = validatePrerequisitesAndDesigners('Nil', []);
    expect(res.some(e => e.id === 'B12_NO_DESIGNERS')).toBe(true);

    const validDesigners = [
      { name: 'Dr. Jane Doe', designation: 'Professor', department: 'Computer Applications', email: 'jane@univ.edu' },
    ];
    const okRes = validatePrerequisitesAndDesigners('Nil', validDesigners);
    expect(okRes.filter(r => r.severity === 'error')).toHaveLength(0);
  });
});

describe('B13: 17-Point Theory Compliance Checklist Auto-Evaluation', () => {
  it('should correctly evaluate all 17 checklist items', () => {
    const testCourse: Course = {
      courseType: 'THEORY',
      regulationYear: 2026,
      regulationCode: '26',
      programmeCode: 'CA',
      categoryLetter: 'C',
      uniqueLetter: 'A',
      version: 0,
      courseCode: '26CACA0',
      courseName: 'Data Structures and Applications',
      categoryAbbr: 'PCC',
      semester: 3,
      L: 3,
      T: 1,
      P: 0,
      credits: 4,
      preamble:
        'Data Structures and Applications covers the foundational principles and design of linear and hierarchical data organizations, including balanced search trees, priority queues, and collision resolution techniques. The course bridges theoretical asymptotic analysis with contemporary enterprise software engineering, equipping students to analyse and evaluate real-world algorithmic performance across data-intensive computing systems. It establishes the mathematical and algorithmic foundation for advanced specialisations in artificial intelligence and distributed systems.',
      prerequisites: 'Nil',
      courseOutcomes: [
        { coNo: 'CO1', statement: 'Explain linear data structures and asymptotic space complexity.', tpsLevel: 2, pi: '2.1.1', weightage: 12, sdgNo: 4, sdgLevel: 2 },
        { coNo: 'CO2', statement: 'Describe tree balancing operations and priority queue mechanisms.', tpsLevel: 2, pi: '12.1.1', weightage: 12, sdgNo: 4, sdgLevel: 2 },
        { coNo: 'CO3', statement: 'Solve sorting and searching problems using balanced search trees.', tpsLevel: 3, pi: '1.1.1', weightage: 18, sdgNo: 9, sdgLevel: 3 },
        { coNo: 'CO4', statement: 'Compute asymptotic performance bounds for multiway tree traversals.', tpsLevel: 3, pi: '1.2.1', weightage: 18, sdgNo: 9, sdgLevel: 3 },
        { coNo: 'CO5', statement: 'Analyse collision resolution strategies and disjoint set union algorithms.', tpsLevel: 4, pi: '2.2.1', weightage: 20, sdgNo: 9, sdgLevel: 4 },
        { coNo: 'CO6', statement: 'Evaluate trade-offs between memory footprint and execution latency.', tpsLevel: 5, pi: '3.3.1', weightage: 20, sdgNo: 9, sdgLevel: 4 },
      ],
      assessmentMatrix: [
        { coNo: 'CO1', cat1: 30, assignment1: 20, cat2: 0, assignment2: 0, terminalExam: 10 },
        { coNo: 'CO2', cat1: 30, assignment1: 20, cat2: 0, assignment2: 0, terminalExam: 10 },
        { coNo: 'CO3', cat1: 40, assignment1: 30, cat2: 10, assignment2: 10, terminalExam: 15 },
        { coNo: 'CO4', cat1: 0, assignment1: 30, cat2: 30, assignment2: 20, terminalExam: 20 },
        { coNo: 'CO5', cat1: 0, assignment1: 0, cat2: 30, assignment2: 35, terminalExam: 20 },
        { coNo: 'CO6', cat1: 0, assignment1: 0, cat2: 30, assignment2: 35, terminalExam: 25 },
      ],
      modules: [
        { moduleNo: 1, mainTopic: 'Elementary Data Types and Complexity', subtopics: ['ADT', 'Asymptotic analysis'], periods: 12, coMapping: ['CO1'] },
        { moduleNo: 2, mainTopic: 'Trees and Priority Queues', subtopics: ['Binary trees', 'Heaps'], periods: 12, coMapping: ['CO2', 'CO3'] },
        { moduleNo: 3, mainTopic: 'Search Trees and Multiway Structures', subtopics: ['AVL', 'B-trees'], periods: 12, coMapping: ['CO4'] },
        { moduleNo: 4, mainTopic: 'Hashing and Advanced Sets', subtopics: ['Open hashing', 'Disjoint sets'], periods: 12, coMapping: ['CO5', 'CO6'] },
      ],
      textBooks: [
        { type: 'TEXT', authors: 'Mark Allen Weiss', title: 'Data Structures and Algorithm Analysis in C++', edition: '4th', publisher: 'Pearson', year: 2022 },
      ],
      referenceBooks: [
        { type: 'REFERENCE', authors: 'Thomas H. Cormen', title: 'Introduction to Algorithms', edition: '4th', publisher: 'MIT Press', year: 2022 },
        { type: 'REFERENCE', authors: 'Robert Sedgewick', title: 'Algorithms', edition: '4th', publisher: 'Addison-Wesley', year: 2021 },
        { type: 'REFERENCE', authors: 'Michael T. Goodrich', title: 'Data Structures in Java', edition: '6th', publisher: 'Wiley', year: 2023 },
      ],
      webResources: [],
      sdgActivities: [
        { sdgNo: 4, activity: 'Inclusive e-learning indexing case study', deliverable: 'Report', linkedModuleNo: 1 },
        { sdgNo: 9, activity: 'Infrastructure data caching optimization', deliverable: 'Case Analysis', linkedModuleNo: 4 },
      ],
      designers: [
        { name: 'Dr. P. Sharmila', designation: 'Associate Professor', department: 'Computer Applications', email: 'psaca@tce.edu' },
      ],
      status: 'DRAFT',
      createdBy: 'user1',
      department: 'Computer Applications',
      comments: [],
    };

    const checklist = evaluateTheoryChecklist(testCourse);
    expect(checklist).toHaveLength(17);
    const passedAll = checklist.every(item => item.passed);
    expect(passedAll).toBe(true);

    const report = validateCourse(testCourse);
    expect(report.isValid).toBe(true);
    expect(report.errors).toHaveLength(0);
  });

  describe('Department-Specific Performance Indicators', () => {
    it('should return department-specific PIs for all 7 designated departments', () => {
      // 1. Mechanical (ME & WR)
      const mechPis = getDepartmentPerformanceIndicators('Mechanical Engineering', 'ME', PERFORMANCE_INDICATORS);
      expect(mechPis.length).toBe(82);
      expect(mechPis.some(p => p.descriptor.includes('mechanical engineering problems'))).toBe(true);
      const wrPis = getDepartmentPerformanceIndicators('Mechanical Engineering', 'WR', PERFORMANCE_INDICATORS);
      expect(wrPis.length).toBe(82);

      // 2. Mechatronics
      const mtPis = getDepartmentPerformanceIndicators('Mechatronics Engineering', 'MT', PERFORMANCE_INDICATORS);
      expect(mtPis.length).toBe(83);
      expect(mtPis[0].descriptor).toContain('mechatronics');

      // 3. EEE
      const eeePis = getDepartmentPerformanceIndicators('Electrical and Electronics Engineering', 'EE', PERFORMANCE_INDICATORS);
      expect(eeePis.length).toBe(82);
      expect(eeePis.some(p => p.descriptor.includes('electrical and electronics engineering problems'))).toBe(true);

      // 4. ECE
      const ecePis = getDepartmentPerformanceIndicators('Electronics and Communication Engineering', 'EC', PERFORMANCE_INDICATORS);
      expect(ecePis.length).toBe(82);
      expect(ecePis[0].descriptor).toContain('electronics and communication');

      // 5. Civil
      const civilPis = getDepartmentPerformanceIndicators('Civil Engineering', 'CE', PERFORMANCE_INDICATORS);
      expect(civilPis.length).toBe(82);
      expect(civilPis.some(p => p.descriptor.includes('Civil engineering problems'))).toBe(true);

      // 6. AMCS
      const amcsPis = getDepartmentPerformanceIndicators('Applied Mathematics and Computational Science (AMCS)', 'DS', PERFORMANCE_INDICATORS);
      expect(amcsPis.length).toBe(47);
      expect(amcsPis.some(p => p.descriptor.includes('data science problems'))).toBe(true);

      // 7. CSE branches
      const csePis = getDepartmentPerformanceIndicators('Computer Science and Engineering', 'CS', PERFORMANCE_INDICATORS);
      expect(csePis.length).toBe(48);
      expect(csePis[0].descriptor).toContain('discrete structures');

      const itPis = getDepartmentPerformanceIndicators('Information Technology', 'IT', PERFORMANCE_INDICATORS);
      expect(itPis.length).toBe(48);

      const csbsPis = getDepartmentPerformanceIndicators('Computer Science and Business Systems', 'CB', PERFORMANCE_INDICATORS);
      expect(csbsPis.length).toBe(48);

      const aimlPis = getDepartmentPerformanceIndicators('Artificial Intelligence and Machine Learning', 'AM', PERFORMANCE_INDICATORS);
      expect(aimlPis.length).toBe(48);

      // Unprovided departments keep default
      const ftPis = getDepartmentPerformanceIndicators('Fashion Technology', 'FT', PERFORMANCE_INDICATORS);
      expect(ftPis).toBe(PERFORMANCE_INDICATORS);

      const erPis = getDepartmentPerformanceIndicators('Electrical and Computer Engineering', 'ER', PERFORMANCE_INDICATORS);
      expect(erPis).toBe(PERFORMANCE_INDICATORS);

      const elPis = getDepartmentPerformanceIndicators('Electronics Engineering (VLSI)', 'EL', PERFORMANCE_INDICATORS);
      expect(elPis.length).toBe(84);
    });

    it('should identify PG courses and return empty PIs for PG programmes', () => {
      // PG Programme checks
      expect(isPgProgramme('PA')).toBe(true); // M.E. Structural
      expect(isPgProgramme('PB')).toBe(true); // M.E. Construction
      expect(isPgProgramme('PC')).toBe(true); // M.E. Communication Systems
      expect(isPgProgramme('PD')).toBe(true); // M.E. CSE
      expect(isPgProgramme('CA')).toBe(true); // MCA

      // UG Programme checks
      expect(isPgProgramme('CE')).toBe(false);
      expect(isPgProgramme('CS')).toBe(false);
      expect(isPgProgramme('EE')).toBe(false);
      expect(isPgProgramme('EC')).toBe(false);
      expect(isPgProgramme('ME')).toBe(false);
      expect(isPgProgramme('MT')).toBe(false);
      expect(isPgProgramme('IT')).toBe(false);

      // Course-level checks
      expect(isPgCourse({ programmeCode: 'PA' })).toBe(true);
      expect(isPgCourse({ courseCode: '26PACD0' })).toBe(true);
      expect(isPgCourse({ courseCode: '26PACE0' })).toBe(true);
      expect(isPgCourse({ courseCode: '26CECE0' })).toBe(false);

      // PG courses have no PIs
      const pgPisPA = getDepartmentPerformanceIndicators('Civil Engineering', 'PA');
      expect(pgPisPA).toEqual([]);

      const pgPisPD = getDepartmentPerformanceIndicators('Computer Science and Engineering', 'PD');
      expect(pgPisPD).toEqual([]);

      // PG course validation does not warn about missing PIs
      const pgCosWithoutPi: CourseOutcome[] = [
        { coNo: 'CO1', statement: 'Analyze structural behaviour of steel members.', tpsLevel: 4, weightage: 18, sdgNo: 'NC', sdgLevel: 0 },
        { coNo: 'CO2', statement: 'Evaluate dynamic response of multistory buildings.', tpsLevel: 5, weightage: 18, sdgNo: 'NC', sdgLevel: 0 },
        { coNo: 'CO3', statement: 'Design prestressed concrete bridge girders.', tpsLevel: 6, weightage: 18, sdgNo: 'NC', sdgLevel: 0 },
        { coNo: 'CO4', statement: 'Apply finite element formulation for plates.', tpsLevel: 3, weightage: 16, sdgNo: 'NC', sdgLevel: 0 },
        { coNo: 'CO5', statement: 'Model soil-structure interaction effects.', tpsLevel: 3, weightage: 15, sdgNo: 'NC', sdgLevel: 0 },
        { coNo: 'CO6', statement: 'Explain advanced non-linear material laws.', tpsLevel: 2, weightage: 15, sdgNo: 'NC', sdgLevel: 0 },
      ];
      const res = validateCourseOutcomes(pgCosWithoutPi, 'THEORY', false, 3, 'Civil Engineering', 'PA');
      expect(res.some(e => e.id.includes('PI'))).toBe(false);
    });

    it('should format designer department to compact standard saving space', () => {
      expect(formatDesignerDepartment('Electronics and Communication Engineering')).toBe('Department of ECE');
      expect(formatDesignerDepartment('Department of Electronics and Communication Engineering')).toBe('Department of ECE');
      expect(formatDesignerDepartment('ECE')).toBe('Department of ECE');
      expect(formatDesignerDepartment('Computer Science and Engineering')).toBe('Department of CSE');
      expect(formatDesignerDepartment('Electrical and Electronics Engineering')).toBe('Department of EEE');
      expect(formatDesignerDepartment('Information Technology')).toBe('Department of IT');
      expect(formatDesignerDepartment('Mechanical Engineering')).toBe('Department of Mech');
      expect(formatDesignerDepartment('Civil Engineering')).toBe('Department of Civil');
      expect(formatDesignerDepartment('Artificial Intelligence and Machine Learning')).toBe('Department of AIML');
      expect(formatDesignerDepartment('Applied Mathematics and Computational Science (AMCS)')).toBe('Department of AMCS');
      expect(formatDesignerDepartment('Data Science')).toBe('Department of AMCS');
      expect(formatDesignerDepartment('Department of ECE')).toBe('Department of ECE');
      expect(formatDesignerDepartment('')).toBe('');
      expect(formatDesignerDepartment('Analog Devices')).toBe('Analog Devices');
    });

    it('should allow flexible Mechanical Engineering assessment pattern as long as columns total 100% and format Note', async () => {
      const { isMechanicalCourse, formatAssessmentNoteText } = await import('./constants.js');
      expect(isMechanicalCourse({ department: 'Mechanical Engineering', programmeCode: 'ME' })).toBe(true);
      expect(isMechanicalCourse({ programmeCode: 'WR' })).toBe(true);
      expect(isMechanicalCourse({ department: 'Computer Science and Engineering', programmeCode: 'CS' })).toBe(false);

      expect(formatAssessmentNoteText('Conducted by Mechanical Dept')).toBe('Conducted by Mechanical Dept');
      expect(formatAssessmentNoteText('*Note: Duration is 3 hours.')).toBe('Duration is 3 hours.');

      const mechCos: CourseOutcome[] = [
        { coNo: 'CO1', statement: 'CO 1', tpsLevel: 2, domain: 'Cognitive', pi: '1.1.1', sdgNo: 'NC', sdgLevel: 0 },
        { coNo: 'CO2', statement: 'CO 2', tpsLevel: 3, domain: 'Cognitive', pi: '1.1.1', sdgNo: 'NC', sdgLevel: 0 },
        { coNo: 'CO3', statement: 'CO 3', tpsLevel: 3, domain: 'Affective', pi: '1.1.1', sdgNo: 'NC', sdgLevel: 0 },
        { coNo: 'CO4', statement: 'CO 4', tpsLevel: 4, domain: 'Psychomotor', pi: '1.1.1', sdgNo: 'NC', sdgLevel: 0 },
        { coNo: 'CO5', statement: 'CO 5', tpsLevel: 3, domain: 'Cognitive', pi: '1.1.1', sdgNo: 'NC', sdgLevel: 0 },
      ];
      // Practical: CO3, CO4, CO5 have 0 in Model & Terminal (non-60/20/20), columns still total 100
      const mechPracticalMatrix = [
        { coNo: 'CO1', practicalCa: 20, practicalModel: 50, terminalExam: 50 },
        { coNo: 'CO2', practicalCa: 20, practicalModel: 50, terminalExam: 50 },
        { coNo: 'CO3', practicalCa: 20, practicalModel: 0, terminalExam: 0 },
        { coNo: 'CO4', practicalCa: 20, practicalModel: 0, terminalExam: 0 },
        { coNo: 'CO5', practicalCa: 20, practicalModel: 0, terminalExam: 0 },
      ];
      // Non-mechanical rejects non-60/20/20
      const resNonMech = validateAssessmentPattern('PRACTICAL', mechCos, mechPracticalMatrix, 3, undefined, undefined, undefined, undefined, false);
      expect(resNonMech.some(e => e.id.includes('B6_LAB_DOMAIN_WEIGHTS'))).toBe(true);
      // Mechanical passes with 0 errors
      const resMechPrac = validateAssessmentPattern('PRACTICAL', mechCos, mechPracticalMatrix, 3, undefined, undefined, undefined, undefined, true);
      expect(resMechPrac.filter(e => e.severity === 'error')).toHaveLength(0);

      // Mechanical Theory allows blank COs (e.g. CO5 = 0) as long as all columns sum to 100
      const mechTheoryMatrix = [
        { coNo: 'CO1', cat1: 50, assignment1: 50, cat2: 50, assignment2: 50, terminalExam: 50 },
        { coNo: 'CO2', cat1: 50, assignment1: 50, cat2: 50, assignment2: 50, terminalExam: 50 },
        { coNo: 'CO3', cat1: 0, assignment1: 0, cat2: 0, assignment2: 0, terminalExam: 0 },
        { coNo: 'CO4', cat1: 0, assignment1: 0, cat2: 0, assignment2: 0, terminalExam: 0 },
        { coNo: 'CO5', cat1: 0, assignment1: 0, cat2: 0, assignment2: 0, terminalExam: 0 },
      ];
      const resMechTheory = validateAssessmentPattern('THEORY', mechCos, mechTheoryMatrix, 3, undefined, undefined, 3, 'C', true);
      expect(resMechTheory).toHaveLength(0);

      // AMCS Theory & Practical also allow blank COs / flexible distribution as long as all columns sum to 100
      const resAmcsTheory = validateAssessmentPattern('THEORY', mechCos, mechTheoryMatrix, 3, undefined, undefined, 3, 'C', false, true);
      expect(resAmcsTheory).toHaveLength(0);

      const resAmcsPrac = validateAssessmentPattern('PRACTICAL', mechCos, mechPracticalMatrix, 3, undefined, undefined, undefined, undefined, false, true);
      expect(resAmcsPrac.filter(e => e.severity === 'error')).toHaveLength(0);

      // IT-based departments (CSE, IT, MCA, AIML, CSBS, AMCS) also omit 60/20/20 domain weightage constraints
      const resItBasedPrac = validateAssessmentPattern('PRACTICAL', mechCos, mechPracticalMatrix, 3, undefined, undefined, undefined, undefined, false, false, true);
      expect(resItBasedPrac.filter(e => e.severity === 'error')).toHaveLength(0);

      // Orphaned CO rows in assessmentMatrix (from deleted COs) must not inflate column totals
      const matrixWithOrphan = [
        ...mechPracticalMatrix,
        { coNo: 'CO99', practicalCa: 10, practicalModel: 0, terminalExam: 0 },
      ];
      const resWithOrphan = validateAssessmentPattern('PRACTICAL', mechCos, matrixWithOrphan, 3, undefined, undefined, undefined, undefined, false, false, true);
      expect(resWithOrphan.filter(e => e.severity === 'error')).toHaveLength(0);

      const { isItBasedCourse } = await import('./constants.js');
      expect(isItBasedCourse({ department: 'Computer Science and Engineering', programmeCode: 'CS' })).toBe(true);
      expect(isItBasedCourse({ department: 'Information Technology', programmeCode: 'IT' })).toBe(true);
      expect(isItBasedCourse({ department: 'Computer Applications', programmeCode: 'CA' })).toBe(true);
      expect(isItBasedCourse({ department: 'Applied Mathematics and Computational Science (AMCS)', programmeCode: 'DS' })).toBe(true);
      expect(isItBasedCourse({ department: 'Artificial Intelligence and Machine Learning', programmeCode: 'AM' })).toBe(true);
      expect(isItBasedCourse({ department: 'Computer Science and Business Systems', programmeCode: 'CB' })).toBe(true);
      expect(isItBasedCourse({ department: 'Electronics and Communication Engineering', programmeCode: 'EC' })).toBe(false);
    });

    it('should map Foundation Courses (code K) to FC for B.E./B.Tech. and PG courses', async () => {
      const { resolveCategoryAbbr } = await import('./constants.js');
      expect(resolveCategoryAbbr('K', 'ESC', { programmeCode: 'CS' })).toBe('FC');
      expect(resolveCategoryAbbr('K', 'ESC', { programmeCode: 'CA' })).toBe('FC');
      expect(resolveCategoryAbbr('E', 'ESC', { programmeCode: 'CS' })).toBe('ESC');
      expect(validateLtpCredits('THEORY', 'FC', 3, 0, 0, 3)).toHaveLength(0);
    });

    it('should restrict category options to the 8 AMCS Regulation 2026 categories only for AMCS courses', async () => {
      const {
        isAmcsCourse,
        getCategoriesTableForCourse,
        getCategoryCodesForCourse,
        resolveCategoryAbbr,
        COURSE_CATEGORIES_TABLE_3,
        AMCS_CATEGORIES_TABLE_3,
      } = await import('./constants.js');

      const amcsCourse = { department: 'Applied Mathematics and Computational Science (AMCS)', programmeCode: 'DS' };
      const cseCourse = { department: 'Computer Science and Engineering', programmeCode: 'CS' };

      expect(isAmcsCourse(amcsCourse)).toBe(true);
      expect(isAmcsCourse({ programmeCode: 'DS' })).toBe(true);
      expect(isAmcsCourse({ courseCode: '26DSC00' })).toBe(true);
      expect(isAmcsCourse(cseCourse)).toBe(false);

      const amcsTable = getCategoriesTableForCourse(amcsCourse);
      expect(amcsTable).toEqual(AMCS_CATEGORIES_TABLE_3);
      expect(amcsTable).toHaveLength(9);
      expect(amcsTable.map(c => c.name)).toEqual([
        'Professional Core Courses (Theory)',
        'Professional Core Courses (Lab)',
        'Foundation Courses',
        'Employability Enhancement Courses',
        'Programme Elective Courses',
        'Value-Added Course',
        'NPTEL Courses',
        'TCE MOOCS Courses',
        'Audit Courses',
      ]);

      const amcsLetters = getCategoryCodesForCourse(amcsCourse).map(c => c.code);
      expect(amcsLetters).toEqual(['C', 'D', 'E', 'K', 'L', 'P', 'Q', 'R', 'V', 'N', 'M', 'A']);
      expect(amcsLetters).not.toContain('S');
      expect(amcsLetters).not.toContain('G');
      expect(amcsLetters).not.toContain('F');
      expect(amcsLetters).not.toContain('H');

      // Other departments keep full Table 3 categories and E -> ESC
      expect(getCategoriesTableForCourse(cseCourse)).toBe(COURSE_CATEGORIES_TABLE_3);
      expect(resolveCategoryAbbr('E', '', cseCourse)).toBe('ESC');
      // AMCS maps E (Professional Core Courses (Lab)) -> PCC
      expect(resolveCategoryAbbr('E', '', amcsCourse)).toBe('PCC');

      // Course code validation rejects BSC ('S') for AMCS while accepting it for CSE
      const amcsCodeInvalid = validateCourseCode({
        regulationCode: '26',
        programmeCode: 'DS',
        categoryLetter: 'S',
        uniqueLetter: 'A',
        version: 0,
      }, [], amcsCourse);
      expect(amcsCodeInvalid.some(e => e.id === 'B2_CATEGORY_LETTER')).toBe(true);

      const cseCodeValid = validateCourseCode({
        regulationCode: '26',
        programmeCode: 'CS',
        categoryLetter: 'S',
        uniqueLetter: 'A',
        version: 0,
      }, [], cseCourse);
      expect(cseCodeValid.some(e => e.id === 'B2_CATEGORY_LETTER')).toBe(false);
    });

    it('should allow +15% lecture hours (36-42 for 3 cr, 48-56 for 4 cr) and >2 period topics only for Mechanical Engineering', async () => {
      const { getExpectedHoursCriteria } = await import('./validation.js');

      // Non-mechanical thresholds stay strict for 3 and 4 credits
      expect(getExpectedHoursCriteria(3, false)).toMatchObject({ minHours: 36, maxHours: 36 });
      expect(getExpectedHoursCriteria(4, false)).toMatchObject({ minHours: 48, maxHours: 48 });

      // Mechanical Engineering adds +15% ceiling rounded up (3 cr: 42, 4 cr: 56)
      expect(getExpectedHoursCriteria(1, true)).toMatchObject({ minHours: 12, maxHours: 14 });
      expect(getExpectedHoursCriteria(2, true)).toMatchObject({ minHours: 24, maxHours: 28 });
      expect(getExpectedHoursCriteria(3, true)).toMatchObject({ minHours: 36, maxHours: 42 });
      expect(getExpectedHoursCriteria(4, true)).toMatchObject({ minHours: 48, maxHours: 56 });

      const mechModules3Cr: SyllabusModule[] = [
        { moduleNo: 1, mainTopic: 'M1', subtopics: ['S1'], periods: 42 },
      ];
      const mechScheduleWithOverTwo = [
        { moduleNo: '1', topic: 'M1', periods: '' as const, coMapping: 'CO1' },
        { moduleNo: '1.1', topic: 'Topic A', periods: 4, coMapping: 'CO1' },
        { moduleNo: '1.2', topic: 'Topic B', periods: 38, coMapping: 'CO1' },
      ];

      // Mechanical passes with 42 total hours and >2 periods per topic
      expect(validateLectureSchedule('THEORY', mechModules3Cr, 3, 3, mechScheduleWithOverTwo, true)).toHaveLength(0);

      // Exceeding 42 hrs for 3 cr fails even for Mechanical
      const overMaxModules: SyllabusModule[] = [
        { moduleNo: 1, mainTopic: 'M1', subtopics: ['S1'], periods: 43 },
      ];
      expect(validateLectureSchedule('THEORY', overMaxModules, 3, 3, undefined, true).some(e => e.id === 'B9_THEORY_PERIODS_MISMATCH')).toBe(true);

      // 4 credits up to 56 hrs passes for Mechanical
      const mechModules4Cr: SyllabusModule[] = [
        { moduleNo: 1, mainTopic: 'M1', subtopics: ['S1'], periods: 56 },
      ];
      expect(validateLectureSchedule('THEORY', mechModules4Cr, 4, 4, undefined, true)).toHaveLength(0);

      // Non-mechanical rejects >2 period rows and 42 total hours for 3 credits
      const nonMechRes = validateLectureSchedule('THEORY', mechModules3Cr, 3, 3, mechScheduleWithOverTwo, false);
      expect(nonMechRes.some(e => e.id === 'B9_THEORY_PERIODS_MISMATCH')).toBe(true);
      expect(nonMechRes.some(e => e.id?.startsWith('B9_SCHEDULE_ROW_PERIODS_MAX_'))).toBe(true);
    });

    it('should omit Cognitive/Affective/Psychomotor domain constraints only for AMCS Practical courses', () => {
      // 6 COs all Cognitive (0 Affective, 0 Psychomotor)
      const allCogCos: CourseOutcome[] = [
        { coNo: 'CO1', statement: 'Explain core models.', tpsLevel: 2, domain: 'Cognitive', pi: '1.1.1', sdgNo: 'NC', sdgLevel: 0 },
        { coNo: 'CO2', statement: 'Apply statistical methods.', tpsLevel: 3, domain: 'Cognitive', pi: '1.1.1', sdgNo: 'NC', sdgLevel: 0 },
        { coNo: 'CO3', statement: 'Analyse data trends.', tpsLevel: 4, domain: 'Cognitive', pi: '1.1.1', sdgNo: 'NC', sdgLevel: 0 },
        { coNo: 'CO4', statement: 'Construct predictive models.', tpsLevel: 4, domain: 'Cognitive', pi: '1.1.1', sdgNo: 'NC', sdgLevel: 0 },
        { coNo: 'CO5', statement: 'Evaluate model accuracy.', tpsLevel: 5, domain: 'Cognitive', pi: '1.1.1', sdgNo: 'NC', sdgLevel: 0 },
        { coNo: 'CO6', statement: 'Design data pipelines.', tpsLevel: 6, domain: 'Cognitive', pi: '1.1.1', sdgNo: 'NC', sdgLevel: 0 },
      ];

      // Non-IT/non-Mechanical gets domain distribution warnings
      const eceCoRes = validateCourseOutcomes(allCogCos, 'PRACTICAL', false, 2, 'Electronics and Communication Engineering', 'EC');
      expect(eceCoRes.some(e => e.id === 'B5_LAB_COG_RANGE')).toBe(true);
      expect(eceCoRes.some(e => e.id === 'B5_LAB_AFF_RANGE')).toBe(true);
      expect(eceCoRes.some(e => e.id === 'B5_LAB_PSY_RANGE')).toBe(true);

      // IT-based departments (AMCS, CSE, IT, MCA, AIML, CSBS) skip domain distribution warnings
      const amcsCoRes = validateCourseOutcomes(allCogCos, 'PRACTICAL', false, 2, 'Applied Mathematics and Computational Science (AMCS)', 'DS');
      expect(amcsCoRes.some(e => e.id === 'B5_LAB_COG_RANGE' || e.id === 'B5_LAB_AFF_RANGE' || e.id === 'B5_LAB_PSY_RANGE')).toBe(false);
      const cseCoRes = validateCourseOutcomes(allCogCos, 'PRACTICAL', false, 2, 'Computer Science and Engineering', 'CS');
      expect(cseCoRes.some(e => e.id === 'B5_LAB_COG_RANGE' || e.id === 'B5_LAB_AFF_RANGE' || e.id === 'B5_LAB_PSY_RANGE')).toBe(false);
      const itCoRes = validateCourseOutcomes(allCogCos, 'PRACTICAL', false, 2, 'Information Technology', 'IT');
      expect(itCoRes.some(e => e.id === 'B5_LAB_COG_RANGE' || e.id === 'B5_LAB_AFF_RANGE' || e.id === 'B5_LAB_PSY_RANGE')).toBe(false);
      const mcaCoRes = validateCourseOutcomes(allCogCos, 'PRACTICAL', false, 2, 'Computer Applications', 'CA');
      expect(mcaCoRes.some(e => e.id === 'B5_LAB_COG_RANGE' || e.id === 'B5_LAB_AFF_RANGE' || e.id === 'B5_LAB_PSY_RANGE')).toBe(false);

      // Matrix totaling 100% per column with 100% Cognitive / 0% Affective / 0% Psychomotor
      const matrixAllCog = [
        { coNo: 'CO1', practicalCa: 20, practicalModel: 20, terminalExam: 20 },
        { coNo: 'CO2', practicalCa: 20, practicalModel: 20, terminalExam: 20 },
        { coNo: 'CO3', practicalCa: 20, practicalModel: 20, terminalExam: 20 },
        { coNo: 'CO4', practicalCa: 20, practicalModel: 20, terminalExam: 20 },
        { coNo: 'CO5', practicalCa: 10, practicalModel: 10, terminalExam: 10 },
        { coNo: 'CO6', practicalCa: 10, practicalModel: 10, terminalExam: 10 },
      ];

      // Non-AMCS fails 60/20/20 domain weightage check
      const cseMatrixRes = validateAssessmentPattern('PRACTICAL', allCogCos, matrixAllCog, 3, undefined, undefined, 2, 'E', false, false);
      expect(cseMatrixRes.some(e => e.id.startsWith('B6_LAB_DOMAIN_WEIGHTS_'))).toBe(true);

      // AMCS passes with zero domain errors when column totals equal 100%
      const amcsMatrixRes = validateAssessmentPattern('PRACTICAL', allCogCos, matrixAllCog, 3, undefined, undefined, 2, 'E', false, true);
      expect(amcsMatrixRes.filter(e => e.severity === 'error')).toHaveLength(0);
    });

    it('should allow Practical P=6 (3 credits) only for AMCS courses', () => {
      // AMCS Practical course allows P=6 (3 credits)
      const amcsRes = validateLtpCredits('PRACTICAL', 'PCC', 0, 0, 6, 3, true);
      expect(amcsRes.filter(r => r.severity === 'error')).toHaveLength(0);

      // Non-AMCS Practical course rejects P=6 (> 4)
      const nonAmcsRes = validateLtpCredits('PRACTICAL', 'PCC', 0, 0, 6, 3, false);
      expect(nonAmcsRes.some(r => r.id === 'B3_PRACTICAL_P_POSITIVE')).toBe(true);

      // 3-credit Theory (3-0-0) and 3-credit TCP (2-0-2) also pass for AMCS
      const amcsTheoryRes = validateLtpCredits('THEORY', 'PCC', 3, 0, 0, 3, true);
      expect(amcsTheoryRes.filter(r => r.severity === 'error')).toHaveLength(0);

      const amcsTcpRes = validateLtpCredits('TCP', 'PCC', 2, 0, 2, 3, true);
      expect(amcsTcpRes.filter(r => r.severity === 'error')).toHaveLength(0);
    });

    it('should preserve hyphenated topic names like Z-Transforms only for AMCS courses', async () => {
      const { splitSubtopics } = await import('./constants.js');

      // AMCS preserves bare hyphens inside words ("Z-Transforms", "z-transforms")
      expect(splitSubtopics('Z-Transforms, Inverse Z-Transforms', true)).toEqual([
        'Z-Transforms',
        'Inverse Z-Transforms',
      ]);
      expect(splitSubtopics('z-transforms - Properties', true)).toEqual([
        'z-transforms',
        'Properties',
      ]);

      // Default preserves bare hyphens inside words ("co-ordinate", "Z-Transforms") for all departments
      expect(splitSubtopics('co-ordinate, Real-Time')).toEqual(['co-ordinate', 'Real-Time']);

      // Explicit false keeps legacy dash splitting behavior
      expect(splitSubtopics('Z-Transforms', false)).toEqual(['Z', 'Transforms']);
    });
  });
});
