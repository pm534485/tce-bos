import React, { useState } from 'react';
import { Course, getDisplayTeType, formatDesignerName, formatDesignerDepartment, formatModuleHeading, calculateModuleHours, LAB_OBJECTIVES_LEGEND_TEXT, isPgCourse, resolveCategoryAbbr, formatAssessmentNoteText, isMechanicalCourse, formatNptelResource, formatWebLinkResource } from '@syllabusforge/shared';
import { Download, FileText, Printer, Loader2, AlertCircle, Edit3 } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

interface DocumentPreviewProps {
  course: Course;
  footerConfig?: {
    includeApprovalFooter?: boolean;
    bosMeetingText?: string;
    academicCouncilText?: string;
  };
  onEdit?: () => void;
}

export function getDegreeProgramHeader(course: Course): string {
  let progCode = (course.programmeCode || '').toUpperCase();
  if (!progCode && course.courseCode && course.courseCode.length >= 4) {
    progCode = course.courseCode.substring(2, 4).toUpperCase();
  }

  const progMap: Record<string, string> = {
    'EC': 'B.E. (ECE)',
    'ECE': 'B.E. (ECE)',
    'EE': 'B.E. (EEE)',
    'EEE': 'B.E. (EEE)',
    'CS': 'B.E. (CSE)',
    'CSE': 'B.E. (CSE)',
    'IT': 'B.Tech. (IT)',
    'ME': 'B.E. (MECH)',
    'WR': 'B.E. (Mechanical Engineering - WP)',
    'CE': 'B.E. (CIVIL)',
    'CA': 'MCA',
    'IM': 'Integrated MCA (iMCA)',
    'MCA': 'MCA',
    'CB': 'B.Tech. (CSBS)',
    'AM': 'B.E. CSE (AIML)',
    'MT': 'B.E. (Mechatronics)',
    'DS': 'M.Sc. (Data Science)',
    'PA': 'M.E. (Structural Engg)',
    'PB': 'M.E. (Construction Engg)',
    'PC': 'M.E. (Communication Systems)',
    'PD': 'M.E. (CSE)',
    'EL': 'B.Tech. Electronics Engineering (VLSI Design and Technology)',
    'EV': 'B.Tech. Electronics Engineering (VLSI Design and Technology)',
    'FT': 'B.Tech. (Fashion Technology)',
    'ER': 'B.E. (Electrical and Computer Engg)',
  };

  const regYear = course.regulationYear || 2026;
  const nextYearShort = String(Number(regYear) + 1).slice(2);
  const acadYear = `${regYear}-${nextYearShort}`;

  if (progCode === 'EL' || progCode === 'EV') {
    return `B.Tech. Electronics Engineering (VLSI Design and Technology) Program ${acadYear}`;
  }

  const degree = progMap[progCode] || (progCode ? `B.E. (${progCode})` : 'B.E. (ECE)');

  return `${degree} Degree Program ${acadYear}`;
}

