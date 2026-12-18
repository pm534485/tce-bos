import { Document, Paragraph, Table, TableRow, TableCell, TextRun, AlignmentType, WidthType, BorderStyle, Footer, Header, Packer, VerticalMergeType, UnderlineType, } from 'docx';
import { getDisplayTeType, formatDesignerName, formatDesignerDepartment, formatModuleHeading, calculateModuleHours, LAB_OBJECTIVES_LEGEND_TEXT, isPgCourse, resolveCategoryAbbr, formatAssessmentNoteText, formatNptelResource, formatWebLinkResource } from '@syllabusforge/shared';
import { getDegreeProgramHeader } from './pdfGenerator.js';
// Table cell borders helper: clean single solid borders
const cellBorders = {
    top: { style: BorderStyle.SINGLE, size: 4, color: '000000' },
    bottom: { style: BorderStyle.SINGLE, size: 4, color: '000000' },
    left: { style: BorderStyle.SINGLE, size: 4, color: '000000' },
    right: { style: BorderStyle.SINGLE, size: 4, color: '000000' },
};
const cellNoBorders = {
    top: { style: BorderStyle.NONE, size: 0, color: 'auto' },
    bottom: { style: BorderStyle.NONE, size: 0, color: 'auto' },
    left: { style: BorderStyle.NONE, size: 0, color: 'auto' },
    right: { style: BorderStyle.NONE, size: 0, color: 'auto' },
};
function createText(text, options = {}) {
    return new TextRun({
        text: text || '',
        font: options.font || 'Arial',
        size: options.size !== undefined ? options.size : 22, // 22 half-pts = 11 pt
        bold: !!options.bold,
        italics: !!options.italics,
    });
}
function createPlainHeading(text) {
    return new Paragraph({
        spacing: { before: 0, after: 60 },
        children: [createText(text, { bold: true, size: 22 })],
    });
}
function createShadedBanner(text, options = {}) {
    const p = new Paragraph({
        pageBreakBefore: options.pageBreakBefore,
        spacing: { before: 20, after: 20 },
        children: [createText(text, { bold: true, size: 22 })],
    });
    return new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: [
            new TableRow({
                children: [
                    new TableCell({
                        borders: {
                            top: { style: BorderStyle.NONE, size: 0, color: 'auto' },
                            bottom: { style: BorderStyle.NONE, size: 0, color: 'auto' },
                            left: { style: BorderStyle.NONE, size: 0, color: 'auto' },
                            right: { style: BorderStyle.NONE, size: 0, color: 'auto' },
                        },
                        shading: { fill: 'D9D9D9' },
                        margins: { top: 40, bottom: 40, left: 80, right: 80 },
                        children: [p],
                    }),
                ],
            }),
        ],
    });
}
function createLineSpace() {
    return new Paragraph({
        spacing: { before: 120, after: 120 },
        children: [createText('')],
    });
}
function createCell(textOrRuns, options = {}) {
    const children = typeof textOrRuns === 'string'
        ? (textOrRuns ? textOrRuns.split('\n').map(line => new Paragraph({
            alignment: options.align || AlignmentType.LEFT,
            children: [createText(line, { bold: options.bold, size: options.size || 22 })],
        })) : [new Paragraph({ children: [] })])
        : [new Paragraph({
                alignment: options.align || AlignmentType.LEFT,
                children: textOrRuns,
            })];
    return new TableCell({
        borders: cellBorders,
        shading: options.fill ? { fill: options.fill } : undefined,
        width: options.widthPercent ? { size: options.widthPercent, type: WidthType.PERCENTAGE } : undefined,
        verticalMerge: options.verticalMerge,
        rowSpan: options.rowSpan,
        columnSpan: options.colSpan,
        children,
    });
}
export function buildCourseDocxElements(course, options) {
    const headerText = getDegreeProgramHeader(course);
    const titleText = (course.courseName || '').toUpperCase();
    const subtitleFormatted = course.courseSubtitle?.trim()
        ? (course.courseSubtitle.trim().startsWith('(') && course.courseSubtitle.trim().endsWith(')')
            ? course.courseSubtitle.trim()
            : `(${course.courseSubtitle.trim()})`)
        : '';
    // Running Header on every page
    const header = new Header({
        children: [
            new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [createText(headerText, { size: 22 })],
            }),
        ],
    });
    const shouldIncludeFooter = options?.includeApprovalFooter !== false;
    const bosMeetingLine = options?.bosMeetingText || ('Passed in BoS Meeting ' + (course.bosMeetingDate || '30.05.2026'));
    const acmMeetingLine = options?.academicCouncilText || ('Approved in 71st Academic council meeting ' + (course.academicCouncilDate || '27.06.2026'));
    // Running Footer on every page
    const footer = new Footer({
        children: shouldIncludeFooter ? [
            new Paragraph({
                alignment: AlignmentType.BOTH,
                tabStops: [
                    {
                        type: 'right',
                        position: 9500,
                    },
                ],
                children: [
                    createText(bosMeetingLine, { size: 17 }),
                    new TextRun({ text: '\t' }),
                    createText(acmMeetingLine, { size: 17 }),
                ],
            }),
        ] : [],
    });
    const children = [];
    // ==================== PAGE 1 ====================
    // 1. Course Header Table
    const isTcp = course.courseType === 'TCP';
    const isBajaj = course.courseType === 'BAJAJ';
    let headerTable;
    if (isBajaj) {
        const bjHeaderRow1 = new TableRow({
            children: [
                createCell(course.courseCode, {
                    bold: true,
                    widthPercent: 16,
                    verticalMerge: VerticalMergeType.RESTART,
                    align: AlignmentType.CENTER,
                    size: 22,
                }),
                subtitleFormatted
                    ? new TableCell({
                        borders: cellBorders,
                        width: { size: 40, type: WidthType.PERCENTAGE },
                        verticalMerge: VerticalMergeType.RESTART,
                        children: [
                            new Paragraph({
                                alignment: AlignmentType.CENTER,
                                children: [createText(titleText, { bold: true, size: 22 })],
                            }),
                            new Paragraph({
                                alignment: AlignmentType.CENTER,
                                spacing: { before: 40 },
                                children: [createText(subtitleFormatted, { bold: false, size: 18 })],
                            }),
                        ],
                    })
                    : createCell(titleText, {
                        bold: true,
                        widthPercent: 40,
                        verticalMerge: VerticalMergeType.RESTART,
                        align: AlignmentType.CENTER,
                        size: 22,
                    }),
                createCell('Category', { widthPercent: 12, align: AlignmentType.CENTER }),
                createCell('L', { widthPercent: 5, align: AlignmentType.CENTER }),
                createCell('T', { widthPercent: 5, align: AlignmentType.CENTER }),
                createCell('P', { widthPercent: 5, align: AlignmentType.CENTER }),
                createCell('C', { bold: true, widthPercent: 7, verticalMerge: VerticalMergeType.RESTART, align: AlignmentType.CENTER }),
                createCell('Total Hours', { bold: true, widthPercent: 10, verticalMerge: VerticalMergeType.RESTART, align: AlignmentType.CENTER }),
            ],
        });
        const bjHeaderRow2 = new TableRow({
            children: [
                createCell('', { widthPercent: 16, verticalMerge: VerticalMergeType.CONTINUE }),
                createCell('', { widthPercent: 40, verticalMerge: VerticalMergeType.CONTINUE }),
                createCell(resolveCategoryAbbr(course.categoryLetter, course.categoryAbbr, course) || 'PCC', { widthPercent: 12, align: AlignmentType.CENTER }),
                createCell(String(course.L ?? 0), { widthPercent: 5, align: AlignmentType.CENTER }),
                createCell(String(course.T ?? 0), { widthPercent: 5, align: AlignmentType.CENTER }),
                createCell(String(course.P ?? 0), { widthPercent: 5, align: AlignmentType.CENTER }),
                createCell('', { widthPercent: 7, verticalMerge: VerticalMergeType.CONTINUE }),
                createCell('', { widthPercent: 10, verticalMerge: VerticalMergeType.CONTINUE }),
            ],
        });
        const bjHeaderRow3 = new TableRow({
            children: [
                createCell('', { widthPercent: 16, verticalMerge: VerticalMergeType.CONTINUE }),
                createCell('', { widthPercent: 40, verticalMerge: VerticalMergeType.CONTINUE }),
                createCell('Hours', { bold: true, widthPercent: 12, align: AlignmentType.CENTER }),
                createCell(String((Number(course.L) || 0) * 14), { widthPercent: 5, align: AlignmentType.CENTER }),
                createCell(String((Number(course.T) || 0) * 14), { widthPercent: 5, align: AlignmentType.CENTER }),
                createCell(String((Number(course.P) || 0) * 14), { widthPercent: 5, align: AlignmentType.CENTER }),
                createCell(String(course.credits ?? 0), { bold: true, widthPercent: 7, align: AlignmentType.CENTER }),
                createCell(String(((Number(course.L) || 0) + (Number(course.T) || 0) + (Number(course.P) || 0)) * 14), { bold: true, widthPercent: 10, align: AlignmentType.CENTER }),
            ],
        });
        headerTable = new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [bjHeaderRow1, bjHeaderRow2, bjHeaderRow3],
        });
    }
    else {
        const headerRow1 = new TableRow({
            children: [
                createCell(course.courseCode, {
                    bold: true,
                    widthPercent: isTcp ? 16 : 18,
                    verticalMerge: VerticalMergeType.RESTART,
                    align: AlignmentType.CENTER,
                    size: 22,
                }),
                subtitleFormatted
                    ? new TableCell({
                        borders: cellBorders,
                        width: { size: isTcp ? 38 : 44, type: WidthType.PERCENTAGE },
                        verticalMerge: VerticalMergeType.RESTART,
                        children: [
                            new Paragraph({
                                alignment: AlignmentType.CENTER,
                                children: [createText(titleText, { bold: true, size: 22 })],
                            }),
                            new Paragraph({
                                alignment: AlignmentType.CENTER,
                                spacing: { before: 40 },
                                children: [createText(subtitleFormatted, { bold: false, size: 18 })],
                            }),
                        ],
                    })
                    : createCell(titleText, {
                        bold: true,
                        widthPercent: isTcp ? 38 : 44,
                        verticalMerge: VerticalMergeType.RESTART,
                        align: AlignmentType.CENTER,
                        size: 22,
                    }),
                createCell('Category', { widthPercent: isTcp ? 12 : 14, align: AlignmentType.CENTER }),
                createCell('L', { widthPercent: isTcp ? 5 : 6, align: AlignmentType.CENTER }),
                createCell('T', { widthPercent: isTcp ? 5 : 6, align: AlignmentType.CENTER }),
                createCell('P', { widthPercent: isTcp ? 5 : 6, align: AlignmentType.CENTER }),
                createCell('Credits', { widthPercent: isTcp ? 7 : 6, align: AlignmentType.CENTER }),
                ...(isTcp ? [createCell('TE Type', { widthPercent: 12, align: AlignmentType.CENTER })] : []),
            ],
        });
        const headerRow2 = new TableRow({
            children: [
                createCell('', { widthPercent: isTcp ? 16 : 18, verticalMerge: VerticalMergeType.CONTINUE }),
                createCell('', { widthPercent: isTcp ? 38 : 44, verticalMerge: VerticalMergeType.CONTINUE }),
                createCell(resolveCategoryAbbr(course.categoryLetter, course.categoryAbbr, course) || 'PCC', { widthPercent: isTcp ? 12 : 14, align: AlignmentType.CENTER }),
                createCell(String(course.L), { widthPercent: isTcp ? 5 : 6, align: AlignmentType.CENTER }),
                createCell(String(course.T), { widthPercent: isTcp ? 5 : 6, align: AlignmentType.CENTER }),
                createCell(String(course.P), { widthPercent: isTcp ? 5 : 6, align: AlignmentType.CENTER }),
                createCell(String(course.credits), { bold: true, widthPercent: isTcp ? 7 : 6, align: AlignmentType.CENTER }),
                ...(isTcp ? [createCell(getDisplayTeType(course.teExamType), { bold: true, widthPercent: 12, align: AlignmentType.CENTER })] : []),
            ],
        });
        headerTable = new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [headerRow1, headerRow2],
        });
    }
    children.push(headerTable);
    // Line space between sections
    children.push(createLineSpace());
    // 2. Preamble
    children.push(createShadedBanner('Preamble'));
    children.push(new Paragraph({
        alignment: AlignmentType.JUSTIFIED,
        spacing: { before: 60, after: 0 },
        children: [createText(course.preamble || '')],
    }));
    // Line space between sections
    children.push(createLineSpace());
    // 3. Prerequisite
    const getPrerequisiteList = (prereqs) => {
        if (!prereqs)
            return [];
        if (Array.isArray(prereqs)) {
            return prereqs
                .map(p => {
                if (typeof p === 'string')
                    return p.trim();
                const code = (p.courseCode || '').trim();
                const name = (p.courseName || '').trim();
                if (code && name)
                    return `${code} ${name}`;
                return code || name || '';
            })
                .filter(s => s && s.toLowerCase() !== 'nil');
        }
        if (typeof prereqs === 'string') {
            const trimmed = prereqs.trim();
            if (!trimmed || trimmed.toLowerCase() === 'nil')
                return [];
            if (trimmed.includes('\n')) {
                return trimmed
                    .split('\n')
                    .map(s => s.trim().replace(/^[•\-\*]\s*/, ''))
                    .filter(s => s && s.toLowerCase() !== 'nil');
            }
            return [trimmed];
        }
        return [];
    };
    const prereqList = getPrerequisiteList(course.prerequisites);
    children.push(createShadedBanner('Prerequisite'));
    if (prereqList.length > 0) {
        prereqList.forEach(p => {
            children.push(new Paragraph({
                indent: { left: 360, hanging: 180 },
                spacing: { before: 40, after: 40 },
                children: [createText(`•  ${p}`)],
            }));
        });
    }
    else {
        children.push(new Paragraph({
            spacing: { before: 60, after: 0 },
            children: [createText('NIL')],
        }));
    }
    // Line space between sections
    children.push(createLineSpace());
    // 4. Course Outcomes
    children.push(createShadedBanner('Course Outcomes'));
    if (!isBajaj) {
        children.push(new Paragraph({
            spacing: { before: 60, after: 60 },
            children: [createText('After the successful completion of the course, students will be able to:')],
        }));
    }
    const isPg = isPgCourse(course);
    const coList = course.courseOutcomes || [];
    let coRows = [];
    if (isBajaj) {
        const bjCoHeaderRow = new TableRow({
            children: [
                createCell('CO#', { bold: true, widthPercent: 10, align: AlignmentType.CENTER }),
                createCell('Course Outcomes', { bold: true, widthPercent: 52 }),
                createCell('TCE Proficiency Scale', { bold: true, widthPercent: 16, align: AlignmentType.CENTER }),
                createCell('Expected Outcome in %', { bold: true, widthPercent: 11, align: AlignmentType.CENTER }),
                createCell('Expected Attainment Level %', { bold: true, widthPercent: 11, align: AlignmentType.CENTER }),
            ],
        });
        coRows.push(bjCoHeaderRow);
        coList.forEach(co => {
            coRows.push(new TableRow({
                children: [
                    createCell(co.coNo, { bold: true, widthPercent: 10, align: AlignmentType.CENTER }),
                    createCell(co.statement, { widthPercent: 52 }),
                    createCell(`TPS${co.tpsLevel || 3}`, { widthPercent: 16, align: AlignmentType.CENTER }),
                    createCell(String(co.expectedProficiency !== undefined ? co.expectedProficiency : 70), { widthPercent: 11, align: AlignmentType.CENTER }),
                    createCell(String(co.expectedAttainment !== undefined ? co.expectedAttainment : 60), { widthPercent: 11, align: AlignmentType.CENTER }),
                ],
            }));
        });
    }
    else {
        const coHeaderRow = new TableRow({
            children: [
                createCell('No.', { bold: true, widthPercent: 7, align: AlignmentType.CENTER }),
                createCell('Course Outcome', { bold: true, widthPercent: isPg ? 55 : 45 }),
                createCell('TPS Level', { bold: true, widthPercent: isPg ? 13 : 10, align: AlignmentType.CENTER }),
                ...(!isPg ? [createCell('Performance Indicator', { bold: true, widthPercent: 14, align: AlignmentType.CENTER })] : []),
                createCell('CO Weightage', { bold: true, widthPercent: 10, align: AlignmentType.CENTER }),
                createCell('SDG addressed', { bold: true, widthPercent: isPg ? 9 : 8, align: AlignmentType.CENTER }),
                createCell('SDG Level', { bold: true, widthPercent: 6, align: AlignmentType.CENTER }),
            ],
        });
        coRows.push(coHeaderRow);
        coList.forEach(co => {
            coRows.push(new TableRow({
                children: [
                    createCell(co.coNo, { widthPercent: 7, align: AlignmentType.CENTER }),
                    createCell(co.statement, { widthPercent: isPg ? 55 : 45 }),
                    createCell(`TPS${co.tpsLevel}`, { widthPercent: isPg ? 13 : 10, align: AlignmentType.CENTER }),
                    ...(!isPg ? [createCell(co.pi, { widthPercent: 14, align: AlignmentType.CENTER })] : []),
                    createCell(co.weightage !== undefined ? String(co.weightage) : '', { widthPercent: 10, align: AlignmentType.CENTER }),
                    createCell(co.sdgNo && co.sdgNo !== 'NC' ? (String(co.sdgNo).includes(',') ? `SDGs ${co.sdgNo}` : `SDG ${co.sdgNo}`) : 'NC', { widthPercent: isPg ? 9 : 8, align: AlignmentType.CENTER }),
                    createCell(co.sdgLevel !== undefined ? String(co.sdgLevel) : '', { widthPercent: 6, align: AlignmentType.CENTER }),
                ],
            }));
        });
    }
    children.push(new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: coRows,
    }));
    // Line space between sections
    children.push(createLineSpace());
    // Bajaj Mapping with Programme Outcomes
    if (isBajaj) {
        children.push(createShadedBanner('Mapping with Programme Outcomes'));
        children.push(new Paragraph({ spacing: { before: 40, after: 40 }, children: [] }));
        const defaultPoPsoRows = [
            { coNo: 'CO1', po1: 'M', po2: 'L', po8: 'L', po9: 'L', po10: 'L', po11: 'L', po12: 'L', pso1: 'L', pso3: 'L' },
            { coNo: 'CO2', po1: 'S', po2: 'M', po3: 'L', po4: 'L', po8: 'L', po9: 'L', po10: 'L', po11: 'L', po12: 'L', pso2: 'L', pso3: 'L' },
            { coNo: 'CO3', po1: 'S', po2: 'M', po3: 'L', po5: 'S', po8: 'L', po9: 'L', po10: 'L', po11: 'L', po12: 'L', pso1: 'M', pso2: 'L', pso3: 'L' },
            { coNo: 'CO4', po1: 'S', po2: 'M', po3: 'L', po4: 'L', po5: 'S', po6: 'L', po8: 'L', po9: 'L', po10: 'L', po11: 'L', po12: 'L', pso1: 'M', pso2: 'L', pso3: 'L' },
            { coNo: 'CO5', po1: 'S', po2: 'M', po3: 'L', po4: 'L', po6: 'L', po8: 'L', po9: 'L', po10: 'L', po11: 'L', po12: 'L', pso1: 'M', pso3: 'L' },
            { coNo: 'CO6', po1: 'S', po2: 'L', po3: 'L', po4: 'L', po8: 'L', po9: 'L', po10: 'L', po11: 'L', po12: 'L', pso2: 'L', pso3: 'L' },
        ];
        const poPsoHeaderRow = new TableRow({
            children: [
                createCell('COs', { bold: true, widthPercent: 7, align: AlignmentType.CENTER }),
                ...Array.from({ length: 12 }, (_, i) => createCell(`PO ${i + 1}`, { bold: true, widthPercent: 6, align: AlignmentType.CENTER })),
                ...Array.from({ length: 3 }, (_, i) => createCell(`PSO ${i + 1}`, { bold: true, widthPercent: 7, align: AlignmentType.CENTER })),
            ],
        });
        const poPsoRows = [poPsoHeaderRow];
        coList.forEach((co, idx) => {
            const existing = (course.poPsoMapping || []).find(r => r.coNo === co.coNo);
            const fallback = defaultPoPsoRows[idx] || {};
            const getVal = (f) => existing ? existing[f] || '-' : fallback[f] || '-';
            poPsoRows.push(new TableRow({
                children: [
                    createCell(co.coNo, { bold: true, widthPercent: 7, align: AlignmentType.CENTER }),
                    createCell(getVal('po1'), { widthPercent: 6, align: AlignmentType.CENTER }),
                    createCell(getVal('po2'), { widthPercent: 6, align: AlignmentType.CENTER }),
                    createCell(getVal('po3'), { widthPercent: 6, align: AlignmentType.CENTER }),
                    createCell(getVal('po4'), { widthPercent: 6, align: AlignmentType.CENTER }),
                    createCell(getVal('po5'), { widthPercent: 6, align: AlignmentType.CENTER }),
                    createCell(getVal('po6'), { widthPercent: 6, align: AlignmentType.CENTER }),
                    createCell(getVal('po7'), { widthPercent: 6, align: AlignmentType.CENTER }),
                    createCell(getVal('po8'), { widthPercent: 6, align: AlignmentType.CENTER }),
                    createCell(getVal('po9'), { widthPercent: 6, align: AlignmentType.CENTER }),
                    createCell(getVal('po10'), { widthPercent: 6, align: AlignmentType.CENTER }),
                    createCell(getVal('po11'), { widthPercent: 6, align: AlignmentType.CENTER }),
                    createCell(getVal('po12'), { widthPercent: 6, align: AlignmentType.CENTER }),
                    createCell(getVal('pso1'), { widthPercent: 7, align: AlignmentType.CENTER }),
                    createCell(getVal('pso2'), { widthPercent: 7, align: AlignmentType.CENTER }),
                    createCell(getVal('pso3'), { widthPercent: 7, align: AlignmentType.CENTER }),
                ],
            }));
        });
        children.push(new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: poPsoRows,
        }));
        children.push(new Paragraph({
            spacing: { before: 40, after: 60 },
            children: [createText('S- Strong; M-Medium; L-Low', { bold: true, size: 20 })],
        }));
        children.push(createLineSpace());
    }
    // 5. Assessment Pattern
    children.push(createShadedBanner('Assessment Pattern'));
    children.push(new Paragraph({ spacing: { before: 40, after: 40 }, children: [] }));
    const isPractical = course.courseType === 'PRACTICAL';
    const matrix = course.assessmentMatrix || [];
    if (isBajaj) {
        const bajajPattern = course.bajajAssessmentPattern;
        const theoryLvls = bajajPattern?.theoryTpsLevels || [1, 2, 3];
        const practicalLvls = bajajPattern?.practicalTpsLevels || [1, 2, 3];
        const terminalLvls = bajajPattern?.terminalTpsLevels || [1, 2, 3];
        const catName = bajajPattern?.catName || 'Assessment CAT – 1';
        const defaultBajajRows = [
            { coNo: 'CO1', theory: { 2: 10 }, practical: { 3: 20 }, terminal: { 3: 20 } },
            { coNo: 'CO2', theory: { 2: 5, 3: 15 }, practical: { 3: 20 }, terminal: { 3: 20 } },
            { coNo: 'CO3', theory: { 2: 5, 3: 15 }, practical: { 3: 20 }, terminal: { 3: 20 } },
            { coNo: 'CO4', theory: { 3: 20 }, practical: { 3: 20 }, terminal: { 3: 20 } },
            { coNo: 'CO5', theory: { 2: 5, 3: 10 }, practical: { 3: 10 }, terminal: { 3: 10 } },
            { coNo: 'CO6', theory: { 2: 5, 3: 10 }, practical: { 3: 10 }, terminal: { 3: 10 } },
        ];
        const bjAssessHeader1 = new TableRow({
            children: [
                createCell('CO', { bold: true, widthPercent: 10, align: AlignmentType.CENTER, verticalMerge: VerticalMergeType.RESTART }),
                createCell(catName, { bold: true, widthPercent: 60, align: AlignmentType.CENTER, colSpan: theoryLvls.length + practicalLvls.length }),
                createCell('Terminal Exam Practical', { bold: true, widthPercent: 30, align: AlignmentType.CENTER, colSpan: terminalLvls.length }),
            ],
        });
        const bjAssessHeader2 = new TableRow({
            children: [
                createCell('', { widthPercent: 10, verticalMerge: VerticalMergeType.CONTINUE }),
                createCell('Theory', { bold: true, widthPercent: 30, align: AlignmentType.CENTER, colSpan: theoryLvls.length }),
                createCell('Practical', { bold: true, widthPercent: 30, align: AlignmentType.CENTER, colSpan: practicalLvls.length }),
                createCell('Practical', { bold: true, widthPercent: 30, align: AlignmentType.CENTER, colSpan: terminalLvls.length }),
            ],
        });
        const bjAssessHeader3 = new TableRow({
            children: [
                createCell('', { widthPercent: 10, verticalMerge: VerticalMergeType.CONTINUE }),
                ...theoryLvls.map(lvl => createCell(String(lvl), { bold: true, widthPercent: 10, align: AlignmentType.CENTER, size: 20 })),
                ...practicalLvls.map(lvl => createCell(String(lvl), { bold: true, widthPercent: 10, align: AlignmentType.CENTER, size: 20 })),
                ...terminalLvls.map(lvl => createCell(String(lvl), { bold: true, widthPercent: 10, align: AlignmentType.CENTER, size: 20 })),
            ],
        });
        const bjDataRows = coList.map((co, idx) => {
            const existing = bajajPattern?.rows?.find(r => r.coNo === co.coNo);
            const fallback = defaultBajajRows[idx] || { theory: {}, practical: {}, terminal: {} };
            const thMarks = (existing?.theoryMarks && Object.keys(existing.theoryMarks).length > 0) ? existing.theoryMarks : fallback.theory;
            const prMarks = (existing?.practicalMarks && Object.keys(existing.practicalMarks).length > 0) ? existing.practicalMarks : fallback.practical;
            const teMarks = (existing?.terminalMarks && Object.keys(existing.terminalMarks).length > 0) ? existing.terminalMarks : fallback.terminal;
            return new TableRow({
                children: [
                    createCell(co.coNo, { bold: true, widthPercent: 10, align: AlignmentType.CENTER }),
                    ...theoryLvls.map(lvl => createCell(thMarks[lvl] && thMarks[lvl] > 0 ? String(thMarks[lvl]) : '', { widthPercent: 10, align: AlignmentType.CENTER })),
                    ...practicalLvls.map(lvl => createCell(prMarks[lvl] && prMarks[lvl] > 0 ? String(prMarks[lvl]) : '', { widthPercent: 10, align: AlignmentType.CENTER })),
                    ...terminalLvls.map(lvl => createCell(teMarks[lvl] && teMarks[lvl] > 0 ? String(teMarks[lvl]) : '', { widthPercent: 10, align: AlignmentType.CENTER })),
                ],
            });
        });
        const bjTotalRow = new TableRow({
            children: [
                createCell('Total', { bold: true, widthPercent: 10, align: AlignmentType.CENTER }),
                ...theoryLvls.map(lvl => {
                    const sum = coList.reduce((acc, co, idx) => {
                        const existing = bajajPattern?.rows?.find(r => r.coNo === co.coNo);
                        const fallback = defaultBajajRows[idx] || { theory: {} };
                        const thMarks = (existing?.theoryMarks && Object.keys(existing.theoryMarks).length > 0) ? existing.theoryMarks : fallback.theory;
                        return acc + (Number(thMarks[lvl]) || 0);
                    }, 0);
                    return createCell(sum > 0 ? String(sum) : '', { bold: true, widthPercent: 10, align: AlignmentType.CENTER });
                }),
                ...practicalLvls.map(lvl => {
                    const sum = coList.reduce((acc, co, idx) => {
                        const existing = bajajPattern?.rows?.find(r => r.coNo === co.coNo);
                        const fallback = defaultBajajRows[idx] || { practical: {} };
                        const prMarks = (existing?.practicalMarks && Object.keys(existing.practicalMarks).length > 0) ? existing.practicalMarks : fallback.practical;
                        return acc + (Number(prMarks[lvl]) || 0);
                    }, 0);
                    return createCell(sum > 0 ? String(sum) : '', { bold: true, widthPercent: 10, align: AlignmentType.CENTER });
                }),
                ...terminalLvls.map(lvl => {
                    const sum = coList.reduce((acc, co, idx) => {
                        const existing = bajajPattern?.rows?.find(r => r.coNo === co.coNo);
                        const fallback = defaultBajajRows[idx] || { terminal: {} };
                        const teMarks = (existing?.terminalMarks && Object.keys(existing.terminalMarks).length > 0) ? existing.terminalMarks : fallback.terminal;
                        return acc + (Number(teMarks[lvl]) || 0);
                    }, 0);
                    return createCell(sum > 0 ? String(sum) : '', { bold: true, widthPercent: 10, align: AlignmentType.CENTER });
                }),
            ],
        });
        children.push(new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [bjAssessHeader1, bjAssessHeader2, bjAssessHeader3, ...bjDataRows, bjTotalRow],
        }));
    }
    else if (isPractical) {
        const assessHeader1 = new TableRow({
            children: [
                createCell('CO', { bold: true, widthPercent: 16, align: AlignmentType.CENTER, verticalMerge: VerticalMergeType.RESTART }),
                createCell('Practical', { bold: true, widthPercent: 56, align: AlignmentType.CENTER, colSpan: 2 }),
                createCell('Terminal Exam (Practical)', { bold: true, widthPercent: 28, align: AlignmentType.CENTER, verticalMerge: VerticalMergeType.RESTART }),
            ],
        });
        const assessHeader2 = new TableRow({
            children: [
                createCell('', { widthPercent: 16, verticalMerge: VerticalMergeType.CONTINUE }),
                createCell('Practical CA (OCR)', { bold: true, widthPercent: 28, align: AlignmentType.CENTER }),
                createCell('Model Test CO-wise', { bold: true, widthPercent: 28, align: AlignmentType.CENTER }),
                createCell('', { widthPercent: 28, verticalMerge: VerticalMergeType.CONTINUE }),
            ],
        });
        const assessHeader3 = new TableRow({
            children: [
                createCell('', { widthPercent: 16, verticalMerge: VerticalMergeType.CONTINUE }),
                createCell('% of Marks', { bold: true, widthPercent: 28, align: AlignmentType.CENTER, size: 22 }),
                createCell('% of Marks', { bold: true, widthPercent: 28, align: AlignmentType.CENTER, size: 22 }),
                createCell('% of Marks', { bold: true, widthPercent: 28, align: AlignmentType.CENTER, size: 22 }),
            ],
        });
        let totLabCa = 0;
        let totLabModel = 0;
        let totLabTerm = 0;
        const assessDataRows = coList.map((co) => {
            const row = matrix.find(m => m.coNo === co.coNo);
            let ca = '';
            let model = '';
            let term = '';
            if (row) {
                ca = row.practicalCa && row.practicalCa > 0 ? row.practicalCa : '';
                model = row.practicalModel && row.practicalModel > 0 ? row.practicalModel : '';
                term = row.terminalExam && row.terminalExam > 0 ? row.terminalExam : (row.tcpTerminal && row.tcpTerminal > 0 ? row.tcpTerminal : '');
            }
            if (typeof ca === 'number')
                totLabCa += ca;
            if (typeof model === 'number')
                totLabModel += model;
            if (typeof term === 'number')
                totLabTerm += term;
            return new TableRow({
                children: [
                    createCell(co.coNo, { bold: true, widthPercent: 16, align: AlignmentType.LEFT }),
                    createCell(String(ca !== '' ? ca : ''), { widthPercent: 28, align: AlignmentType.CENTER }),
                    createCell(String(model !== '' ? model : ''), { widthPercent: 28, align: AlignmentType.CENTER }),
                    createCell(String(term !== '' ? term : ''), { widthPercent: 28, align: AlignmentType.CENTER }),
                ],
            });
        });
        const assessTotalRow = new TableRow({
            children: [
                createCell('Total', { bold: true, widthPercent: 16, align: AlignmentType.LEFT }),
                createCell(`${totLabCa || 100}%`, { bold: true, widthPercent: 28, align: AlignmentType.CENTER }),
                createCell(`${totLabModel || 100}%`, { bold: true, widthPercent: 28, align: AlignmentType.CENTER }),
                createCell(`${totLabTerm || 100}%`, { bold: true, widthPercent: 28, align: AlignmentType.CENTER }),
            ],
        });
        children.push(new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [assessHeader1, assessHeader2, assessHeader3, ...assessDataRows, assessTotalRow],
        }));
    }
    else if (!isTcp && (Number(course.credits) === 1 || course.categoryLetter === '1')) {
        // 1-Credit Industry Supported Course: 1 CAT and 1 Terminal Examination
        const assessHeader1 = new TableRow({
            children: [
                createCell('CO', { bold: true, widthPercent: 20, align: AlignmentType.CENTER, verticalMerge: VerticalMergeType.RESTART }),
                createCell('Continuous Assessment Test (CAT)', { bold: true, widthPercent: 40, align: AlignmentType.CENTER }),
                createCell('Terminal Examination', { bold: true, widthPercent: 40, align: AlignmentType.CENTER }),
            ],
        });
        const assessHeader2 = new TableRow({
            children: [
                createCell('', { widthPercent: 20, verticalMerge: VerticalMergeType.CONTINUE }),
                createCell('% of Marks', { bold: true, widthPercent: 40, align: AlignmentType.CENTER, size: 22 }),
                createCell('% of Marks', { bold: true, widthPercent: 40, align: AlignmentType.CENTER, size: 22 }),
            ],
        });
        let totCat = 0;
        let totTerm = 0;
        const assessDataRows = coList.map((co) => {
            const row = matrix.find(m => m.coNo === co.coNo);
            let c1 = '';
            let c2 = '';
            if (row) {
                c1 = row.cat1 && row.cat1 > 0 ? row.cat1 : '';
                c2 = row.terminalExam && row.terminalExam > 0 ? row.terminalExam : '';
            }
            if (typeof c1 === 'number')
                totCat += c1;
            if (typeof c2 === 'number')
                totTerm += c2;
            return new TableRow({
                children: [
                    createCell(co.coNo, { widthPercent: 20, align: AlignmentType.CENTER }),
                    createCell(String(c1 || ''), { widthPercent: 40, align: AlignmentType.CENTER }),
                    createCell(String(c2 || ''), { widthPercent: 40, align: AlignmentType.CENTER }),
                ],
            });
        });
        const assessTotalRow = new TableRow({
            children: [
                createCell('Total', { bold: true, widthPercent: 20, align: AlignmentType.CENTER }),
                createCell(`${totCat || 100}%`, { bold: true, widthPercent: 40, align: AlignmentType.CENTER }),
                createCell(`${totTerm || 100}%`, { bold: true, widthPercent: 40, align: AlignmentType.CENTER }),
            ],
        });
        children.push(new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [assessHeader1, assessHeader2, ...assessDataRows, assessTotalRow],
        }));
    }
    else {
        const assessHeader1 = new TableRow({
            children: [
                createCell('CO', { bold: true, widthPercent: 10, align: AlignmentType.CENTER, verticalMerge: VerticalMergeType.RESTART }),
                createCell(isTcp ? 'Theory CAT1' : 'CAT1', { bold: true, widthPercent: 18, align: AlignmentType.CENTER }),
                createCell(isTcp ? 'Theory CAT2' : 'Assignment 1', { bold: true, widthPercent: 18, align: AlignmentType.CENTER }),
                createCell(isTcp ? 'Practical CA (OCR)' : 'CAT2', { bold: true, widthPercent: 18, align: AlignmentType.CENTER }),
                createCell(isTcp ? 'Model Test' : 'Assignment 2', { bold: true, widthPercent: 18, align: AlignmentType.CENTER }),
                createCell('Terminal Exam', { bold: true, widthPercent: 18, align: AlignmentType.CENTER }),
            ],
        });
        const assessHeader2 = new TableRow({
            children: [
                createCell('', { widthPercent: 10, verticalMerge: VerticalMergeType.CONTINUE }),
                createCell('% of Marks', { bold: true, widthPercent: 18, align: AlignmentType.CENTER, size: 22 }),
                createCell('% of Marks', { bold: true, widthPercent: 18, align: AlignmentType.CENTER, size: 22 }),
                createCell('% of Marks', { bold: true, widthPercent: 18, align: AlignmentType.CENTER, size: 22 }),
                createCell('% of Marks', { bold: true, widthPercent: 18, align: AlignmentType.CENTER, size: 22 }),
                createCell('% of Marks', { bold: true, widthPercent: 18, align: AlignmentType.CENTER, size: 22 }),
            ],
        });
        let totCol1 = 0;
        let totCol2 = 0;
        let totCol3 = 0;
        let totCol4 = 0;
        let totCol5 = 0;
        const assessDataRows = coList.map((co, idx) => {
            const row = matrix.find(m => m.coNo === co.coNo);
            let c1 = '';
            let c2 = '';
            let c3 = '';
            let c4 = '';
            let c5 = '';
            if (row) {
                if (isTcp) {
                    c1 = row.theoryCat1 && row.theoryCat1 > 0 ? row.theoryCat1 : '';
                    c2 = row.theoryCat2 && row.theoryCat2 > 0 ? row.theoryCat2 : '';
                    c3 = row.practicalCa && row.practicalCa > 0 ? row.practicalCa : '';
                    c4 = row.practicalModel && row.practicalModel > 0 ? row.practicalModel : '';
                    c5 = row.tcpTerminal && row.tcpTerminal > 0 ? row.tcpTerminal : '';
                }
                else {
                    c1 = row.cat1 && row.cat1 > 0 ? row.cat1 : '';
                    c2 = row.assignment1 && row.assignment1 > 0 ? row.assignment1 : '';
                    c3 = row.cat2 && row.cat2 > 0 ? row.cat2 : '';
                    c4 = row.assignment2 && row.assignment2 > 0 ? row.assignment2 : '';
                    c5 = row.terminalExam && row.terminalExam > 0 ? row.terminalExam : '';
                }
            }
            else {
                if (isTcp) {
                    if (idx === 0) {
                        c1 = 30;
                        c3 = 10;
                        c4 = 10;
                        c5 = 15;
                    }
                    else if (idx === 1) {
                        c1 = 40;
                        c2 = 10;
                        c3 = 15;
                        c4 = 15;
                        c5 = 20;
                    }
                    else if (idx === 2) {
                        c1 = 30;
                        c2 = 20;
                        c3 = 25;
                        c4 = 25;
                        c5 = 20;
                    }
                    else if (idx === 3) {
                        c2 = 40;
                        c3 = 25;
                        c4 = 25;
                        c5 = 25;
                    }
                    else if (idx === 4) {
                        c2 = 15;
                        c3 = 15;
                        c4 = 15;
                        c5 = 10;
                    }
                    else if (idx === 5) {
                        c2 = 15;
                        c3 = 10;
                        c4 = 10;
                        c5 = 10;
                    }
                }
                else {
                    if (idx === 0 || idx === 1) {
                        c1 = 30;
                        c2 = 30;
                        c5 = 10;
                    }
                    else if (idx === 2) {
                        c1 = 40;
                        c2 = 40;
                        c5 = 20;
                    }
                    else if (idx === 3 || idx === 4) {
                        c3 = 30;
                        c4 = 30;
                        c5 = 20;
                    }
                    else if (idx === 5) {
                        c3 = 40;
                        c4 = 40;
                        c5 = 20;
                    }
                }
            }
            if (typeof c1 === 'number')
                totCol1 += c1;
            if (typeof c2 === 'number')
                totCol2 += c2;
            if (typeof c3 === 'number')
                totCol3 += c3;
            if (typeof c4 === 'number')
                totCol4 += c4;
            if (typeof c5 === 'number')
                totCol5 += c5;
            return new TableRow({
                children: [
                    createCell(co.coNo, { widthPercent: 10, align: AlignmentType.CENTER }),
                    createCell(String(c1 || ''), { widthPercent: 18, align: AlignmentType.CENTER }),
                    createCell(String(c2 || ''), { widthPercent: 18, align: AlignmentType.CENTER }),
                    createCell(String(c3 || ''), { widthPercent: 18, align: AlignmentType.CENTER }),
                    createCell(String(c4 || ''), { widthPercent: 18, align: AlignmentType.CENTER }),
                    createCell(String(c5 || ''), { widthPercent: 18, align: AlignmentType.CENTER }),
                ],
            });
        });
        const assessTotalRow = new TableRow({
            children: [
                createCell('Total', { bold: true, widthPercent: 10, align: AlignmentType.CENTER }),
                createCell(String(totCol1 || 100), { bold: true, widthPercent: 18, align: AlignmentType.CENTER }),
                createCell(String(totCol2 || 100), { bold: true, widthPercent: 18, align: AlignmentType.CENTER }),
                createCell(String(totCol3 || 100), { bold: true, widthPercent: 18, align: AlignmentType.CENTER }),
                createCell(String(totCol4 || 100), { bold: true, widthPercent: 18, align: AlignmentType.CENTER }),
                createCell(String(totCol5 || 100), { bold: true, widthPercent: 18, align: AlignmentType.CENTER }),
            ],
        });
        children.push(new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [assessHeader1, assessHeader2, ...assessDataRows, assessTotalRow],
        }));
        if (shouldIncludeFooter) {
            children.push(new Paragraph({
                spacing: { before: 180, after: 120 },
                alignment: AlignmentType.BOTH,
                tabStops: [
                    {
                        type: 'right',
                        position: 9500,
                    },
                ],
                children: [
                    createText(bosMeetingLine, { size: 17 }),
                    new TextRun({ text: '\t' }),
                    createText(acmMeetingLine, { size: 17 }),
                ],
            }));
        }
    }
    const assessmentNoteBody = formatAssessmentNoteText(course.assessmentNote);
    if (assessmentNoteBody) {
        children.push(new Paragraph({
            spacing: { before: 80, after: 80 },
            children: [
                createText('Note: ', { bold: true, size: 20 }),
                createText(assessmentNoteBody, { size: 20 }),
            ],
        }));
    }
    // ==================== PAGE 2 ====================
    const formatCitation = (b) => {
        const parts = [];
        if (b.authors && String(b.authors).trim()) {
            parts.push(String(b.authors).trim().replace(/,\s*$/, ''));
        }
        if (b.title && String(b.title).trim()) {
            let t = String(b.title).trim().replace(/,\s*$/, '');
            const isQuoted = (t.startsWith('"') && t.endsWith('"')) ||
                (t.startsWith('“') && t.endsWith('”')) ||
                (t.startsWith('”') && t.endsWith('”'));
            if (!isQuoted) {
                t = `“${t}”`;
            }
            parts.push(t);
        }
        if (b.edition && String(b.edition).trim()) {
            parts.push(String(b.edition).trim().replace(/,\s*$/, ''));
        }
        if (b.publisher && String(b.publisher).trim()) {
            parts.push(String(b.publisher).trim().replace(/,\s*$/, ''));
        }
        if (b.year && String(b.year).trim()) {
            parts.push(String(b.year).trim().replace(/\.+$/, ''));
        }
        if (parts.length === 0)
            return '';
        return parts.join(', ') + '.';
    };
    const formatNptel = formatNptelResource;
    const formatWebLink = formatWebLinkResource;
    const modulesList = course.modules || [];
    const experimentsList = course.experiments || [];
    let scheduleItems = course.lectureScheduleItems || [];
    if (scheduleItems.length === 0 && modulesList.length > 0) {
        scheduleItems = [];
        modulesList.forEach((mod, modIdx) => {
            const modNo = String(mod.moduleNo || modIdx + 1);
            if (mod.subtopics && mod.subtopics.length > 0) {
                const totalModPeriods = Number(mod.periods) || 5;
                const perTopic = Math.max(1, Math.floor(totalModPeriods / mod.subtopics.length));
                mod.subtopics.forEach((sub, sIdx) => {
                    scheduleItems.push({
                        moduleNo: modNo,
                        topic: sIdx === 0 ? `${mod.mainTopic}: ${sub}` : sub,
                        periods: sIdx === mod.subtopics.length - 1 ? totalModPeriods - (perTopic * (mod.subtopics.length - 1)) : perTopic,
                    });
                });
            }
            else {
                scheduleItems.push({
                    moduleNo: modNo,
                    topic: mod.mainTopic,
                    periods: Number(mod.periods) || 5,
                });
            }
        });
    }
    if (isPractical) {
        // Practical: 5. List of Experiments directly follows Assessment Pattern (NO Learning Resources)
        children.push(createLineSpace());
        children.push(createShadedBanner('List of Experiments with CO Mapping'));
        children.push(createLineSpace());
        const practicalHasHours = experimentsList.some((e) => e.hours !== undefined && e.hours !== null);
        const practicalTotalExpHours = experimentsList.reduce((sum, e) => sum + (Number(e.hours) || 0), 0);
        const expHeaderRow = new TableRow({
            children: [
                createCell('Sl. No.', { bold: true, widthPercent: practicalHasHours ? 7 : 8, align: AlignmentType.CENTER }),
                createCell('Name of the Experiment', { bold: true, widthPercent: practicalHasHours ? 47 : 50 }),
                ...(practicalHasHours ? [createCell('Hours', { bold: true, widthPercent: 8, align: AlignmentType.CENTER })] : []),
                createCell('Level of Experiment', { bold: true, widthPercent: practicalHasHours ? 12 : 14, align: AlignmentType.CENTER }),
                createCell('Objective(s)', { bold: true, widthPercent: practicalHasHours ? 13 : 14, align: AlignmentType.CENTER }),
                createCell('COs Addressed', { bold: true, widthPercent: practicalHasHours ? 13 : 14, align: AlignmentType.CENTER }),
            ],
        });
        const expRows = [expHeaderRow];
        experimentsList.forEach((exp, idx) => {
            let objText = (exp.objectiveNos && exp.objectiveNos.length > 0) ? exp.objectiveNos.join(', ') : '';
            if (!objText) {
                const objSet = new Set();
                (exp.coNos || []).forEach((cNo) => {
                    const matched = (course.courseOutcomes || []).find((c) => c.coNo === cNo);
                    if (matched && matched.objectiveNo !== undefined)
                        objSet.add(matched.objectiveNo);
                });
                const sorted = Array.from(objSet).sort((a, b) => a - b);
                objText = sorted.length > 0 ? sorted.join(', ') : '—';
            }
            const lvlRaw = String(exp.level || 1);
            const lvlMatch = lvlRaw.match(/\d+/);
            const lvlText = lvlMatch ? lvlMatch[0] : '1';
            const hrsText = exp.hours !== undefined && exp.hours !== null ? String(exp.hours) : '-';
            expRows.push(new TableRow({
                children: [
                    createCell(String(exp.slNo || idx + 1), { widthPercent: practicalHasHours ? 7 : 8, align: AlignmentType.CENTER }),
                    createCell(exp.name || '', { widthPercent: practicalHasHours ? 47 : 50 }),
                    ...(practicalHasHours ? [createCell(hrsText, { widthPercent: 8, align: AlignmentType.CENTER })] : []),
                    createCell(lvlText, { widthPercent: practicalHasHours ? 12 : 14, align: AlignmentType.CENTER }),
                    createCell(objText, { widthPercent: practicalHasHours ? 13 : 14, align: AlignmentType.CENTER }),
                    createCell(Array.isArray(exp.coNos) ? exp.coNos.join(', ') : (exp.coNos || ''), { bold: true, widthPercent: practicalHasHours ? 13 : 14, align: AlignmentType.CENTER }),
                ],
            }));
        });
        if (practicalHasHours && practicalTotalExpHours > 0) {
            expRows.push(new TableRow({
                children: [
                    createCell('Total Practical Hours', { bold: true, widthPercent: 54, colSpan: 2, align: AlignmentType.CENTER }),
                    createCell(String(practicalTotalExpHours), { bold: true, widthPercent: 8, align: AlignmentType.CENTER }),
                    createCell('', { widthPercent: 12, align: AlignmentType.CENTER }),
                    createCell('', { widthPercent: 13, align: AlignmentType.CENTER }),
                    createCell('', { widthPercent: 13, align: AlignmentType.CENTER }),
                ],
            }));
        }
        children.push(new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: expRows,
        }));
        children.push(new Paragraph({
            children: [
                new TextRun({
                    text: LAB_OBJECTIVES_LEGEND_TEXT,
                    italics: true,
                    size: 16,
                    font: 'Arial',
                }),
            ],
            spacing: { before: 60, after: 120 },
        }));
        children.push(createLineSpace());
        // 6. Course Designer(s) directly follows experiments
        children.push(createShadedBanner('Course Designer(s):'));
        children.push(createLineSpace());
        const designers = course.designers || [];
        if (designers.length > 0) {
            designers.forEach(d => {
                const parts = [formatDesignerName(d), d.designation, d.company, formatDesignerDepartment(d.department)].filter(Boolean).join(', ');
                const runs = [createText(`${parts}${d.email ? (parts ? ', ' : '') : ''}`)];
                if (d.email) {
                    runs.push(new TextRun({
                        text: d.email,
                        font: 'Arial',
                        size: 22,
                        color: '0000FF',
                        underline: {
                            type: UnderlineType.SINGLE,
                        },
                    }));
                }
                children.push(new Paragraph({
                    spacing: { before: 40, after: 40 },
                    children: runs,
                }));
            });
        }
        else {
            children.push(new Paragraph({
                children: [
                    createText('Faculty Member, '),
                    new TextRun({
                        text: 'faculty@tce.edu',
                        font: 'Arial',
                        size: 22,
                        color: '0000FF',
                        underline: {
                            type: UnderlineType.SINGLE,
                        },
                    }),
                ],
            }));
        }
    }
    else if (isBajaj) {
        // ==================== BAJAJ SYLLABUS & RESOURCES ====================
        children.push(createShadedBanner('Syllabus'));
        // Theory Component
        children.push(new Paragraph({
            spacing: { before: 40, after: 20 },
            children: [createText(`Theory (${(Number(course.L) || 0) * 14} Hours):`, { bold: true })],
        }));
        if (modulesList.length > 0) {
            modulesList.forEach((mod, idx) => {
                const heading = formatModuleHeading(mod, idx);
                const totalTheoryHours = Number(course.L) ? Number(course.L) * 14 : undefined;
                const calculatedHours = calculateModuleHours(mod, scheduleItems, totalTheoryHours, modulesList.length);
                const hoursText = calculatedHours > 0 ? `${calculatedHours} Hours` : '';
                children.push(new Table({
                    width: { size: 100, type: WidthType.PERCENTAGE },
                    borders: cellNoBorders,
                    rows: [
                        new TableRow({
                            children: [
                                new TableCell({
                                    width: { size: 75, type: WidthType.PERCENTAGE },
                                    borders: cellNoBorders,
                                    margins: { top: 30, bottom: 10, left: 0, right: 0 },
                                    children: [
                                        new Paragraph({
                                            spacing: { before: 10, after: 10 },
                                            children: [createText(heading, { bold: true, size: 22 })],
                                        }),
                                    ],
                                }),
                                new TableCell({
                                    width: { size: 25, type: WidthType.PERCENTAGE },
                                    borders: cellNoBorders,
                                    margins: { top: 30, bottom: 10, left: 0, right: 0 },
                                    children: [
                                        new Paragraph({
                                            alignment: AlignmentType.RIGHT,
                                            spacing: { before: 10, after: 10 },
                                            children: [createText(hoursText, { bold: true, size: 22 })],
                                        }),
                                    ],
                                }),
                            ],
                        }),
                    ],
                }));
                const subtopicsText = Array.isArray(mod.subtopics) ? mod.subtopics.join(' – ') : '';
                if (subtopicsText) {
                    children.push(new Paragraph({
                        alignment: AlignmentType.JUSTIFIED,
                        spacing: { before: 10, after: 30 },
                        children: [createText(subtopicsText, { size: 22 })],
                    }));
                }
            });
            children.push(new Paragraph({
                alignment: AlignmentType.RIGHT,
                spacing: { before: 30, after: 40 },
                children: [createText(`Total Theory: ${(Number(course.L) || 0) * 14} Hours`, { bold: true })],
            }));
        }
        // Practical Experiments Component
        children.push(new Paragraph({
            spacing: { before: 60, after: 20 },
            children: [createText(`Practical Experiments: (${(Number(course.P) || 0) * 14} Hours)`, { bold: true })],
        }));
        if (experimentsList.length > 0) {
            experimentsList.forEach((exp, idx) => {
                children.push(new Paragraph({
                    indent: { left: 360, hanging: 240 },
                    spacing: { before: 20, after: 20 },
                    alignment: AlignmentType.JUSTIFIED,
                    children: [
                        createText(`${idx + 1}.  ${exp.name || ''}${exp.hours ? ` (${exp.hours})` : ''}`),
                    ],
                }));
            });
            children.push(new Paragraph({
                alignment: AlignmentType.RIGHT,
                spacing: { before: 30, after: 40 },
                children: [createText(`Total: ${((Number(course.L) || 0) + (Number(course.P) || 0)) * 14} Hours`, { bold: true })],
            }));
        }
        // Reference Books & Web Resources
        children.push(createShadedBanner('Reference Books & web resources'));
        (course.referenceBooks || []).forEach(b => {
            children.push(new Paragraph({
                bullet: { level: 0 },
                alignment: AlignmentType.JUSTIFIED,
                spacing: { before: 20, after: 20 },
                children: [createText(formatCitation(b))],
            }));
        });
        const validNptel = (course.webResources || [])
            .map(w => formatNptel(w))
            .filter((t) => Boolean(t && t.trim().length > 0));
        if (validNptel.length > 0) {
            children.push(createLineSpace());
            children.push(createPlainHeading('NPTEL Courses'));
            validNptel.forEach((text) => {
                children.push(new Paragraph({
                    bullet: { level: 0 },
                    alignment: AlignmentType.JUSTIFIED,
                    spacing: { before: 20, after: 20 },
                    children: [createText(text)],
                }));
            });
        }
        const validWebLinks = (course.webLinks || [])
            .map(w => formatWebLink(w))
            .filter((t) => Boolean(t && t.trim().length > 0));
        if (validWebLinks.length > 0) {
            children.push(createLineSpace());
            children.push(createPlainHeading('Web Resources'));
            validWebLinks.forEach((text) => {
                children.push(new Paragraph({
                    bullet: { level: 0 },
                    alignment: AlignmentType.JUSTIFIED,
                    spacing: { before: 20, after: 20 },
                    children: [createText(text)],
                }));
            });
        }
    }
    else {
        // ==================== PAGE 2 (THEORY & TCP) ====================
        children.push(createShadedBanner('Syllabus'));
        if (modulesList.length > 0) {
            modulesList.forEach((mod, idx) => {
                const heading = formatModuleHeading(mod, idx);
                const totalLectureHours = Number(course.L) ? Number(course.L) * 15 : undefined;
                const calculatedHours = calculateModuleHours(mod, scheduleItems, totalLectureHours, modulesList.length);
                const hoursText = calculatedHours > 0 ? `${calculatedHours} Hours` : '';
                children.push(new Table({
                    width: { size: 100, type: WidthType.PERCENTAGE },
                    borders: cellNoBorders,
                    rows: [
                        new TableRow({
                            children: [
                                new TableCell({
                                    width: { size: 75, type: WidthType.PERCENTAGE },
                                    borders: cellNoBorders,
                                    margins: { top: 30, bottom: 10, left: 0, right: 0 },
                                    children: [
                                        new Paragraph({
                                            spacing: { before: 10, after: 10 },
                                            children: [createText(heading, { bold: true, size: 22 })],
                                        }),
                                    ],
                                }),
                                new TableCell({
                                    width: { size: 25, type: WidthType.PERCENTAGE },
                                    borders: cellNoBorders,
                                    margins: { top: 30, bottom: 10, left: 0, right: 0 },
                                    children: [
                                        new Paragraph({
                                            alignment: AlignmentType.RIGHT,
                                            spacing: { before: 10, after: 10 },
                                            children: [createText(hoursText, { bold: true, size: 22 })],
                                        }),
                                    ],
                                }),
                            ],
                        }),
                    ],
                }));
                const subtopicsText = Array.isArray(mod.subtopics) ? mod.subtopics.join(' – ') : '';
                if (subtopicsText) {
                    children.push(new Paragraph({
                        alignment: AlignmentType.JUSTIFIED,
                        spacing: { before: 10, after: 30 },
                        children: [createText(subtopicsText, { size: 22 })],
                    }));
                }
            });
        }
        if (isTcp && experimentsList.length > 0) {
            children.push(new Paragraph({
                spacing: { before: 60, after: 40 },
                children: [
                    new TextRun({
                        text: 'Practical:',
                        bold: true,
                        underline: { type: UnderlineType.SINGLE },
                        font: 'Arial',
                        size: 22,
                    }),
                ],
            }));
            experimentsList.forEach((exp, idx) => {
                children.push(new Paragraph({
                    indent: { left: 360, hanging: 240 },
                    spacing: { before: 20, after: 20 },
                    alignment: AlignmentType.JUSTIFIED,
                    children: [
                        createText(`${idx + 1}.  ${exp.name || ''}${exp.hours ? ` (${exp.hours} Hours)` : ''}`),
                    ],
                }));
            });
        }
        if (modulesList.length === 0 && experimentsList.length === 0) {
            children.push(new Paragraph({
                alignment: AlignmentType.JUSTIFIED,
                children: [createText('No syllabus topics or laboratory experiments added yet.', { italics: true })],
            }));
        }
        // 6. Learning Resources
        children.push(createShadedBanner('Learning Resources'));
        if (course.textBooks && course.textBooks.length > 0) {
            children.push(createShadedBanner('Text Book'));
            children.push(createLineSpace());
            (course.textBooks || []).forEach(b => {
                children.push(new Paragraph({
                    bullet: { level: 0 },
                    alignment: AlignmentType.JUSTIFIED,
                    children: [createText(formatCitation(b))],
                }));
            });
            children.push(createLineSpace());
        }
        children.push(createShadedBanner('Reference Books & web resources'));
        children.push(createLineSpace());
        (course.referenceBooks || []).forEach(b => {
            children.push(new Paragraph({
                bullet: { level: 0 },
                alignment: AlignmentType.JUSTIFIED,
                children: [createText(formatCitation(b))],
            }));
        });
        const validNptel = (course.webResources || [])
            .map(w => formatNptel(w))
            .filter((t) => Boolean(t && t.trim().length > 0));
        if (validNptel.length > 0) {
            children.push(createLineSpace());
            children.push(createPlainHeading('NPTEL Courses'));
            children.push(new Paragraph({ spacing: { before: 40, after: 40 }, children: [] }));
            validNptel.forEach((text) => {
                children.push(new Paragraph({
                    bullet: { level: 0 },
                    alignment: AlignmentType.JUSTIFIED,
                    children: [createText(text)],
                }));
            });
        }
        const validWebLinks = (course.webLinks || [])
            .map(w => formatWebLink(w))
            .filter((t) => Boolean(t && t.trim().length > 0));
        if (validWebLinks.length > 0) {
            children.push(createLineSpace());
            children.push(createPlainHeading('Web Resources'));
            children.push(new Paragraph({ spacing: { before: 40, after: 40 }, children: [] }));
            validWebLinks.forEach((text) => {
                children.push(new Paragraph({
                    bullet: { level: 0 },
                    alignment: AlignmentType.JUSTIFIED,
                    children: [createText(text)],
                }));
            });
        }
    }
    // ==================== PAGE 3 ====================
    if (!isPractical) {
        const hasSchedule = scheduleItems.length > 0 || (course.modules || []).length > 0;
        let page3HasContent = false;
        if (hasSchedule) {
            page3HasContent = true;
            children.push(createShadedBanner('Course Contents and Lecture Schedule'));
            children.push(createLineSpace());
            let schedRows = [];
            if (isBajaj) {
                const bjSchedHeaderRow = new TableRow({
                    children: [
                        createCell('#', { bold: true, widthPercent: 10, align: AlignmentType.CENTER }),
                        createCell('Topic', { bold: true, widthPercent: 72 }),
                        createCell('Lecture Hours', { bold: true, widthPercent: 18, align: AlignmentType.CENTER }),
                    ],
                });
                schedRows.push(bjSchedHeaderRow);
                scheduleItems.forEach(item => {
                    const isHeader = !item.moduleNo || !item.moduleNo.includes('.');
                    let periodDisplay = item.periods !== undefined && item.periods !== null && item.periods !== '' ? String(item.periods) : '';
                    if (isHeader && (!periodDisplay || periodDisplay === '0')) {
                        const subItems = scheduleItems.filter(s => (s.moduleNo || '').trim().startsWith(`${item.moduleNo}.`));
                        const subSum = subItems.reduce((acc, s) => acc + (Number(s.periods) || 0), 0);
                        if (subSum > 0)
                            periodDisplay = String(subSum);
                    }
                    schedRows.push(new TableRow({
                        children: [
                            createCell(item.moduleNo || '', { bold: isHeader, widthPercent: 10, align: AlignmentType.CENTER }),
                            createCell(item.topic || '', { bold: isHeader, widthPercent: 72 }),
                            createCell(periodDisplay, { bold: isHeader, widthPercent: 18, align: AlignmentType.CENTER }),
                        ],
                    }));
                });
                schedRows.push(new TableRow({
                    children: [
                        createCell('Theory', { bold: true, widthPercent: 82, colSpan: 2, align: AlignmentType.CENTER }),
                        createCell(String((Number(course.L) || 0) * 14), { bold: true, widthPercent: 18, align: AlignmentType.CENTER }),
                    ],
                }));
                schedRows.push(new TableRow({
                    children: [
                        createCell('Practical', { bold: true, widthPercent: 82, colSpan: 2, align: AlignmentType.CENTER }),
                        createCell(String((Number(course.P) || 0) * 14), { bold: true, widthPercent: 18, align: AlignmentType.CENTER }),
                    ],
                }));
                schedRows.push(new TableRow({
                    children: [
                        createCell('Total', { bold: true, widthPercent: 82, colSpan: 2, align: AlignmentType.CENTER }),
                        createCell(String(((Number(course.L) || 0) + (Number(course.P) || 0)) * 14), { bold: true, widthPercent: 18, align: AlignmentType.CENTER }),
                    ],
                }));
            }
            else {
                const schedHeaderRow = new TableRow({
                    children: [
                        createCell('Module No', { bold: true, widthPercent: 12, align: AlignmentType.CENTER }),
                        createCell('Topics', { bold: true, widthPercent: 58 }),
                        createCell('No of Periods', { bold: true, widthPercent: 14, align: AlignmentType.CENTER }),
                        createCell('Course Outcomes', { bold: true, widthPercent: 16, align: AlignmentType.CENTER }),
                    ],
                });
                let totalPeriods = 0;
                schedRows.push(schedHeaderRow);
                scheduleItems.forEach(item => {
                    const isHeader = !item.moduleNo || !item.moduleNo.includes('.');
                    let p = Number(item.periods) || 0;
                    let periodDisplay = item.periods !== undefined && item.periods !== null && item.periods !== '' ? String(item.periods) : '';
                    if (isHeader && (!periodDisplay || periodDisplay === '0')) {
                        const subItems = scheduleItems.filter(s => (s.moduleNo || '').trim().startsWith(`${item.moduleNo}.`));
                        const subSum = subItems.reduce((acc, s) => acc + (Number(s.periods) || 0), 0);
                        if (subSum > 0)
                            periodDisplay = String(subSum);
                    }
                    if (!isHeader) {
                        totalPeriods += p;
                    }
                    else if (!scheduleItems.some(s => (s.moduleNo || '').trim().startsWith(`${item.moduleNo}.`))) {
                        totalPeriods += p;
                    }
                    const coDisplay = Array.isArray(item.coMapping) ? item.coMapping.join(', ') : (item.coMapping || '');
                    schedRows.push(new TableRow({
                        children: [
                            createCell(item.moduleNo || '', { bold: isHeader, widthPercent: 12, align: AlignmentType.CENTER }),
                            createCell(item.topic || '', { bold: isHeader, widthPercent: 58 }),
                            createCell(periodDisplay, { bold: isHeader, widthPercent: 14, align: AlignmentType.CENTER }),
                            createCell(coDisplay, { widthPercent: 16, align: AlignmentType.CENTER }),
                        ],
                    }));
                });
                schedRows.push(new TableRow({
                    children: [
                        createCell('Total Periods', { bold: true, widthPercent: 70, colSpan: 2, align: AlignmentType.CENTER }),
                        createCell(String(totalPeriods), { bold: true, widthPercent: 14, align: AlignmentType.CENTER }),
                        createCell('', { widthPercent: 16, align: AlignmentType.CENTER }),
                    ],
                }));
            }
            children.push(new Table({
                width: { size: 100, type: WidthType.PERCENTAGE },
                rows: schedRows,
            }));
            children.push(createLineSpace());
        }
        // List of Experiments with CO Mapping for TCP
        if (isTcp && experimentsList.length > 0) {
            const pageBreakBefore = !page3HasContent;
            page3HasContent = true;
            children.push(createShadedBanner('List of Experiments with CO Mapping', pageBreakBefore ? { pageBreakBefore: true } : {}));
            children.push(createLineSpace());
            const expHeaderRow = new TableRow({
                children: [
                    createCell('Sl. No.', { bold: true, widthPercent: 7, align: AlignmentType.CENTER }),
                    createCell('Name of the Experiment', { bold: true, widthPercent: 47 }),
                    createCell('Hours', { bold: true, widthPercent: 8, align: AlignmentType.CENTER }),
                    createCell('Level of Experiment', { bold: true, widthPercent: 12, align: AlignmentType.CENTER }),
                    createCell('Objective(s)', { bold: true, widthPercent: 13, align: AlignmentType.CENTER }),
                    createCell('COs Addressed', { bold: true, widthPercent: 13, align: AlignmentType.CENTER }),
                ],
            });
            const expRows = [expHeaderRow];
            let totalTcpExpHours = 0;
            experimentsList.forEach((exp, idx) => {
                if (exp.hours)
                    totalTcpExpHours += Number(exp.hours) || 0;
                let objText = (exp.objectiveNos && exp.objectiveNos.length > 0) ? exp.objectiveNos.join(', ') : '';
                if (!objText) {
                    const objSet = new Set();
                    (exp.coNos || []).forEach((cNo) => {
                        const matched = (course.courseOutcomes || []).find((c) => c.coNo === cNo);
                        if (matched && matched.objectiveNo !== undefined)
                            objSet.add(matched.objectiveNo);
                    });
                    const sorted = Array.from(objSet).sort((a, b) => a - b);
                    objText = sorted.length > 0 ? sorted.join(', ') : '—';
                }
                const lvlText = String(exp.level || 1).replace(/^Level\s*/i, '');
                const hrsText = exp.hours !== undefined && exp.hours !== null ? String(exp.hours) : '-';
                expRows.push(new TableRow({
                    children: [
                        createCell(String(exp.slNo || idx + 1), { widthPercent: 7, align: AlignmentType.CENTER }),
                        createCell(exp.name || '', { widthPercent: 47 }),
                        createCell(hrsText, { widthPercent: 8, align: AlignmentType.CENTER }),
                        createCell(lvlText, { widthPercent: 12, align: AlignmentType.CENTER }),
                        createCell(objText, { widthPercent: 13, align: AlignmentType.CENTER }),
                        createCell(Array.isArray(exp.coNos) ? exp.coNos.join(', ') : (exp.coNos || ''), { bold: true, widthPercent: 13, align: AlignmentType.CENTER }),
                    ],
                }));
            });
            if (totalTcpExpHours > 0) {
                expRows.push(new TableRow({
                    children: [
                        createCell('Total Practical Hours', { bold: true, widthPercent: 54, colSpan: 2, align: AlignmentType.CENTER }),
                        createCell(String(totalTcpExpHours), { bold: true, widthPercent: 8, align: AlignmentType.CENTER }),
                        createCell('', { widthPercent: 12, align: AlignmentType.CENTER }),
                        createCell('', { widthPercent: 13, align: AlignmentType.CENTER }),
                        createCell('', { widthPercent: 13, align: AlignmentType.CENTER }),
                    ],
                }));
            }
            children.push(new Table({
                width: { size: 100, type: WidthType.PERCENTAGE },
                rows: expRows,
            }));
            children.push(new Paragraph({
                children: [
                    new TextRun({
                        text: LAB_OBJECTIVES_LEGEND_TEXT,
                        italics: true,
                        size: 16,
                        font: 'Arial',
                    }),
                ],
                spacing: { before: 60, after: 120 },
            }));
            children.push(createLineSpace());
        }
        // Course Designer(s) for Theory/TCP
        children.push(createShadedBanner('Course Designer(s):'));
        children.push(createLineSpace());
        const designers = course.designers || [];
        if (designers.length > 0) {
            designers.forEach(d => {
                const parts = [formatDesignerName(d), d.designation, d.company, formatDesignerDepartment(d.department)].filter(Boolean).join(', ');
                const runs = [createText(`${parts}${d.email ? (parts ? ', ' : '') : ''}`)];
                if (d.email) {
                    runs.push(new TextRun({
                        text: d.email,
                        font: 'Arial',
                        size: 22,
                        color: '0000FF',
                        underline: {
                            type: UnderlineType.SINGLE,
                        },
                    }));
                }
                children.push(new Paragraph({
                    spacing: { before: 40, after: 40 },
                    children: runs,
                }));
            });
        }
        else {
            children.push(new Paragraph({
                children: [
                    createText('Faculty Member, '),
                    new TextRun({
                        text: 'faculty@tce.edu',
                        font: 'Arial',
                        size: 22,
                        color: '0000FF',
                        underline: {
                            type: UnderlineType.SINGLE,
                        },
                    }),
                ],
            }));
        }
    }
    return { header, footer, children };
}
export async function generateDocxDocument(course, options) {
    const { header, footer, children } = buildCourseDocxElements(course, options);
    const doc = new Document({
        styles: {
            default: {
                document: {
                    run: {
                        font: 'Arial',
                        size: 22,
                        color: '000000',
                    },
                },
            },
        },
        sections: [
            {
                properties: {
                    page: {
                        margin: {
                            top: 850, bottom: 850, left: 850, right: 850,
                        },
                    },
                },
                headers: {
                    default: header,
                },
                footers: {
                    default: footer,
                },
                children,
            },
        ],
    });
    return Packer.toBuffer(doc);
}
export async function generateMergedCoursesDocx(courses, metadata) {
    if (!courses || courses.length === 0) {
        throw new Error('No courses provided for merged document.');
    }
    const courseSections = courses.map((course) => {
        const { header, footer, children } = buildCourseDocxElements(course, metadata);
        return {
            properties: {
                page: {
                    margin: {
                        top: 850, bottom: 850, left: 850, right: 850,
                    },
                },
            },
            headers: {
                default: header,
            },
            footers: {
                default: footer,
            },
            children,
        };
    });
    let sections = courseSections;
    if (metadata.includeImcaFrontPages) {
        const { buildImcaFrontPagesDocxSections } = await import('./imcaFrontPagesGenerator.js');
        const frontSections = buildImcaFrontPagesDocxSections(courses, metadata);
        sections = [...frontSections, ...courseSections];
    }
    const doc = new Document({
        styles: {
            default: {
                document: {
                    run: {
                        font: 'Arial',
                        size: 22,
                        color: '000000',
                    },
                },
            },
        },
        sections,
    });
    return Packer.toBuffer(doc);
}
// Programme Compilation Bundle Generator
export async function generateProgrammeBundleDocx(bundleData) {
    const { programmeCode, programmeName, regulationYear, annexureNo, courses } = bundleData;
    const pCode = (programmeCode || '').toUpperCase();
    const acadYear = `${regulationYear}-${(regulationYear + 1).toString().slice(-2)}`;
    const headerText = (pCode === 'EL' || pCode === 'EV')
        ? `B.Tech. Electronics Engineering (VLSI Design and Technology) Program ${acadYear}`
        : pCode === 'AM'
            ? `B.E. CSE (AIML) Degree Program ${acadYear}`
            : pCode === 'IM'
                ? `Integrated MCA (iMCA) Degree Program ${acadYear}`
                : `${programmeCode} Degree Program ${acadYear}`;
    const header = new Header({
        children: [
            new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [createText(headerText, { size: 22 })],
            }),
        ],
    });
    const footer = new Footer({
        children: [
            new Paragraph({
                alignment: AlignmentType.BOTH,
                tabStops: [
                    {
                        type: 'right',
                        position: 9500,
                    },
                ],
                children: [
                    createText('Passed in BoS Meeting 30.05.2026', { size: 17 }),
                    new TextRun({ text: '\t' }),
                    createText('Approved in 71st Academic council meeting 27.06.2026', { size: 17 }),
                ],
            }),
        ],
    });
    // Front / Cover Page
    const coverChildren = [
        new Paragraph({ spacing: { before: 2000 } }),
        new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 400 },
            children: [createText(`ANNEXURE ${annexureNo}`, { bold: true, size: 32 })],
        }),
        new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 300 },
            children: [createText('CURRICULUM AND SYLLABI', { bold: true, size: 28 })],
        }),
        new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 500 },
            children: [createText(`FOR ${programmeName.toUpperCase()} (${programmeCode})`, { bold: true, size: 26 })],
        }),
        new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 400 },
            children: [
                createText(`FOR THE STUDENTS ADMITTED FROM THE ACADEMIC YEAR ${regulationYear}–${(regulationYear + 1).toString().slice(-2)} ONWARDS`, { bold: true, size: 22 }),
            ],
        }),
        new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 1000 },
            children: [createText('Approved in 71st Academic Council Meeting 27.06.2026', { italics: true, size: 20 })],
        }),
    ];
    const unifiedChildren = [...coverChildren];
    for (const course of courses) {
        unifiedChildren.push(new Paragraph({ pageBreakBefore: true }));
        const titleText = (course.courseName || '').toUpperCase();
        const subtitleFormatted = course.courseSubtitle?.trim()
            ? (course.courseSubtitle.trim().startsWith('(') && course.courseSubtitle.trim().endsWith(')')
                ? course.courseSubtitle.trim()
                : `(${course.courseSubtitle.trim()})`)
            : '';
        const isTcp = course.courseType === 'TCP';
        unifiedChildren.push(new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
                new TableRow({
                    children: [
                        createCell(course.courseCode, { bold: true, widthPercent: isTcp ? 16 : 18, align: AlignmentType.CENTER }),
                        subtitleFormatted
                            ? new TableCell({
                                borders: cellBorders,
                                width: { size: isTcp ? 38 : 44, type: WidthType.PERCENTAGE },
                                children: [
                                    new Paragraph({
                                        alignment: AlignmentType.CENTER,
                                        children: [createText(titleText, { bold: true, size: 22 })],
                                    }),
                                    new Paragraph({
                                        alignment: AlignmentType.CENTER,
                                        spacing: { before: 40 },
                                        children: [createText(subtitleFormatted, { bold: false, size: 17 })],
                                    }),
                                ],
                            })
                            : createCell(titleText, { bold: true, widthPercent: isTcp ? 38 : 44, align: AlignmentType.CENTER }),
                        createCell('Category', { widthPercent: isTcp ? 12 : 14, align: AlignmentType.CENTER }),
                        createCell('L', { widthPercent: isTcp ? 5 : 6, align: AlignmentType.CENTER }),
                        createCell('T', { widthPercent: isTcp ? 5 : 6, align: AlignmentType.CENTER }),
                        createCell('P', { widthPercent: isTcp ? 5 : 6, align: AlignmentType.CENTER }),
                        createCell('Credits', { widthPercent: isTcp ? 7 : 6, align: AlignmentType.CENTER }),
                        ...(isTcp ? [createCell('TE Type', { widthPercent: 12, align: AlignmentType.CENTER })] : []),
                    ],
                }),
                new TableRow({
                    children: [
                        createCell('', { widthPercent: isTcp ? 16 : 18 }),
                        createCell('', { widthPercent: isTcp ? 38 : 44 }),
                        createCell(resolveCategoryAbbr(course.categoryLetter, course.categoryAbbr, course) || 'PCC', { widthPercent: isTcp ? 12 : 14, align: AlignmentType.CENTER }),
                        createCell(String(course.L), { widthPercent: isTcp ? 5 : 6, align: AlignmentType.CENTER }),
                        createCell(String(course.T), { widthPercent: isTcp ? 5 : 6, align: AlignmentType.CENTER }),
                        createCell(String(course.P), { widthPercent: isTcp ? 5 : 6, align: AlignmentType.CENTER }),
                        createCell(String(course.credits), { bold: true, widthPercent: isTcp ? 7 : 6, align: AlignmentType.CENTER }),
                        ...(isTcp ? [createCell(getDisplayTeType(course.teExamType), { bold: true, widthPercent: 12, align: AlignmentType.CENTER })] : []),
                    ],
                }),
            ],
        }));
        unifiedChildren.push(createLineSpace());
        unifiedChildren.push(createShadedBanner('Preamble'));
        unifiedChildren.push(new Paragraph({ children: [createText(course.preamble || '')] }));
    }
    const bundledDoc = new Document({
        sections: [
            {
                properties: {
                    page: { margin: { top: 1134, bottom: 1134, left: 1134, right: 1134 } },
                },
                headers: { default: header },
                footers: { default: footer },
                children: unifiedChildren,
            },
        ],
    });
    return Packer.toBuffer(bundledDoc);
}