export const DocumentPreview: React.FC<DocumentPreviewProps> = ({ course, footerConfig, onEdit }) => {
  const { user } = useAuth();
  const [downloadingFormat, setDownloadingFormat] = useState<'docx' | 'pdf' | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  const isCoordinatorOrAdmin = user?.role === 'BOS_COORDINATOR' || user?.role === 'ADMIN';
  const showApprovalFooter = isCoordinatorOrAdmin && (footerConfig?.includeApprovalFooter ?? true);

  const headerText = getDegreeProgramHeader(course);
  const titleCaps = (course.courseName || '').toUpperCase();
  const bosMeetingLine = footerConfig?.bosMeetingText || `Passed in BoS Meeting ${course.bosMeetingDate || '30.05.2026'}`;
  const acmMeetingLine = footerConfig?.academicCouncilText || `Approved in 71st Academic council meeting ${course.academicCouncilDate || '27.06.2026'}`;

  const handleDownload = async (format: 'docx' | 'pdf') => {
    try {
      const scheduleItems = course.lectureScheduleItems || [];
      const allowOverTwoPeriods = isMechanicalCourse(course);
      const invalidRows = scheduleItems.filter((x) => {
        const isHeader = !x.moduleNo || !x.moduleNo.includes('.');
        const hasSubtopics = isHeader && scheduleItems.some(sub => sub.moduleNo.startsWith(`${x.moduleNo}.`));
        if (isHeader && hasSubtopics && (x.periods === '' || x.periods === undefined || x.periods === null)) {
          return false;
        }
        const p = Number(x.periods);
        if (allowOverTwoPeriods) {
          return x.periods === '' || x.periods === undefined || x.periods === null || isNaN(p) || !Number.isInteger(p) || p < 1;
        }
        return x.periods !== 1 && x.periods !== 2;
      });
      if (invalidRows.length > 0) {
        setDownloadError(`Export blocked: Some topics need hours (${allowOverTwoPeriods ? '1, 2, or >2' : '1 or 2'}) - ${invalidRows.map(r => r.moduleNo ? `Topic ${r.moduleNo}` : 'Custom topic').join(', ')}.`);
        return;
      }

      setDownloadingFormat(format);
      setDownloadError(null);
      const blob = await api.exportCourseBlob(course, format, {
        includeApprovalFooter: showApprovalFooter,
        bosMeetingText: bosMeetingLine,
        academicCouncilText: acmMeetingLine,
      });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const safeCode = (course.courseCode || 'Course').replace(/[^a-zA-Z0-9_-]/g, '_');
      const safeName = (course.courseName || 'Syllabus').replace(/[^a-zA-Z0-9_-]/g, '_');
      a.download = `${safeCode}_${safeName}.${format}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (err: any) {
      console.error('Download error:', err);
      if (format === 'pdf') {
        handlePrint();
        return;
      }
      setDownloadError(err.message || 'Export failed. Please check network connection.');
    } finally {
      setDownloadingFormat(null);
    }
  };

  const handlePrint = () => {
    const sheetEl = document.querySelector('.document-sheet');
    if (!sheetEl) {
      window.print();
      return;
    }

    // Clone sheet element so we can wrap its content in repeating header/footer print structure
    const clonedSheet = sheetEl.cloneNode(true) as HTMLElement;
    // Remove inline top header and bottom continuous footer from the cloned body so they don't duplicate
    const oldHeader = clonedSheet.querySelector('.print-doc-header');
    if (oldHeader) oldHeader.remove();
    const oldFooter = clonedSheet.querySelector('.print-doc-footer');
    if (oldFooter) oldFooter.remove();

    const originalTitle = document.title;
    document.title = '';

    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (!doc) {
      document.title = originalTitle;
      window.print();
      return;
    }

    doc.open();
    doc.write(`<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<title></title>
<style>
  @page {
    size: A4 portrait;
    margin: 0;
  }
  *, *::before, *::after {
    box-sizing: border-box;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
    color-adjust: exact !important;
  }
  body {
    font-family: Arial, Helvetica, sans-serif;
    font-size: 11pt;
    line-height: 1.3;
    color: #000000;
    margin: 0;
    padding: 0;
    background: #FFFFFF;
  }
  .fixed-running-header {
    position: fixed;
    top: 10mm;
    left: 18mm;
    right: 18mm;
    width: calc(100% - 36mm);
    text-align: right;
    font-size: 8.5pt;
    font-weight: normal;
    color: #000000;
    font-family: Arial, Helvetica, sans-serif;
    z-index: 9999;
    box-sizing: border-box;
  }
  .fixed-running-footer {
    position: fixed;
    bottom: 10mm;
    left: 18mm;
    right: 18mm;
    width: calc(100% - 36mm);
    font-family: Arial, Helvetica, sans-serif;
    font-size: 8pt;
    color: #000000;
    border-top: 1px solid #000000;
    padding-top: 3.5px;
    display: flex;
    justify-content: space-between;
    z-index: 9999;
    box-sizing: border-box;
  }
  .print-page-wrapper {
    width: 100%;
    border-collapse: collapse;
    border: none !important;
    margin: 0;
    padding: 0;
  }
  .print-page-wrapper > thead {
    display: table-header-group !important;
  }
  .print-page-wrapper > tfoot {
    display: table-footer-group !important;
  }
  .page-header-spacer {
    height: 18mm !important;
    border: none !important;
    padding: 0 !important;
  }
  .page-footer-spacer {
    height: 18mm !important;
    border: none !important;
    padding: 0 !important;
  }
  .print-page-wrapper > tbody > tr > td.page-body-cell,
  .page-body-cell {
    border: none !important;
    padding: 0 18mm !important;
    vertical-align: top;
  }
  .document-sheet {
    width: 100%;
    margin: 0;
    padding: 0;
    border: none !important;
    box-shadow: none !important;
  }
  .section-block {
    margin-top: 12pt !important;
    margin-bottom: 0 !important;
    page-break-inside: avoid;
    break-inside: avoid;
  }
  .document-banner, [class*="bg-[#D9D9D9]"], [class*="bg-slate-"] {
    background-color: #D9D9D9 !important;
    color: #000000 !important;
    font-weight: bold !important;
    font-size: 11pt !important;
    padding: 2.5px 5px !important;
    margin: 0 0 4px 0 !important;
    width: 100% !important;
    box-sizing: border-box !important;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }
  table:not(.print-page-wrapper) {
    width: 100%;
    border-collapse: collapse;
    font-size: 11pt !important;
    margin: 0;
  }
  table:not(.print-page-wrapper) thead {
    display: table-header-group;
  }
  tr {
    page-break-inside: avoid;
    break-inside: avoid;
  }
  table:not(.print-page-wrapper) th, table:not(.print-page-wrapper) td {
    border: 1px solid #000000;
    padding: 1.5px 4px;
    vertical-align: middle;
    color: #000000;
    line-height: 1.2;
    font-size: 11pt !important;
  }
  table:not(.print-page-wrapper) th {
    font-weight: bold;
    background-color: transparent;
    font-size: 11pt !important;
  }
  p, li, .section-p, .syllabus-topic {
    font-family: Arial, Helvetica, sans-serif !important;
    font-size: 11pt !important;
  }
  .text-center { text-align: center; }
  .text-left { text-align: left; }
  .text-right { text-align: right; }
  .text-justify { text-align: justify; }
  .font-bold { font-weight: bold; }
  .font-medium { font-weight: 500; }
  .uppercase { text-transform: uppercase; }
  .w-full { width: 100%; }
  .border-t { border-top: 1px solid #000000 !important; }
  .flex { display: flex; }
  .justify-between { justify-content: space-between; }
  .leading-relaxed { line-height: 1.3; }
  ul.list-disc { padding-left: 18px; margin: 2px 0 0 0; }
  ol.list-decimal { padding-left: 18px; margin: 2px 0 0 0; }
  li { text-align: justify; margin-bottom: 2px; }
  a { color: #0000FF !important; text-decoration: underline !important; }
  button, .glass-btn, .top-action-bar, nav, header {
    display: none !important;
  }
</style>
</head>
<body>
  <div class="fixed-running-header">${headerText}</div>
  ${showApprovalFooter ? `
  <div class="fixed-running-footer">
    <span>${bosMeetingLine}</span>
    <span>${acmMeetingLine}</span>
  </div>
  ` : ''}
  <table class="print-page-wrapper">
    <thead>
      <tr>
        <td class="page-header-spacer"></td>
      </tr>
    </thead>
    ${showApprovalFooter ? `
    <tfoot>
      <tr>
        <td class="page-footer-spacer"></td>
      </tr>
    </tfoot>
    ` : ''}
    <tbody>
      <tr>
        <td class="page-body-cell">
          ${clonedSheet.outerHTML}
        </td>
      </tr>
    </tbody>
  </table>
</body>
</html>`);
    doc.close();

    setTimeout(() => {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
      document.title = originalTitle;
      setTimeout(() => {
        if (document.body.contains(iframe)) {
          document.body.removeChild(iframe);
        }
      }, 1500);
    }, 250);
  };

  // 1. Prerequisites formatting
  const getPrerequisiteList = (prereqs: any): string[] => {
    if (!prereqs) return [];
    if (Array.isArray(prereqs)) {
      return prereqs
        .map(p => {
          if (typeof p === 'string') return p.trim();
          const code = (p.courseCode || '').trim();
          const name = (p.courseName || '').trim();
          if (code && name) return `${code} ${name}`;
          return code || name || '';
        })
        .filter(s => s && s.toLowerCase() !== 'nil');
    }
    if (typeof prereqs === 'string') {
      const trimmed = prereqs.trim();
      if (!trimmed || trimmed.toLowerCase() === 'nil') return [];
      if (trimmed.includes('\n')) {
        return trimmed
          .split('\n')
          .map(s => s.trim().replace(/^[•\-\*–\s]+/, ''))
          .filter(s => s && s.toLowerCase() !== 'nil');
      }
      return [trimmed];
    }
    return [];
  };

  const prereqList = getPrerequisiteList(course.prerequisites);
  const coList = course.courseOutcomes || [];

  // Assessment Pattern Matrix
  const matrix = course.assessmentMatrix || [];
  const isTcp = course.courseType === 'TCP';
  const isPractical = course.courseType === 'PRACTICAL';
  const isBajaj = course.courseType === 'BAJAJ';
  const isOneCreditTheory = !isTcp && !isPractical && !isBajaj && (Number(course.credits) === 1 || course.categoryLetter === '1');
  let totalCol1 = 0;
  let totalCol2 = 0;
  let totalCol3 = 0;
  let totalCol4 = 0;
  let totalCol5 = 0;

  // Bajaj Assessment Pattern
  const bajajPattern = course.bajajAssessmentPattern;
  const bajajTheoryTpsLevels = bajajPattern?.theoryTpsLevels || [1, 2, 3];
  const bajajPracticalTpsLevels = bajajPattern?.practicalTpsLevels || [1, 2, 3];
  const bajajTerminalTpsLevels = bajajPattern?.terminalTpsLevels || [1, 2, 3];
  const bajajCatName = bajajPattern?.catName || 'Assessment CAT – 1';

  const defaultBajajRows: Array<{ coNo: string; theory: Record<number, number>; practical: Record<number, number>; terminal: Record<number, number> }> = [
    { coNo: 'CO1', theory: { 2: 10 }, practical: { 3: 20 }, terminal: { 3: 20 } },
    { coNo: 'CO2', theory: { 2: 5, 3: 15 }, practical: { 3: 20 }, terminal: { 3: 20 } },
    { coNo: 'CO3', theory: { 2: 5, 3: 15 }, practical: { 3: 20 }, terminal: { 3: 20 } },
    { coNo: 'CO4', theory: { 3: 20 }, practical: { 3: 20 }, terminal: { 3: 20 } },
    { coNo: 'CO5', theory: { 2: 5, 3: 10 }, practical: { 3: 10 }, terminal: { 3: 10 } },
    { coNo: 'CO6', theory: { 2: 5, 3: 10 }, practical: { 3: 10 }, terminal: { 3: 10 } },
  ];

  const bajajRows = coList.map((co, idx) => {
    const existing = bajajPattern?.rows?.find(r => r.coNo === co.coNo);
    const fallback = defaultBajajRows[idx] || { theory: {}, practical: {}, terminal: {} };
    return {
      coNo: co.coNo,
      theoryMarks: (existing?.theoryMarks && Object.keys(existing.theoryMarks).length > 0) ? existing.theoryMarks : fallback.theory,
      practicalMarks: (existing?.practicalMarks && Object.keys(existing.practicalMarks).length > 0) ? existing.practicalMarks : fallback.practical,
      terminalMarks: (existing?.terminalMarks && Object.keys(existing.terminalMarks).length > 0) ? existing.terminalMarks : fallback.terminal,
    };
  });

  // Bajaj PO-PSO Mapping rows
  const defaultPoPsoRows = [
    { coNo: 'CO1', po1: 'M', po2: 'L', po8: 'L', po9: 'L', po10: 'L', po11: 'L', po12: 'L', pso1: 'L', pso3: 'L' },
    { coNo: 'CO2', po1: 'S', po2: 'M', po3: 'L', po4: 'L', po8: 'L', po9: 'L', po10: 'L', po11: 'L', po12: 'L', pso2: 'L', pso3: 'L' },
    { coNo: 'CO3', po1: 'S', po2: 'M', po3: 'L', po5: 'S', po8: 'L', po9: 'L', po10: 'L', po11: 'L', po12: 'L', pso1: 'M', pso2: 'L', pso3: 'L' },
    { coNo: 'CO4', po1: 'S', po2: 'M', po3: 'L', po4: 'L', po5: 'S', po6: 'L', po8: 'L', po9: 'L', po10: 'L', po11: 'L', po12: 'L', pso1: 'M', pso2: 'L', pso3: 'L' },
    { coNo: 'CO5', po1: 'S', po2: 'M', po3: 'L', po4: 'L', po6: 'L', po8: 'L', po9: 'L', po10: 'L', po11: 'L', po12: 'L', pso1: 'M', pso3: 'L' },
    { coNo: 'CO6', po1: 'S', po2: 'L', po3: 'L', po4: 'L', po8: 'L', po9: 'L', po10: 'L', po11: 'L', po12: 'L', pso2: 'L', pso3: 'L' },
  ];

  const poPsoRows = coList.map((co, idx) => {
    const existing = (course.poPsoMapping || []).find(r => r.coNo === co.coNo);
    const fallback = defaultPoPsoRows[idx] || {};
    return {
      coNo: co.coNo,
      po1: existing?.po1 || (fallback as any).po1 || '-',
      po2: existing?.po2 || (fallback as any).po2 || '-',
      po3: existing?.po3 || (fallback as any).po3 || '-',
      po4: existing?.po4 || (fallback as any).po4 || '-',
      po5: existing?.po5 || (fallback as any).po5 || '-',
      po6: existing?.po6 || (fallback as any).po6 || '-',
      po7: existing?.po7 || (fallback as any).po7 || '-',
      po8: existing?.po8 || (fallback as any).po8 || '-',
      po9: existing?.po9 || (fallback as any).po9 || '-',
      po10: existing?.po10 || (fallback as any).po10 || '-',
      po11: existing?.po11 || (fallback as any).po11 || '-',
      po12: existing?.po12 || (fallback as any).po12 || '-',
      pso1: existing?.pso1 || (fallback as any).pso1 || '-',
      pso2: existing?.pso2 || (fallback as any).pso2 || '-',
      pso3: existing?.pso3 || (fallback as any).pso3 || '-',
    };
  });

  // Practical Assessment Pattern (Mark Distribution)
  let totalLabCa = 0;
  let totalLabModel = 0;
  let totalLabTerm = 0;

  const labAssessmentRows = coList.map((co) => {
    const row = matrix.find(m => m.coNo === co.coNo);
    const ca = row?.practicalCa && row.practicalCa > 0 ? row.practicalCa : '';
    const model = row?.practicalModel && row.practicalModel > 0 ? row.practicalModel : '';
    const term = row?.terminalExam && row.terminalExam > 0 ? row.terminalExam : (row?.tcpTerminal && row.tcpTerminal > 0 ? row.tcpTerminal : '');

    if (typeof ca === 'number') totalLabCa += ca;
    if (typeof model === 'number') totalLabModel += model;
    if (typeof term === 'number') totalLabTerm += term;

    return { coNo: co.coNo, ca, model, term };
  });

  const assessmentRows = coList.map((co, idx) => {
    const row = matrix.find(m => m.coNo === co.coNo);
    let v1: number | string = '';
    let v2: number | string = '';
    let v3: number | string = '';
    let v4: number | string = '';
    let v5: number | string = '';

    if (row) {
      if (isTcp) {
        v1 = row.theoryCat1 && row.theoryCat1 > 0 ? row.theoryCat1 : '';
        v2 = row.theoryCat2 && row.theoryCat2 > 0 ? row.theoryCat2 : '';
        v3 = row.practicalCa && row.practicalCa > 0 ? row.practicalCa : '';
        v4 = row.practicalModel && row.practicalModel > 0 ? row.practicalModel : '';
        v5 = row.tcpTerminal && row.tcpTerminal > 0 ? row.tcpTerminal : '';
      } else {
        v1 = row.cat1 && row.cat1 > 0 ? row.cat1 : '';
        v2 = row.assignment1 && row.assignment1 > 0 ? row.assignment1 : '';
        v3 = row.cat2 && row.cat2 > 0 ? row.cat2 : '';
        v4 = row.assignment2 && row.assignment2 > 0 ? row.assignment2 : '';
        v5 = row.terminalExam && row.terminalExam > 0 ? row.terminalExam : '';
      }
    } else {
      if (isTcp) {
        if (idx === 0) { v1 = 30; v3 = 10; v4 = 10; v5 = 15; }
        else if (idx === 1) { v1 = 40; v2 = 10; v3 = 15; v4 = 15; v5 = 20; }
        else if (idx === 2) { v1 = 30; v2 = 20; v3 = 25; v4 = 25; v5 = 20; }
        else if (idx === 3) { v2 = 40; v3 = 25; v4 = 25; v5 = 25; }
        else if (idx === 4) { v2 = 15; v3 = 15; v4 = 15; v5 = 10; }
        else if (idx === 5) { v2 = 15; v3 = 10; v4 = 10; v5 = 10; }
      } else {
        if (idx === 0 || idx === 1) { v1 = 30; v2 = 30; v5 = 10; }
        else if (idx === 2) { v1 = 40; v2 = 40; v5 = 20; }
        else if (idx === 3 || idx === 4) { v3 = 30; v4 = 30; v5 = 20; }
        else if (idx === 5) { v3 = 40; v4 = 40; v5 = 20; }
      }
    }

    if (typeof v1 === 'number') totalCol1 += v1;
    if (typeof v2 === 'number') totalCol2 += v2;
    if (typeof v3 === 'number') totalCol3 += v3;
    if (typeof v4 === 'number') totalCol4 += v4;
    if (typeof v5 === 'number') totalCol5 += v5;

    return {
      coNo: co.coNo,
      col1: v1,
      col2: v2,
      col3: v3,
      col4: v4,
      col5: v5,
    };
  });

  // Citation formatting
  const formatCitation = (b: any) => {
    const parts: string[] = [];
    if (b.authors && String(b.authors).trim()) {
      parts.push(String(b.authors).trim().replace(/,\s*$/, ''));
    }
    if (b.title && String(b.title).trim()) {
      let t = String(b.title).trim().replace(/,\s*$/, '');
      const isQuoted =
        (t.startsWith('"') && t.endsWith('"')) ||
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
    if (parts.length === 0) return '';
    return parts.join(', ') + '.';
  };

  const formatNptel = formatNptelResource;
  const formatWebLink = formatWebLinkResource;

  // Helper for experiment objectives (e.g. 1, 3 or 1,2,3,4,13)
  const getExperimentObjectives = (exp: any): string => {
    if (exp.objectiveNos && exp.objectiveNos.length > 0) {
      return exp.objectiveNos.join(', ');
    }
    const objSet = new Set<number>();
    (exp.coNos || []).forEach((cNo: string) => {
      const matched = (course.courseOutcomes || []).find(c => c.coNo === cNo);
      if (matched?.objectiveNo) objSet.add(matched.objectiveNo);
    });
    const sorted = Array.from(objSet).sort((a, b) => a - b);
    return sorted.length > 0 ? sorted.join(', ') : '—';
  };

  // Helper for experiment level (e.g. 1, 2, 3)
  const getExperimentLevelNumber = (exp: any): string => {
    const raw = String(exp.level || 1);
    const match = raw.match(/\d+/);
    return match ? match[0] : '1';
  };

  // Lecture schedule
  let scheduleItems = course.lectureScheduleItems || [];
  if (scheduleItems.length === 0 && (course.modules || []).length > 0) {
    scheduleItems = [];
    (course.modules || []).forEach((mod, modIdx) => {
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
      } else {
        scheduleItems.push({
          moduleNo: modNo,
          topic: mod.mainTopic,
          periods: Number(mod.periods) || 5,
        });
      }
    });
  }

  const totalPeriods = scheduleItems.reduce((acc, item) => acc + (Number(item.periods) || 0), 0);

  return (
    <div className="flex flex-col items-center w-full">
      {/* Top Action Bar */}
      <div className="top-action-bar w-full max-w-5xl flex items-center justify-between pb-4 mb-4 border-b border-slate-200">
        <div className="flex items-center space-x-2">
          <FileText className="w-5 h-5 text-sky-600" />
          <span className="font-semibold text-slate-800 text-sm">
            Institutional Layout Preview ({course.courseType || 'THEORY'})
          </span>
        </div>
        <div className="flex items-center space-x-2">
          {course._id && (
            <button
              onClick={() => {
                if (onEdit) onEdit();
                else window.location.href = `/courses/${course._id}`;
              }}
              className="glass-btn inline-flex items-center space-x-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold text-sky-800 bg-sky-50 border border-sky-300 hover:bg-sky-100 transition-all cursor-pointer shadow-xs"
              title="Edit this syllabus in Course Wizard"
            >
              <Edit3 className="w-3.5 h-3.5 text-sky-600" />
              <span>Edit Syllabus</span>
            </button>
          )}
          <button
            onClick={() => handleDownload('docx')}
            disabled={downloadingFormat !== null}
            className="glass-btn inline-flex items-center space-x-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold text-slate-800 transition-all disabled:opacity-50"
            title="Download formatted Microsoft Word document (.docx)"
          >
            {downloadingFormat === 'docx' ? (
              <Loader2 className="w-3.5 h-3.5 text-blue-600 animate-spin" />
            ) : (
              <Download className="w-3.5 h-3.5 text-blue-600" />
            )}
            <span>{downloadingFormat === 'docx' ? 'Exporting...' : 'Export .docx'}</span>
          </button>
          <button
            onClick={() => handleDownload('pdf')}
            disabled={downloadingFormat !== null}
            className="glass-btn inline-flex items-center space-x-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold text-slate-800 transition-all disabled:opacity-50"
            title="Download formatted institutional PDF document (.pdf)"
          >
            {downloadingFormat === 'pdf' ? (
              <Loader2 className="w-3.5 h-3.5 text-rose-600 animate-spin" />
            ) : (
              <Download className="w-3.5 h-3.5 text-rose-600" />
            )}
            <span>{downloadingFormat === 'pdf' ? 'Exporting...' : 'Export PDF'}</span>
          </button>
          <button
            onClick={handlePrint}
            className="glass-btn inline-flex items-center space-x-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold text-slate-800 transition-all"
            title="Print or save using browser dialog"
          >
            <Printer className="w-3.5 h-3.5 text-slate-700" />
            <span>Print</span>
          </button>
        </div>
      </div>

      {downloadError && (
        <div className="w-full max-w-5xl mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{downloadError}</span>
          </div>
          <button
            onClick={() => setDownloadError(null)}
            className="text-xs font-bold text-rose-800 hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* CONTINUOUS DOCUMENT CONTAINER (Continuous layout matching reference PDF without artificial page gaps) */}
      <div className="document-sheet bg-white p-10 sm:p-14 rounded-xl shadow-lg border border-slate-300 text-slate-900 select-text font-['Arial',sans-serif] text-[11pt] leading-[1.35] w-full max-w-5xl space-y-2">
        {/* Running Top Right Header */}
        <div className="print-doc-header text-right text-[11pt] font-normal text-slate-800 mb-2">
          {headerText}
        </div>

        {/* 1. Header Table */}
        {isBajaj ? (
          <table className="w-full border-collapse border border-black mb-0 text-xs">
            <tbody>
              <tr>
                <td rowSpan={3} className="w-[16%] font-bold text-center align-middle border border-black p-2 text-sm">
                  {course.courseCode || '______'}
                </td>
                <td rowSpan={3} className="w-[40%] font-bold text-center align-middle border border-black p-2 text-sm uppercase">
                  <div>{titleCaps || '____________________'}</div>
                  {course.courseSubtitle && course.courseSubtitle.trim() && (
                    <div className="text-[11px] font-normal normal-case text-slate-700 mt-0.5 tracking-normal">
                      {course.courseSubtitle.trim().startsWith('(') && course.courseSubtitle.trim().endsWith(')')
                        ? course.courseSubtitle.trim()
                        : `(${course.courseSubtitle.trim()})`}
                    </div>
                  )}
                </td>
                <td className="text-center border border-black p-1.5 w-[12%]">Category</td>
                <td className="text-center border border-black p-1.5 w-[5%]">L</td>
                <td className="text-center border border-black p-1.5 w-[5%]">T</td>
                <td className="text-center border border-black p-1.5 w-[5%]">P</td>
                <td rowSpan={2} className="text-center font-bold border border-black p-1.5 w-[7%] align-middle">C</td>
                <td rowSpan={2} className="text-center font-bold border border-black p-1.5 w-[10%] align-middle">Total<br />Hours</td>
              </tr>
              <tr>
                <td className="text-center border border-black p-1.5">{resolveCategoryAbbr(course.categoryLetter, course.categoryAbbr, course) || 'PCC'}</td>
                <td className="text-center border border-black p-1.5">{course.L !== undefined && course.L !== null ? course.L : 0}</td>
                <td className="text-center border border-black p-1.5">{course.T !== undefined && course.T !== null ? course.T : 0}</td>
                <td className="text-center border border-black p-1.5">{course.P !== undefined && course.P !== null ? course.P : 0}</td>
              </tr>
              <tr>
                <td className="text-center font-bold border border-black p-1.5">Hours</td>
                <td className="text-center border border-black p-1.5">{(Number(course.L) || 0) * 14}</td>
                <td className="text-center border border-black p-1.5">{(Number(course.T) || 0) * 14}</td>
                <td className="text-center border border-black p-1.5">{(Number(course.P) || 0) * 14}</td>
                <td className="text-center font-bold border border-black p-1.5">{course.credits !== undefined && course.credits !== null ? course.credits : 0}</td>
                <td className="text-center font-bold border border-black p-1.5">{((Number(course.L) || 0) + (Number(course.T) || 0) + (Number(course.P) || 0)) * 14}</td>
              </tr>
            </tbody>
          </table>
        ) : (
          <table className="w-full border-collapse border border-black mb-0 text-xs">
            <tbody>
              <tr>
                <td rowSpan={2} className={`${isTcp ? 'w-[16%]' : 'w-[18%]'} font-bold text-center align-middle border border-black p-2 text-sm`}>
                  {course.courseCode || '______'}
                </td>
                <td rowSpan={2} className={`${isTcp ? 'w-[38%]' : 'w-[44%]'} font-bold text-center align-middle border border-black p-2 text-sm`}>
                  <div className="uppercase">{titleCaps || '____________________'}</div>
                  {course.courseSubtitle && course.courseSubtitle.trim() && (
                    <div className="text-[11px] font-normal normal-case text-slate-700 mt-0.5 tracking-normal">
                      {course.courseSubtitle.trim().startsWith('(') && course.courseSubtitle.trim().endsWith(')')
                        ? course.courseSubtitle.trim()
                        : `(${course.courseSubtitle.trim()})`}
                    </div>
                  )}
                </td>
                <td className={`text-center border border-black p-1.5 ${isTcp ? 'w-[12%]' : 'w-[14%]'}`}>Category</td>
                <td className={`text-center border border-black p-1.5 ${isTcp ? 'w-[5%]' : 'w-[6%]'}`}>L</td>
                <td className={`text-center border border-black p-1.5 ${isTcp ? 'w-[5%]' : 'w-[6%]'}`}>T</td>
                <td className={`text-center border border-black p-1.5 ${isTcp ? 'w-[5%]' : 'w-[6%]'}`}>P</td>
                <td className={`text-center border border-black p-1.5 ${isTcp ? 'w-[7%]' : 'w-[6%]'}`}>Credits</td>
                {isTcp && (
                  <td className="text-center border border-black p-1.5 w-[12%]">TE Type</td>
                )}
              </tr>
              <tr>
                <td className="text-center border border-black p-1.5">{resolveCategoryAbbr(course.categoryLetter, course.categoryAbbr, course) || '—'}</td>
                <td className="text-center border border-black p-1.5">{course.L !== undefined && course.L !== null ? course.L : '_'}</td>
                <td className="text-center border border-black p-1.5">{course.T !== undefined && course.T !== null ? course.T : '_'}</td>
                <td className="text-center border border-black p-1.5">{course.P !== undefined && course.P !== null ? course.P : '_'}</td>
                <td className="text-center font-bold border border-black p-1.5">{course.credits !== undefined && course.credits !== null ? course.credits : '_'}</td>
                {isTcp && (
                  <td className="text-center font-bold border border-black p-1.5">{getDisplayTeType(course.teExamType)}</td>
                )}
              </tr>
            </tbody>
          </table>
        )}

        {/* Preamble */}
        <div className="section-block">
          <div className="document-banner bg-[#D9D9D9] font-bold px-2 py-0.5 text-black text-xs sm:text-sm w-full mb-1 print:bg-[#D9D9D9]">
            Preamble
          </div>
          <p className="text-justify text-xs leading-relaxed text-black mt-0.5 mb-0">
            {course.preamble || ''}
          </p>
        </div>

        {/* Prerequisite */}
        <div className="section-block">
          <div className="document-banner bg-[#D9D9D9] font-bold px-2 py-0.5 text-black text-xs sm:text-sm w-full mb-1 print:bg-[#D9D9D9]">
            Prerequisite
          </div>
          {prereqList.length > 0 ? (
            <ul className="list-disc pl-5 text-xs text-black mt-0.5 mb-0 space-y-0.5">
              {prereqList.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-black mt-0.5 mb-0">
              Nil
            </p>
          )}
        </div>

        {/* Course Outcomes */}
        <div className="section-block">
          <div className="document-banner bg-[#D9D9D9] font-bold px-2 py-0.5 text-black text-xs sm:text-sm w-full mb-1 print:bg-[#D9D9D9]">
            Course Outcomes
          </div>
          {!isBajaj && (
            <p className="text-xs text-black mt-0.5 mb-1">
              On the successful completion of the course, students will be able to
            </p>
          )}
          {isBajaj ? (
            <table className="w-full border-collapse border border-black mb-0 text-xs">
              <thead>
                <tr className="border-b border-black">
                  <th className="border border-black p-1.5 text-center w-[10%]">CO#</th>
                  <th className="border border-black p-1.5 text-left w-[52%]">Course Outcomes</th>
                  <th className="border border-black p-1.5 text-center w-[16%]">TCE<br />Proficiency Scale</th>
                  <th className="border border-black p-1.5 text-center w-[11%]">Expected<br />Proficiency in %</th>
                  <th className="border border-black p-1.5 text-center w-[11%]">Expected<br />Attainment Level %</th>
                </tr>
              </thead>
              <tbody>
                {coList.map(co => (
                  <tr key={co.coNo} className="border-b border-black">
                    <td className="border border-black p-1.5 text-center font-bold">{co.coNo}</td>
                    <td className="border border-black p-1.5 text-left">{co.statement}</td>
                    <td className="border border-black p-1.5 text-center font-semibold">TPS{co.tpsLevel || 3}</td>
                    <td className="border border-black p-1.5 text-center">{co.expectedProficiency !== undefined ? co.expectedProficiency : 70}</td>
                    <td className="border border-black p-1.5 text-center">{co.expectedAttainment !== undefined ? co.expectedAttainment : 60}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (() => {
            const isPg = isPgCourse(course);
            return (
              <table className="w-full border-collapse border border-black mb-0 text-xs">
                <thead>
                  <tr className="border-b border-black">
                    <th className="border border-black p-1 text-center w-[7%]">No.</th>
                    <th className={`border border-black p-1 text-left ${isPg ? 'w-[55%]' : 'w-[44%]'}`}>Course Outcome</th>
                    <th className={`border border-black p-1 text-center ${isPg ? 'w-[13%]' : 'w-[11%]'}`}>TCE<br />Proficiency Scale</th>
                    {!isPg && (
                      <th className="border border-black p-1 text-center w-[14%]">Performance<br />Indicator</th>
                    )}
                    <th className={`border border-black p-1 text-center ${isPg ? 'w-[10%]' : 'w-[8%]'}`}>CO<br />Weightage</th>
                    <th className={`border border-black p-1 text-center ${isPg ? 'w-[9%]' : 'w-[10%]'}`}>SDG<br />Addressed</th>
                    <th className="border border-black p-1 text-center w-[6%]">SDG<br />Level</th>
                  </tr>
                </thead>
                <tbody>
                  {coList.map(co => (
                    <tr key={co.coNo} className="border-b border-black">
                      <td className="border border-black p-1.5 text-center font-bold">{co.coNo}</td>
                      <td className="border border-black p-1.5 text-left">{co.statement}</td>
                      <td className="border border-black p-1 text-center">TPS{co.tpsLevel}</td>
                      {!isPg && (
                        <td className="border border-black p-1.5 text-center">{co.pi}</td>
                      )}
                      <td className="border border-black p-1 text-center">{co.weightage !== undefined && co.weightage !== null ? co.weightage : (co.objectiveNo !== undefined ? co.objectiveNo : '')}</td>
                      <td className="border border-black p-1.5 text-center">{co.sdgNo && co.sdgNo !== 'NC' ? (String(co.sdgNo).includes(',') ? `SDGs ${co.sdgNo}` : `SDG ${co.sdgNo}`) : 'NC'}</td>
                      <td className="border border-black p-1.5 text-center">{co.sdgLevel !== undefined ? co.sdgLevel : ''}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            );
          })()}
        </div>

        {/* Bajaj Mapping with Programme Outcomes Table */}
        {isBajaj && (
          <div className="section-block">
            <div className="document-banner bg-[#D9D9D9] font-bold px-2 py-1 text-black text-xs sm:text-sm w-full mb-1.5 print:bg-[#D9D9D9]">
              Mapping with Programme Outcomes
            </div>
            <table className="w-full border-collapse border border-black mb-0 text-xs table-fixed">
              <thead>
                <tr className="border-b border-black">
                  <th className="border border-black p-1 text-center font-bold w-[7%]">COs</th>
                  <th className="border border-black p-1 text-center font-bold">PO 1</th>
                  <th className="border border-black p-1 text-center font-bold">PO 2</th>
                  <th className="border border-black p-1 text-center font-bold">PO 3</th>
                  <th className="border border-black p-1 text-center font-bold">PO 4</th>
                  <th className="border border-black p-1 text-center font-bold">PO 5</th>
                  <th className="border border-black p-1 text-center font-bold">PO 6</th>
                  <th className="border border-black p-1 text-center font-bold">PO 7</th>
                  <th className="border border-black p-1 text-center font-bold">PO 8</th>
                  <th className="border border-black p-1 text-center font-bold">PO 9</th>
                  <th className="border border-black p-1 text-center font-bold">PO 10</th>
                  <th className="border border-black p-1 text-center font-bold">PO 11</th>
                  <th className="border border-black p-1 text-center font-bold">PO 12</th>
                  <th className="border border-black p-1 text-center font-bold">PSO 1</th>
                  <th className="border border-black p-1 text-center font-bold">PSO 2</th>
                  <th className="border border-black p-1 text-center font-bold">PSO 3</th>
                </tr>
              </thead>
              <tbody>
                {poPsoRows.map(row => (
                  <tr key={row.coNo} className="border-b border-black">
                    <td className="border border-black p-1 text-center font-bold">{row.coNo}</td>
                    <td className="border border-black p-1 text-center">{row.po1}</td>
                    <td className="border border-black p-1 text-center">{row.po2}</td>
                    <td className="border border-black p-1 text-center">{row.po3}</td>
                    <td className="border border-black p-1 text-center">{row.po4}</td>
                    <td className="border border-black p-1 text-center">{row.po5}</td>
                    <td className="border border-black p-1 text-center">{row.po6}</td>
                    <td className="border border-black p-1 text-center">{row.po7}</td>
                    <td className="border border-black p-1 text-center">{row.po8}</td>
                    <td className="border border-black p-1 text-center">{row.po9}</td>
                    <td className="border border-black p-1 text-center">{row.po10}</td>
                    <td className="border border-black p-1 text-center">{row.po11}</td>
                    <td className="border border-black p-1 text-center">{row.po12}</td>
                    <td className="border border-black p-1 text-center">{row.pso1}</td>
                    <td className="border border-black p-1 text-center">{row.pso2}</td>
                    <td className="border border-black p-1 text-center">{row.pso3}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="text-xs text-black mt-1 font-semibold">
              S- Strong; M-Medium; L-Low
            </div>
          </div>
        )}

        {/* Assessment Pattern */}
        {isBajaj ? (
          <div className="section-block">
            <div className="document-banner bg-[#D9D9D9] font-bold px-2 py-1 text-black text-xs sm:text-sm w-full mb-1.5 print:bg-[#D9D9D9]">
              Assessment Pattern
            </div>
            <table className="w-full border-collapse border border-black mb-0 text-xs table-fixed">
              <thead>
                <tr>
                  <th rowSpan={3} className="border border-black p-1 text-center align-middle font-bold w-[10%]">CO</th>
                  <th colSpan={bajajTheoryTpsLevels.length + bajajPracticalTpsLevels.length} className="border border-black p-1 text-center font-bold">
                    {bajajCatName}
                  </th>
                  <th colSpan={bajajTerminalTpsLevels.length} className="border border-black p-1 text-center font-bold">
                    Terminal Exam Practical
                  </th>
                </tr>
                <tr>
                  <th colSpan={bajajTheoryTpsLevels.length} className="border border-black p-1 text-center font-bold">Theory</th>
                  <th colSpan={bajajPracticalTpsLevels.length} className="border border-black p-1 text-center font-bold">Practical</th>
                  <th colSpan={bajajTerminalTpsLevels.length} className="border border-black p-1 text-center font-bold">Practical</th>
                </tr>
                <tr>
                  {bajajTheoryTpsLevels.map(lvl => (
                    <th key={`th-${lvl}`} className="border border-black p-1 text-center font-bold text-[10px]">{lvl}</th>
                  ))}
                  {bajajPracticalTpsLevels.map(lvl => (
                    <th key={`pr-${lvl}`} className="border border-black p-1 text-center font-bold text-[10px]">{lvl}</th>
                  ))}
                  {bajajTerminalTpsLevels.map(lvl => (
                    <th key={`te-${lvl}`} className="border border-black p-1 text-center font-bold text-[10px]">{lvl}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {bajajRows.map(r => (
                  <tr key={r.coNo} className="border-b border-black">
                    <td className="border border-black p-1 text-center font-bold">{r.coNo}</td>
                    {bajajTheoryTpsLevels.map(lvl => (
                      <td key={`th-${lvl}`} className="border border-black p-1 text-center">
                        {r.theoryMarks[lvl] && r.theoryMarks[lvl] > 0 ? r.theoryMarks[lvl] : ''}
                      </td>
                    ))}
                    {bajajPracticalTpsLevels.map(lvl => (
                      <td key={`pr-${lvl}`} className="border border-black p-1 text-center">
                        {r.practicalMarks[lvl] && r.practicalMarks[lvl] > 0 ? r.practicalMarks[lvl] : ''}
                      </td>
                    ))}
                    {bajajTerminalTpsLevels.map(lvl => (
                      <td key={`te-${lvl}`} className="border border-black p-1 text-center">
                        {r.terminalMarks[lvl] && r.terminalMarks[lvl] > 0 ? r.terminalMarks[lvl] : ''}
                      </td>
                    ))}
                  </tr>
                ))}
                <tr className="font-bold border-t border-black">
                  <td className="border border-black p-1 text-center font-bold">Total</td>
                  {bajajTheoryTpsLevels.map(lvl => {
                    const sum = bajajRows.reduce((acc, r) => acc + (Number(r.theoryMarks[lvl]) || 0), 0);
                    return (
                      <td key={`tot-th-${lvl}`} className="border border-black p-1 text-center font-bold">
                        {sum > 0 ? sum : ''}
                      </td>
                    );
                  })}
                  {bajajPracticalTpsLevels.map(lvl => {
                    const sum = bajajRows.reduce((acc, r) => acc + (Number(r.practicalMarks[lvl]) || 0), 0);
                    return (
                      <td key={`tot-pr-${lvl}`} className="border border-black p-1 text-center font-bold">
                        {sum > 0 ? sum : ''}
                      </td>
                    );
                  })}
                  {bajajTerminalTpsLevels.map(lvl => {
                    const sum = bajajRows.reduce((acc, r) => acc + (Number(r.terminalMarks[lvl]) || 0), 0);
                    return (
                      <td key={`tot-te-${lvl}`} className="border border-black p-1 text-center font-bold">
                        {sum > 0 ? sum : ''}
                      </td>
                    );
                  })}
                </tr>
              </tbody>
            </table>
          </div>
        ) : isPractical ? (
          <div className="section-block">
            <div className="document-banner bg-[#D9D9D9] font-bold px-2 py-1 text-black text-xs sm:text-sm w-full mb-1 text-left print:bg-[#D9D9D9]">
              Assessment Pattern
            </div>
            <table className="w-full border-collapse border border-black mb-0 text-xs table-fixed">
              <thead>
                <tr>
                  <th rowSpan={3} className="border border-black p-1.5 text-center align-middle font-bold w-[16%]">CO</th>
                  <th colSpan={2} className="border border-black p-1.5 text-center font-bold">Practical</th>
                  <th rowSpan={2} className="border border-black p-1.5 text-center align-middle font-bold w-[28%]">
                    Terminal Exam<br />(Practical)
                  </th>
                </tr>
                <tr>
                  <th className="border border-black p-1.5 text-center font-bold w-[28%]">Practical CA (OCR)</th>
                  <th className="border border-black p-1.5 text-center font-bold w-[28%]">Model Test CO-wise</th>
                </tr>
                <tr>
                  <th className="border border-black p-1 text-center font-bold text-[10px]">% of Marks</th>
                  <th className="border border-black p-1 text-center font-bold text-[10px]">% of Marks</th>
                  <th className="border border-black p-1 text-center font-bold text-[10px]">% of Marks</th>
                </tr>
              </thead>
              <tbody>
                {labAssessmentRows.map(row => (
                  <tr key={row.coNo} className="border-b border-black">
                    <td className="border border-black p-1.5 text-left font-bold pl-3">{row.coNo}</td>
                    <td className="border border-black p-1.5 text-center">{row.ca}</td>
                    <td className="border border-black p-1.5 text-center">{row.model}</td>
                    <td className="border border-black p-1.5 text-center">{row.term}</td>
                  </tr>
                ))}
                <tr>
                  <td className="border border-black p-1.5 text-left font-bold pl-3">Total</td>
                  <td className="border border-black p-1.5 text-center font-bold">{totalLabCa || 100}%</td>
                  <td className="border border-black p-1.5 text-center font-bold">{totalLabModel || 100}%</td>
                  <td className="border border-black p-1.5 text-center font-bold">{totalLabTerm || 100}%</td>
                </tr>
              </tbody>
            </table>
          </div>
        ) : isOneCreditTheory ? (
          <div className="section-block">
            <div className="document-banner bg-[#D9D9D9] font-bold px-2 py-1 text-black text-xs sm:text-sm w-full mb-1.5 print:bg-[#D9D9D9]">
              Assessment Pattern
            </div>
            <table className="w-full border-collapse border border-black mb-0 text-xs">
              <thead>
                <tr>
                  <th rowSpan={2} className="border border-black p-1.5 text-center align-middle w-[20%]">CO</th>
                  <th className="border border-black p-1.5 text-center w-[40%]">Continuous Assessment Test (CAT)</th>
                  <th className="border border-black p-1.5 text-center w-[40%]">Terminal Examination</th>
                </tr>
                <tr>
                  <th className="border border-black p-1 text-center font-bold text-[10px]">% of Marks</th>
                  <th className="border border-black p-1 text-center font-bold text-[10px]">% of Marks</th>
                </tr>
              </thead>
              <tbody>
                {coList.map(co => {
                  const row = matrix.find(m => m.coNo === co.coNo);
                  const c1 = row?.cat1 && row.cat1 > 0 ? row.cat1 : '';
                  const c2 = row?.terminalExam && row.terminalExam > 0 ? row.terminalExam : '';
                  return (
                    <tr key={co.coNo} className="border-b border-black">
                      <td className="border border-black p-1.5 text-center font-bold">{co.coNo}</td>
                      <td className="border border-black p-1.5 text-center">{c1}</td>
                      <td className="border border-black p-1.5 text-center">{c2}</td>
                    </tr>
                  );
                })}
                <tr>
                  <td className="border border-black p-1.5 text-center font-bold">Total</td>
                  <td className="border border-black p-1.5 text-center font-bold">
                    {coList.reduce((acc, co) => {
                      const row = matrix.find(m => m.coNo === co.coNo);
                      return acc + (Number(row?.cat1) || 0);
                    }, 0) || 100}%
                  </td>
                  <td className="border border-black p-1.5 text-center font-bold">
                    {coList.reduce((acc, co) => {
                      const row = matrix.find(m => m.coNo === co.coNo);
                      return acc + (Number(row?.terminalExam) || 0);
                    }, 0) || 100}%
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        ) : (
          <div className="section-block">
            <div className="document-banner bg-[#D9D9D9] font-bold px-2 py-1 text-black text-xs sm:text-sm w-full mb-1.5 print:bg-[#D9D9D9]">
              Assessment Pattern
            </div>
            <table className="w-full border-collapse border border-black mb-0 text-xs">
              <thead>
                <tr>
                  <th rowSpan={2} className="border border-black p-1.5 text-center align-middle w-[10%]">CO</th>
                  <th className="border border-black p-1.5 text-center w-[18%]">{isTcp ? 'Theory CAT1' : 'CAT1'}</th>
                  <th className="border border-black p-1.5 text-center w-[18%]">{isTcp ? 'Theory CAT2' : 'Assignment 1'}</th>
                  <th className="border border-black p-1.5 text-center w-[18%]">{isTcp ? 'Practical CA (OCR)' : 'CAT2'}</th>
                  <th className="border border-black p-1.5 text-center w-[18%]">{isTcp ? 'Model Test' : 'Assignment 2'}</th>
                  <th className="border border-black p-1.5 text-center w-[18%]">Terminal Exam</th>
                </tr>
                <tr>
                  <th className="border border-black p-1 text-center font-bold text-[10px]">% of Marks</th>
                  <th className="border border-black p-1 text-center font-bold text-[10px]">% of Marks</th>
                  <th className="border border-black p-1 text-center font-bold text-[10px]">% of Marks</th>
                  <th className="border border-black p-1 text-center font-bold text-[10px]">% of Marks</th>
                  <th className="border border-black p-1 text-center font-bold text-[10px]">% of Marks</th>
                </tr>
              </thead>
              <tbody>
                {assessmentRows.map(row => (
                  <tr key={row.coNo} className="border-b border-black">
                    <td className="border border-black p-1.5 text-center font-bold">{row.coNo}</td>
                    <td className="border border-black p-1.5 text-center">{row.col1}</td>
                    <td className="border border-black p-1.5 text-center">{row.col2}</td>
                    <td className="border border-black p-1.5 text-center">{row.col3}</td>
                    <td className="border border-black p-1.5 text-center">{row.col4}</td>
                    <td className="border border-black p-1.5 text-center">{row.col5}</td>
                  </tr>
                ))}
                <tr>
                  <td className="border border-black p-1.5 text-center font-bold">Total</td>
                  <td className="border border-black p-1.5 text-center font-bold">{totalCol1 || 100}</td>
                  <td className="border border-black p-1.5 text-center font-bold">{totalCol2 || 100}</td>
                  <td className="border border-black p-1.5 text-center font-bold">{totalCol3 || 100}</td>
                  <td className="border border-black p-1.5 text-center font-bold">{totalCol4 || 100}</td>
                  <td className="border border-black p-1.5 text-center font-bold">{totalCol5 || 100}</td>
                </tr>
              </tbody>
            </table>
          </div>
        )}

        {formatAssessmentNoteText(course.assessmentNote) && (
          <div className="mt-1.5 text-xs text-black leading-snug">
            <strong>Note:</strong> {formatAssessmentNoteText(course.assessmentNote)}
          </div>
        )}

        {/* Syllabus (Theory/TCP) OR List of Experiments with CO Mapping (Practical) */}
        {/* Syllabus */}
        {isBajaj ? (
          <div className="section-block">
            <div className="document-banner bg-[#D9D9D9] font-bold px-2 py-0.5 text-black text-xs sm:text-sm w-full mb-1 print:bg-[#D9D9D9]">
              Syllabus
            </div>

            {/* Theory */}
            <div>
              <div className="font-bold text-xs text-black mb-1">
                Theory ({((Number(course.L) || 0) * 14)} Hours):
              </div>
              {(course.modules && course.modules.length > 0) ? (
                <div className="space-y-1.5">
                  {course.modules.map((mod, idx) => {
                    const heading = formatModuleHeading(mod, idx);
                    const totalTheoryHours = Number(course.L) ? Number(course.L) * 14 : undefined;
                    const calculatedHours = calculateModuleHours(mod, scheduleItems, totalTheoryHours, course.modules.length);
                    const hoursText = calculatedHours > 0 ? `${calculatedHours} Hours` : '';
                    return (
                      <div key={idx} className="text-xs leading-snug">
                        <div className="flex justify-between items-baseline font-bold text-black border-b border-dotted border-slate-300 pb-0.5 mb-0.5">
                          <span className="font-bold text-black">{heading}</span>
                          {hoursText && <span className="text-right font-bold text-black ml-2 shrink-0">{hoursText}</span>}
                        </div>
                        <div className="text-black text-justify pl-1">
                          {Array.isArray(mod.subtopics) ? mod.subtopics.join(' – ') : ''}
                        </div>
                      </div>
                    );
                  })}
                  <div className="text-xs font-bold text-right pt-0.5">
                    Total Theory: {((Number(course.L) || 0) * 14)} Hours
                  </div>
                </div>
              ) : (
                <div className="text-xs italic text-slate-500 py-0.5">No theory modules added yet.</div>
              )}
            </div>

            {/* Practical Experiments */}
            <div className="mt-3">
              <div className="font-bold text-xs text-black mb-1">
                Practical Experiments: ({((Number(course.P) || 0) * 14)} Hours)
              </div>
              {(course.experiments && course.experiments.length > 0) ? (
                <div>
                  <ol className="list-decimal pl-5 space-y-1 text-xs text-black">
                    {course.experiments.map((exp, idx) => (
                      <li key={idx} className="text-justify">
                        {exp.name}
                        {exp.hours ? ` (${exp.hours})` : ''}
                      </li>
                    ))}
                  </ol>
                  <div className="text-xs font-bold text-right pt-1">
                    Total: {(((Number(course.L) || 0) + (Number(course.P) || 0)) * 14)} Hours
                  </div>
                </div>
              ) : (
                <div className="text-xs italic text-slate-500 py-0.5">No practical experiments added yet.</div>
              )}
            </div>
          </div>
        ) : isPractical ? (
          <div className="section-block">
            <div className="document-banner bg-[#D9D9D9] font-bold px-2 py-1 text-black text-xs sm:text-sm w-full mb-1.5 print:bg-[#D9D9D9]">
              List of Experiments with CO Mapping
            </div>
            <div className="h-2" />
            {(course.experiments && course.experiments.length > 0) ? (() => {
              const practicalHasHours = (course.experiments || []).some(e => e.hours !== undefined && e.hours !== null);
              const practicalTotalHours = (course.experiments || []).reduce((sum, e) => sum + (Number(e.hours) || 0), 0);
              return (
                <>
                  <table className="w-full border-collapse border border-black text-xs">
                    <thead>
                      <tr className="border-b border-black">
                        <th className={`border border-black p-1.5 text-center ${practicalHasHours ? 'w-[7%]' : 'w-[8%]'}`}>Sl. No.</th>
                        <th className={`border border-black p-1.5 text-left ${practicalHasHours ? 'w-[47%]' : 'w-[50%]'}`}>Name of the Experiment</th>
                        {practicalHasHours && (
                          <th className="border border-black p-1.5 text-center w-[8%]">Hours</th>
                        )}
                        <th className={`border border-black p-1.5 text-center ${practicalHasHours ? 'w-[12%]' : 'w-[14%]'}`}>Level of Experiment</th>
                        <th className={`border border-black p-1.5 text-center ${practicalHasHours ? 'w-[13%]' : 'w-[14%]'}`}>Objective(s)</th>
                        <th className={`border border-black p-1.5 text-center ${practicalHasHours ? 'w-[13%]' : 'w-[14%]'}`}>COs Addressed</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(course.experiments || []).map((exp, idx) => (
                        <tr key={idx} className="border-b border-black">
                          <td className="border border-black p-1.5 text-center">{exp.slNo || idx + 1}</td>
                          <td className="border border-black p-1.5 text-left">{exp.name || ''}</td>
                          {practicalHasHours && (
                            <td className="border border-black p-1.5 text-center font-medium">{exp.hours !== undefined && exp.hours !== null ? exp.hours : '-'}</td>
                          )}
                          <td className="border border-black p-1.5 text-center">{getExperimentLevelNumber(exp)}</td>
                          <td className="border border-black p-1.5 text-center">{getExperimentObjectives(exp)}</td>
                          <td className="border border-black p-1.5 text-center font-medium">
                            {Array.isArray(exp.coNos) ? exp.coNos.join(', ') : (exp.coNos || '')}
                          </td>
                        </tr>
                      ))}
                      {practicalHasHours && practicalTotalHours > 0 && (
                        <tr className="border-t-2 border-black font-bold bg-[#F2F2F2]">
                          <td colSpan={2} className="border border-black p-1.5 text-center font-bold">Total Practical Hours</td>
                          <td className="border border-black p-1.5 text-center font-bold">{practicalTotalHours}</td>
                          <td colSpan={3} className="border border-black p-1.5 text-center"></td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                  <div className="text-[10px] text-black mt-1.5 italic leading-snug">
                    {LAB_OBJECTIVES_LEGEND_TEXT}
                  </div>
                </>
              );
            })() : (
              <div className="text-xs italic text-slate-500 py-1">No experiments added yet.</div>
            )}
          </div>
        ) : (
          <div className="section-block">
            <div className="document-banner bg-[#D9D9D9] font-bold px-2 py-0.5 text-black text-xs sm:text-sm w-full mb-1 print:bg-[#D9D9D9]">
              Syllabus
            </div>

            {(course.modules && course.modules.length > 0) && (
              <div className="space-y-1.5">
                {course.modules.map((mod, idx) => {
                  const heading = formatModuleHeading(mod, idx);
                  const totalLectureHours = Number(course.L) ? Number(course.L) * 15 : undefined;
                  const calculatedHours = calculateModuleHours(mod, scheduleItems, totalLectureHours, course.modules.length);
                  const hoursText = calculatedHours > 0 ? `${calculatedHours} Hours` : '';
                  return (
                    <div key={idx} className="text-xs leading-snug">
                      <div className="flex justify-between items-baseline font-bold text-black border-b border-dotted border-slate-300 pb-0.5 mb-0.5">
                        <span className="font-bold text-black">{heading}</span>
                        {hoursText && <span className="text-right font-bold text-black ml-2 shrink-0">{hoursText}</span>}
                      </div>
                      <div className="text-black text-justify pl-1">
                        {Array.isArray(mod.subtopics) ? mod.subtopics.join(' – ') : ''}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {isTcp && (course.experiments && course.experiments.length > 0) && (
              <div className={course.modules && course.modules.length > 0 ? "mt-2" : ""}>
                <div className="font-bold underline text-xs text-black mb-1">Practical:</div>
                <ol className="list-decimal pl-5 space-y-0.5 text-xs text-black">
                  {course.experiments.map((exp, idx) => (
                    <li key={idx} className="text-justify">{exp.name}{exp.hours ? ` (${exp.hours} Hours)` : ''}</li>
                  ))}
                </ol>
              </div>
            )}

            {(!course.modules || course.modules.length === 0) && (!course.experiments || course.experiments.length === 0) && (
              <div className="text-xs italic text-slate-500 py-1">No syllabus topics or laboratory experiments added yet.</div>
            )}
          </div>
        )}

        {/* Learning Resources (shown for Theory/TCP, and for Practical if any resources were added) */}
        {(!isPractical || (course.textBooks && course.textBooks.length > 0) || (course.referenceBooks && course.referenceBooks.length > 0) || (course.webResources && course.webResources.some(w => formatNptel(w).trim().length > 0)) || (course.webLinks && course.webLinks.some(w => formatWebLink(w).trim().length > 0))) && (
          <div className="section-block">
            <div className="document-banner bg-[#D9D9D9] font-bold px-2 py-0.5 text-black text-xs sm:text-sm w-full mb-1 print:bg-[#D9D9D9]">
              Learning Resources
            </div>

            {(course.textBooks && course.textBooks.length > 0) && (
              <>
                <div className="document-banner bg-[#D9D9D9] font-bold px-2 py-0.5 text-black text-xs sm:text-sm w-full mb-1 print:bg-[#D9D9D9]">
                  Text Book
                </div>
                <ul className="list-disc pl-5 space-y-0.5 text-xs text-black">
                  {(course.textBooks || []).map((b, idx) => (
                    <li key={idx} className="text-justify">{formatCitation(b)}</li>
                  ))}
                </ul>
              </>
            )}

            {(!isPractical || (course.referenceBooks && course.referenceBooks.length > 0)) && (
              <>
                <div className="document-banner bg-[#D9D9D9] font-bold px-2 py-0.5 text-black text-xs sm:text-sm w-full mb-1 print:bg-[#D9D9D9]">
                  Reference Books &amp; web resources
                </div>
                <ul className="list-disc pl-5 space-y-0.5 text-xs text-black">
                  {(course.referenceBooks || []).map((b, idx) => (
                    <li key={idx} className="text-justify">{formatCitation(b)}</li>
                  ))}
                </ul>
              </>
            )}
            {(() => {
              const validNptel = (course.webResources || []).filter(w => {
                const formatted = formatNptel(w);
                return Boolean(formatted && formatted.trim().length > 0);
              });
              if (validNptel.length === 0) return null;
              return (
                <>
                  <div className="h-2" />
                  <div className="font-bold text-xs text-black mb-1">NPTEL Courses</div>
                  <ul className="list-disc pl-5 space-y-1 text-xs text-black">
                    {validNptel.map((w, idx) => (
                      <li key={idx} className="text-justify">{formatNptel(w)}</li>
                    ))}
                  </ul>
                </>
              );
            })()}
            {(() => {
              const validWebLinks = (course.webLinks || []).filter(w => {
                const formatted = formatWebLink(w);
                return Boolean(formatted && formatted.trim().length > 0);
              });
              if (validWebLinks.length === 0) return null;
              return (
                <>
                  <div className="h-2" />
                  <div className="font-bold text-xs text-black mb-1">Web Resources</div>
                  <ul className="list-disc pl-5 space-y-1 text-xs text-black">
                    {validWebLinks.map((w, idx) => (
                      <li key={idx} className="text-justify">{formatWebLink(w)}</li>
                    ))}
                  </ul>
                </>
              );
            })()}
          </div>
        )}

        {/* Course Contents and Lecture Schedule (ONLY for Theory and TCP) */}
        {!isPractical && (scheduleItems.length > 0 || (course.modules && course.modules.length > 0)) && (
          <div className="section-block">
            <div className="document-banner bg-[#D9D9D9] font-bold px-2 py-0.5 text-black text-xs sm:text-sm w-full mb-1 print:bg-[#D9D9D9]">
              Course Contents and Lecture Schedule
            </div>

            {isBajaj ? (
              <table className="w-full border-collapse border border-black mb-0 text-xs">
                <thead>
                  <tr className="border-b border-black">
                    <th className="border border-black p-1.5 text-center w-[10%]">#</th>
                    <th className="border border-black p-1.5 text-left w-[72%]">Topic</th>
                    <th className="border border-black p-1.5 text-center w-[18%]">Lecture<br />Hours</th>
                  </tr>
                </thead>
                <tbody>
                  {scheduleItems.map((item, idx) => {
                    const isHeader = !item.moduleNo || !item.moduleNo.includes('.');
                    let periodDisplay = item.periods !== undefined && item.periods !== null && item.periods !== '' ? String(item.periods) : '';
                    if (isHeader && (!periodDisplay || periodDisplay === '0')) {
                      const subItems = scheduleItems.filter(s => (s.moduleNo || '').trim().startsWith(`${item.moduleNo}.`));
                      const subSum = subItems.reduce((acc, s) => acc + (Number(s.periods) || 0), 0);
                      if (subSum > 0) periodDisplay = String(subSum);
                    }
                    return (
                      <tr key={idx} className={`border-b border-black ${isHeader ? 'bg-slate-100/60 font-bold' : ''}`}>
                        <td className={`border border-black p-1.5 text-center ${isHeader ? 'font-bold' : 'font-semibold'}`}>{item.moduleNo || ''}</td>
                        <td className={`border border-black p-1.5 text-left ${isHeader ? 'font-bold' : ''}`}>{item.topic || ''}</td>
                        <td className={`border border-black p-1.5 text-center ${isHeader ? 'font-bold' : ''}`}>
                          {periodDisplay}
                        </td>
                      </tr>
                    );
                  })}
                  <tr className="font-bold border-t border-black">
                    <td colSpan={2} className="border border-black p-1.5 text-center">Theory</td>
                    <td className="border border-black p-1.5 text-center">{(Number(course.L) || 0) * 14}</td>
                  </tr>
                  <tr className="font-bold">
                    <td colSpan={2} className="border border-black p-1.5 text-center">Practical</td>
                    <td className="border border-black p-1.5 text-center">{(Number(course.P) || 0) * 14}</td>
                  </tr>
                  <tr className="font-bold bg-[#F2F2F2]">
                    <td colSpan={2} className="border border-black p-1.5 text-center">Total</td>
                    <td className="border border-black p-1.5 text-center">{((Number(course.L) || 0) + (Number(course.P) || 0)) * 14}</td>
                  </tr>
                </tbody>
              </table>
            ) : (
              <table className="w-full border-collapse border border-black mb-0 text-xs">
                <thead>
                  <tr className="border-b border-black">
                    <th className="border border-black p-1.5 text-center w-[12%]">Module<br />No</th>
                    <th className="border border-black p-1.5 text-left w-[58%]">Topics</th>
                    <th className="border border-black p-1.5 text-center w-[14%]">No of<br />Periods</th>
                    <th className="border border-black p-1.5 text-center w-[16%]">Course<br />Outcomes</th>
                  </tr>
                </thead>
                <tbody>
                  {scheduleItems.map((item, idx) => {
                    const isHeader = !item.moduleNo || !item.moduleNo.includes('.');
                    let periodDisplay = item.periods !== undefined && item.periods !== null && item.periods !== '' ? String(item.periods) : '';
                    if (isHeader && (!periodDisplay || periodDisplay === '0')) {
                      const subItems = scheduleItems.filter(s => (s.moduleNo || '').trim().startsWith(`${item.moduleNo}.`));
                      const subSum = subItems.reduce((acc, s) => acc + (Number(s.periods) || 0), 0);
                      if (subSum > 0) periodDisplay = String(subSum);
                    }
                    return (
                      <tr key={idx} className={`border-b border-black ${isHeader ? 'bg-slate-100/60 font-bold' : ''}`}>
                        <td className={`border border-black p-1.5 text-center ${isHeader ? 'font-bold' : ''}`}>{item.moduleNo || ''}</td>
                        <td className={`border border-black p-1.5 text-left ${isHeader ? 'font-bold' : ''}`}>{item.topic || ''}</td>
                        <td className={`border border-black p-1.5 text-center ${isHeader ? 'font-bold' : ''}`}>
                          {periodDisplay}
                        </td>
                        <td className="border border-black p-1.5 text-center">
                          {Array.isArray(item.coMapping) ? item.coMapping.join(', ') : (item.coMapping || '')}
                        </td>
                      </tr>
                    );
                  })}
                  <tr className="font-bold">
                    <td colSpan={2} className="border border-black p-1.5 text-center">Total Periods</td>
                    <td className="border border-black p-1.5 text-center">{totalPeriods}</td>
                    <td className="border border-black p-1.5 text-center"></td>
                  </tr>
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* List of Experiments with CO Mapping table (TCP courses only) */}
        {isTcp && (course.experiments && course.experiments.length > 0) && (() => {
          const totalTcpExpHours = (course.experiments || []).reduce((sum, e) => sum + (Number(e.hours) || 0), 0);
          return (
            <div className="section-block">
              <div className="document-banner bg-[#D9D9D9] font-bold px-2 py-0.5 text-black text-xs sm:text-sm w-full mb-1 print:bg-[#D9D9D9]">
                List of Experiments with CO Mapping
              </div>

              <table className="w-full border-collapse border border-black mb-0 text-xs">
                <thead>
                  <tr className="border-b border-black">
                    <th className="border border-black p-1.5 text-center w-[7%]">Sl. No.</th>
                    <th className="border border-black p-1.5 text-left w-[47%]">Name of the Experiment</th>
                    <th className="border border-black p-1.5 text-center w-[8%]">Hours</th>
                    <th className="border border-black p-1.5 text-center w-[12%]">Level of Experiment</th>
                    <th className="border border-black p-1.5 text-center w-[13%]">Objective(s)</th>
                    <th className="border border-black p-1.5 text-center w-[13%]">COs Addressed</th>
                  </tr>
                </thead>
                <tbody>
                  {(course.experiments || []).map((exp, idx) => (
                    <tr key={idx} className="border-b border-black">
                      <td className="border border-black p-1.5 text-center">{exp.slNo || idx + 1}</td>
                      <td className="border border-black p-1.5 text-left">{exp.name || ''}</td>
                      <td className="border border-black p-1.5 text-center font-medium">{exp.hours !== undefined && exp.hours !== null ? exp.hours : '-'}</td>
                      <td className="border border-black p-1.5 text-center">{getExperimentLevelNumber(exp)}</td>
                      <td className="border border-black p-1.5 text-center">{getExperimentObjectives(exp)}</td>
                      <td className="border border-black p-1.5 text-center font-medium">
                        {Array.isArray(exp.coNos) ? exp.coNos.join(', ') : (exp.coNos || '')}
                      </td>
                    </tr>
                  ))}
                  {totalTcpExpHours > 0 && (
                    <tr className="border-t-2 border-black font-bold bg-[#F2F2F2]">
                      <td colSpan={2} className="border border-black p-1.5 text-center font-bold">
                        Total Practical Hours
                      </td>
                      <td className="border border-black p-1.5 text-center font-bold">{totalTcpExpHours}</td>
                      <td colSpan={3} className="border border-black p-1.5 text-center"></td>
                    </tr>
                  )}
                </tbody>
              </table>
              <div className="text-[10px] text-black mt-1 italic leading-snug">
                {LAB_OBJECTIVES_LEGEND_TEXT}
              </div>
            </div>
          );
        })()}

        {/* Course Designer(s): Section 6 for Practical, Course Designer(s) for Theory/TCP */}
        <div className="section-block">
          <div className="document-banner bg-[#D9D9D9] font-bold px-2 py-0.5 text-black text-xs sm:text-sm w-full mb-1 print:bg-[#D9D9D9]">
            Course Designer(s):
          </div>

          <div className="text-xs text-black leading-relaxed space-y-0.5">
            {(course.designers && course.designers.length > 0) ? (
              course.designers.map((d, idx) => {
                const textParts = [formatDesignerName(d), d.designation, d.company, formatDesignerDepartment(d.department)].filter(Boolean).join(', ');
                return (
                  <div key={idx}>
                    {textParts}
                    {d.email ? (
                      <>
                        {textParts ? ', ' : ''}
                        <a href={`mailto:${d.email}`} className="text-[#0000FF] underline font-medium hover:text-blue-800">
                          {d.email}
                        </a>
                      </>
                    ) : ''}
                  </div>
                );
              })
            ) : (
              <div>Faculty Member, <a href="mailto:faculty@tce.edu" className="text-[#0000FF] underline font-medium">faculty@tce.edu</a></div>
            )}
          </div>
        </div>

        {/* Continuous Footer Note */}
        {showApprovalFooter && (
          <div className="print-doc-footer pt-6 mt-4 border-t border-slate-200 flex justify-between text-[11px] text-slate-700">
            <span>{bosMeetingLine}</span>
            <span>{acmMeetingLine}</span>
          </div>
        )}
      </div>
    </div>
  );
};
