import { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, BorderStyle, AlignmentType, PageOrientation, Header, Footer, TabStopType, } from 'docx';
const ROMAN_SEMESTERS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
const SEMESTER_ORDINALS = [
    'FIRST', 'SECOND', 'THIRD', 'FOURTH', 'FIFTH',
    'SIXTH', 'SEVENTH', 'EIGHTH', 'NINTH', 'TENTH',
];
function escapeHtml(str) {
    return String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}
function getCategoryColorHex(cat) {
    switch ((cat || '').toUpperCase()) {
        case 'BSC': return '#EC008C';
        case 'PCC': return '#0070C0';
        case 'PEC':
        case 'OEC': return '#FF0000';
        case 'EEC': return '#6B6B00';
        case 'AC': return '#7030A0';
        default: return '#0070C0';
    }
}
function formatScheduleCourseTag(c) {
    const cat = (c.categoryAbbr || 'PCC').toUpperCase();
    const cr = Number(c.credits) || 0;
    if (cat === 'AC')
        return '(AC-0)';
    if (cat === 'EEC')
        return `(EEC 0:${cr})`;
    if (c.courseType === 'PRACTICAL')
        return `(${cat} Lab 0:${cr})`;
    if (c.courseType === 'TCP' || c.courseType === 'BAJAJ')
        return `(${cat}-${cr}) TCP`;
    return `(${cat}-${cr})`;
}
function computeStats(courses) {
    const categoryTotals = {
        BSC: 0, HSMC: 0, ESC: 0, PCC: 0, PEC: 0, OEC: 0, EEC: 0, AC: 0,
    };
    const byCategory = {
        BSC: [], HSMC: [], ESC: [], PCC: [], PEC: [], OEC: [], EEC: [], AC: [],
    };
    const bySemester = {};
    for (let s = 1; s <= 10; s++)
        bySemester[s] = [];
    let totalCredits = 0;
    let maxSemOrder = 8;
    for (const c of courses) {
        const cat = (c.categoryAbbr || 'PCC').toUpperCase();
        const cr = cat === 'AC' ? 0 : (Number(c.credits) || 0);
        if (categoryTotals[cat] === undefined)
            categoryTotals[cat] = 0;
        if (!byCategory[cat])
            byCategory[cat] = [];
        categoryTotals[cat] += cr;
        byCategory[cat].push(c);
        totalCredits += cr;
        const sem = Math.min(10, Math.max(1, Number(c.semester) || 1));
        bySemester[sem].push(c);
        const ord = Number(c.semesterOrder) || 0;
        if (ord > maxSemOrder)
            maxSemOrder = Math.min(10, ord);
    }
    for (let s = 1; s <= 10; s++) {
        bySemester[s].sort((a, b) => (Number(a.semesterOrder) || 99) - (Number(b.semesterOrder) || 99));
    }
    return { categoryTotals, totalCredits, byCategory, bySemester, maxSemOrder };
}
function getStudyGroupKey(c) {
    const cat = (c.categoryAbbr || '').toUpperCase();
    if (cat === 'AC')
        return 'AUDIT';
    if (cat === 'PEC' || cat === 'OEC')
        return 'ELECTIVE';
    if (c.courseType === 'TCP' || c.courseType === 'BAJAJ')
        return 'TCP';
    if (c.courseType === 'PRACTICAL')
        return 'PRACTICAL';
    return 'THEORY';
}
function getExamMarks(c) {
    if (c.courseType === 'TCP' || c.courseType === 'BAJAJ')
        return { ca: 50, te: 50 };
    if (c.courseType === 'PRACTICAL' || (c.categoryAbbr || '').toUpperCase() === 'EEC')
        return { ca: 60, te: 40 };
    return { ca: 40, te: 60 };
}
const COVER_FOOTER_ADDRESS_HTML = `
  <div style="margin-top: 28px; font-weight: bold; font-size: 11.5pt;">THIAGARAJAR COLLEGE OF ENGINEERING</div>
  <div style="margin-top: 12px; font-size: 10.5pt; line-height: 1.8;">
    <div>(A Government Aided ISO 9001-2008 Certified</div>
    <div>Autonomous Institution affiliated to Anna University)</div>
    <div>MADURAI – 625 015, TAMILNADU</div>
    <div>Phone: 0452 – 2482240, 41</div>
    <div>Fax: 0452 2483427</div>
    <div>Web: <a href="https://www.tce.edu" style="color: #0563C1; text-decoration: underline;">www.tce.edu</a></div>
  </div>
`;
function renderCoverBoxHtml(regYear, middleLines) {
    const nextYear = regYear + 1;
    return `
    <div class="imca-cover-box">
      <div style="font-weight: bold; font-size: 11.5pt; letter-spacing: 0.3px;">CURRICULUM AND DETAILED SYLLABI</div>
      <div style="margin-top: 22px; font-weight: bold; font-size: 11.5pt;">FOR</div>
      <div style="margin-top: 22px; font-weight: bold; font-size: 12pt;">iMCA DEGREE PROGRAMME</div>
      <div style="margin-top: 24px; font-weight: bold; font-size: 11.5pt; line-height: 1.7;">
        ${middleLines.map(l => `<div>${escapeHtml(l)}</div>`).join('')}
      </div>
      <div style="margin-top: 26px; font-weight: bold; font-size: 11.5pt;">ACADEMIC YEAR ${regYear} – ${nextYear} ONWARDS</div>
      ${COVER_FOOTER_ADDRESS_HTML}
    </div>
  `;
}
export const IMCA_FRONT_PAGES_CSS = `
  @page imca_landscape {
    size: A4 landscape;
    margin: 0;
  }
  .imca-front-page {
    font-family: Arial, Helvetica, sans-serif;
    font-size: 10.5pt;
    color: #000000;
    line-height: 1.38;
  }
  .imca-page-break {
    page-break-before: always;
    break-before: page;
  }
  .imca-cover-box {
    border: 2px solid #000000;
    border-radius: 48px;
    padding: 42px 32px;
    min-height: 228mm;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    text-align: center;
    box-sizing: border-box;
    page-break-inside: avoid;
    break-inside: avoid;
  }
  .imca-landscape-section {
    page: imca_landscape;
    page-break-before: always;
    break-before: page;
    page-break-after: always;
    break-after: page;
  }
  table.imca-credit-table {
    width: 82%;
    margin: 14px auto;
    border-collapse: collapse;
    font-size: 10.5pt;
  }
  table.imca-credit-table th,
  table.imca-credit-table td {
    border: 1px solid #000000;
    padding: 7px 10px;
  }
  table.imca-sched-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 7.2pt;
    line-height: 1.18;
    table-layout: fixed;
  }
  table.imca-sched-table th,
  table.imca-sched-table td {
    border: 1px solid #C00000 !important;
    padding: 3px 3px !important;
    text-align: center;
    vertical-align: middle;
    word-wrap: break-word;
  }
  table.imca-study-table,
  table.imca-exam-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 9pt;
    margin-bottom: 14px;
  }
  table.imca-study-table th,
  table.imca-study-table td,
  table.imca-exam-table th,
  table.imca-exam-table td {
    border: 1px solid #000000;
    padding: 4px 6px;
    vertical-align: middle;
  }
`;
/**
 * Build the HTML body content for the iMCA Curriculum Front Pages (Pages 1–14 adapted for 5-year 10-semester iMCA).
 * Intended to be placed inside `<td class="page-body-cell">` in merged PDF/HTML output.
 */
export function buildImcaFrontPagesBodyHtml(courses, options = {}) {
    const regYear = Number(options.regulationYear) || 2026;
    const stats = computeStats(courses);
    // Page 1: Cover - Department Vision and Mission
    const page1 = renderCoverBoxHtml(regYear, ['Department Vision and Mission']);
    // Page 2-3: Vision, Mission, PEOs, POs
    const page2_3 = `
    <div class="imca-front-page imca-page-break">
      <div style="text-align: center; font-weight: bold; font-size: 11.5pt; line-height: 1.5; margin-bottom: 16px;">
        <div>THIAGARAJAR COLLEGE OF ENGINEERING, MADURAI 625 015</div>
        <div>DEPARTMENT OF COMPUTER APPLICATIONS</div>
      </div>

      <div style="font-weight: bold; margin-top: 10px; margin-bottom: 6px;">Vision</div>
      <p style="margin: 0 0 12px 0; text-align: justify;">
        Transforming individuals into globally competent computing professionals to address technological challenges and contribute to societal development
      </p>

      <div style="font-weight: bold; margin-top: 10px; margin-bottom: 6px;">Mission</div>
      <p style="margin: 0 0 6px 0;">The Department of iMCA is committed to:</p>
      <ul style="margin: 0 0 14px 20px; padding-left: 8px; line-height: 1.45;">
        <li>Empowering students with knowledge, skills, and attitude to develop competency in Computer applications through a well-defined curriculum</li>
        <li>Adopting innovative content delivery, assessment and continuous improvement methods to achieve desired outcomes</li>
        <li>Promoting active collaboration with Industry to address the technological needs of the society.</li>
        <li>Practicing ethical standards by the faculty and students.</li>
      </ul>

      <div style="font-weight: bold; margin-top: 12px; margin-bottom: 6px;">PEOs</div>
      <p style="margin: 0 0 8px 0; text-align: justify;">PEO1: Graduates will pursue a professional career in the domain of Computer Applications in industry or academia.</p>
      <p style="margin: 0 0 8px 0; text-align: justify;">PEO2: Graduates will demonstrate technical, managerial, and leadership skills to develop and manage computing solutions that address societal and industrial needs.</p>
      <p style="margin: 0 0 14px 0; text-align: justify;">PEO3: Graduates will demonstrate ethics, leadership, communication skills and lifelong learning for sustained career growth and societal contribution.</p>

      <div style="font-weight: bold; margin-top: 12px; margin-bottom: 8px;">POs</div>
      <div style="margin-bottom: 8px;">
        <div style="font-weight: bold;">PO1 (Foundation Knowledge):</div>
        <p style="margin: 3px 0 0 0; text-align: justify;">Apply knowledge of mathematics, programming logic and coding fundamentals for solution architecture and problem solving.</p>
      </div>
      <div style="margin-bottom: 8px;">
        <div style="font-weight: bold;">PO2 (Problem Analysis):</div>
        <p style="margin: 3px 0 0 0; text-align: justify;">Identify, review, formulate and analyze problems for primarily focusing on customer requirements using critical thinking frameworks.</p>
      </div>
      <div style="margin-bottom: 8px;">
        <div style="font-weight: bold;">PO3 (Development of Solutions):</div>
        <p style="margin: 3px 0 0 0; text-align: justify;">Design, develop and investigate problems with an innovative approach for solutions incorporating ESG/SDG goals.</p>
      </div>
      <div style="margin-bottom: 8px;">
        <div style="font-weight: bold;">PO4 (Modern Tool Usage):</div>
        <p style="margin: 3px 0 0 0; text-align: justify;">Select, adapt and apply modern computational tools such as development of algorithms with an understanding of the limitations including human biases.</p>
      </div>
      <div style="margin-bottom: 8px;">
        <div style="font-weight: bold;">PO5 (Individual and Teamwork):</div>
        <p style="margin: 3px 0 0 0; text-align: justify;">Function and communicate effectively as an individual or a team leader in diverse and multidisciplinary groups. Use methodologies such as agile.</p>
      </div>
      <div style="margin-bottom: 8px;">
        <div style="font-weight: bold;">PO6 (Project Management and Finance):</div>
        <p style="margin: 3px 0 0 0; text-align: justify;">Use the principles of project management such as scheduling, work breakdown structure and be conversant with the principles of Finance for profitable project management.</p>
      </div>
      <div style="margin-bottom: 8px;">
        <div style="font-weight: bold;">PO7 (Ethics):</div>
        <p style="margin: 3px 0 0 0; text-align: justify;">Commit to professional ethics in managing software projects with financial aspects. Learn to use new technologies for cyber security and insulate customers from malware.</p>
      </div>
      <div style="margin-bottom: 8px;">
        <div style="font-weight: bold;">PO8 (Life-long Learning):</div>
        <p style="margin: 3px 0 0 0; text-align: justify;">Change management skills and the ability to learn, keep up with contemporary technologies and ways of working.</p>
      </div>
    </div>
  `;
    // Page 4: Cover - Credit Distribution & Scheduling of Courses
    const page4 = `<div class="imca-page-break">${renderCoverBoxHtml(regYear, ['CREDIT DISTRIBUTION', '&', 'SCHEDULING OF COURSES'])}</div>`;
    // Page 5: Credit Distribution Table
    const creditRowsMeta = [
        { code: 'BSC', label: 'Basic Science Courses (BSC)', always: true },
        { code: 'HSMC', label: 'Humanities and Social Sciences (HSMC)' },
        { code: 'ESC', label: 'Engineering Science Courses (ESC)' },
        { code: 'PCC', label: 'Professional Core Courses (PCC)', always: true },
        { code: 'PEC', label: 'Professional Elective Courses (PEC)', always: true },
        { code: 'OEC', label: 'Open Elective Courses (OEC)' },
        { code: 'EEC', label: 'Employability Enhancement Courses (EEC)', always: true },
    ];
    const activeCreditRows = creditRowsMeta.filter(r => r.always || (stats.categoryTotals[r.code] || 0) > 0);
    const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const formatTwoDigit = (n) => (n > 0 && n < 10 ? `0${n}` : String(n));
    const page5 = `
    <div class="imca-front-page imca-page-break">
      <div style="text-align: center; font-weight: bold; font-size: 11pt; text-decoration: underline; margin-bottom: 10px;">
        Thiagarajar College of Engineering, Madurai - 625015
      </div>
      <div style="text-align: center; font-weight: bold; font-size: 11pt; margin-bottom: 14px;">
        Credit Distribution for iMCA Degree Programme – ${regYear} – ${regYear + 1} Batch
      </div>

      <table class="imca-credit-table">
        <thead>
          <tr>
            <th style="width: 12%; text-align: center;">S.No</th>
            <th style="width: 66%; text-align: center;">Category of Courses</th>
            <th style="width: 22%; text-align: center;">Credits Regular</th>
          </tr>
        </thead>
        <tbody>
          ${activeCreditRows.map((row, idx) => `
            <tr>
              <td style="text-align: center; font-weight: bold;">${letters[idx]}</td>
              <td>${row.label}</td>
              <td style="text-align: center; font-weight: bold; color: #000080;">${formatTwoDigit(stats.categoryTotals[row.code] || 0)}</td>
            </tr>
          `).join('')}
          <tr>
            <td style="text-align: center; font-weight: bold;">${letters[activeCreditRows.length]}</td>
            <td>Internship and Mandatory Audit Courses (AC) as per Regulatory authorities (Non-Credit and not included in CGPA)</td>
            <td style="text-align: center; font-weight: bold;">-</td>
          </tr>
          <tr>
            <td></td>
            <td style="text-align: right; font-weight: bold;">Minimum Credits to be earned for the award of the Degree</td>
            <td style="text-align: center; font-weight: bold;">${stats.totalCredits}</td>
          </tr>
        </tbody>
      </table>
    </div>
  `;
    // Page 6: Scheduling of Courses (Landscape, 10 Semesters, Sem Order columns)
    const orderCols = Array.from({ length: stats.maxSemOrder }, (_, i) => i + 1);
    const schedRowsHtml = Array.from({ length: 10 }, (_, idx) => {
        const sem = idx + 1;
        const semCourses = stats.bySemester[sem] || [];
        const auditCourses = semCourses.filter(c => (c.categoryAbbr || '').toUpperCase() === 'AC');
        const regularCourses = semCourses.filter(c => (c.categoryAbbr || '').toUpperCase() !== 'AC');
        // Map regular courses into columns 1..maxSemOrder using semesterOrder
        const colMap = {};
        for (const o of orderCols)
            colMap[o] = [];
        const unplaced = [];
        for (const c of regularCourses) {
            const ord = Number(c.semesterOrder) || 0;
            if (ord >= 1 && ord <= stats.maxSemOrder) {
                colMap[ord].push(c);
            }
            else {
                unplaced.push(c);
            }
        }
        // Place any course without semesterOrder into the first empty slot
        for (const c of unplaced) {
            const emptyCol = orderCols.find(o => colMap[o].length === 0) || orderCols[orderCols.length - 1];
            colMap[emptyCol].push(c);
        }
        const semCredits = regularCourses.reduce((sum, c) => sum + (Number(c.credits) || 0), 0);
        const renderCellContent = (list) => list.map(c => {
            const color = getCategoryColorHex(c.categoryAbbr);
            return `<div style="color: ${color}; margin-bottom: 2px;">
          <div>${escapeHtml(c.courseCode || '')}</div>
          <div>${escapeHtml(c.courseName || '')}</div>
          <div>${escapeHtml(formatScheduleCourseTag(c))}</div>
        </div>`;
        }).join('');
        return `
      <tr>
        <td style="font-weight: bold;">${ROMAN_SEMESTERS[idx]}</td>
        ${orderCols.map(o => `<td>${renderCellContent(colMap[o])}</td>`).join('')}
        <td>${renderCellContent(auditCourses)}</td>
        <td style="font-weight: bold;">${semCredits > 0 ? semCredits : '-'}</td>
      </tr>
    `;
    }).join('');
    const catSummaryParts = ['BSC', 'HSMC', 'ESC', 'PCC', 'PEC', 'OEC', 'EEC']
        .filter(k => ['BSC', 'PCC', 'PEC', 'EEC'].includes(k) || (stats.categoryTotals[k] || 0) > 0)
        .map(k => `${k}: <strong>${stats.categoryTotals[k] || 0}</strong>`);
    catSummaryParts.push(`Total: <strong>${stats.totalCredits}</strong>`);
    const page6 = `
    <div class="imca-front-page imca-landscape-section">
      <div style="text-align: center; font-weight: bold; font-size: 9.5pt; line-height: 1.35; margin-bottom: 6px;">
        <div>THIAGARAJAR COLLEGE OF ENGINEERING, MADURAI – 625 015</div>
        <div>DEPARTMENT OF COMPUTER APPLICATIONS</div>
        <div style="margin-top: 2px;">SCHEDULING OF COURSES (iMCA – 5 Years)</div>
      </div>

      <table class="imca-sched-table">
        <thead>
          <tr>
            <th rowspan="2" style="width: 3.5%;">Sem</th>
            <th colspan="${stats.maxSemOrder}">Theory / Theory cum Practical / Practical</th>
            <th rowspan="2" style="width: 9%;">Audit Courses<br/>(Mandatory Non-credit)</th>
            <th rowspan="2" style="width: 4.5%;">Credit</th>
          </tr>
          <tr>
            ${orderCols.map(o => `<th>${o}</th>`).join('')}
          </tr>
        </thead>
        <tbody>
          ${schedRowsHtml}
          <tr>
            <td></td>
            <td colspan="${stats.maxSemOrder + 1}" style="font-weight: bold;">Total</td>
            <td style="font-weight: bold;">${stats.totalCredits}</td>
          </tr>
        </tbody>
      </table>

      <div style="text-align: center; font-size: 8.5pt; margin-top: 6px;">
        Category-wise credits &nbsp;&nbsp; ${catSummaryParts.join(' | ')}
      </div>
    </div>
  `;
    // Page 7: Categorization of Courses
    const catSections = [
        { code: 'BSC', title: 'List of Basic Science Course' },
        { code: 'HSMC', title: 'List of Humanities and Social Sciences' },
        { code: 'ESC', title: 'List of Engineering Science Courses' },
        { code: 'PCC', title: 'List of Professional Core Courses' },
        { code: 'PEC', title: 'Programme Elective Courses' },
        { code: 'OEC', title: 'Open Elective Courses' },
        { code: 'EEC', title: 'Employability Enhancement Courses (EEC)' },
        { code: 'AC', title: 'Audit Course', hideCredits: true },
    ];
    const page7 = `
    <div class="imca-front-page">
      <div style="text-align: center; margin-bottom: 14px;">
        <div style="font-weight: bold; font-size: 11pt;">THIAGARAJAR COLLEGE OF ENGINEERING, MADURAI- 625 015</div>
        <div style="font-size: 10pt;">(A Govt. Aided, ISO 9001:2008 certified Autonomous Institution affiliated to Anna University)</div>
        <div style="font-weight: bold; font-size: 11pt; margin-top: 6px;">iMCA (Integrated Master of Computer Applications) Programme</div>
        <div style="font-weight: bold; font-size: 11pt; text-decoration: underline; margin-top: 6px;">Categorization of Courses</div>
      </div>

      ${catSections.map(sec => {
        const list = stats.byCategory[sec.code] || [];
        if (list.length === 0)
            return '';
        const secCredits = stats.categoryTotals[sec.code] || 0;
        return `
          <div style="margin-bottom: 12px;">
            <div style="font-weight: bold; text-decoration: underline; margin-bottom: 5px;">
              ${sec.title} (${sec.hideCredits ? 0 : secCredits})
            </div>
            <div style="margin-left: 36px; line-height: 1.45;">
              ${list.map(c => `
                <div>${escapeHtml(c.courseCode || '')} - ${escapeHtml(c.courseName || '')}${sec.hideCredits ? '' : ` (${Number(c.credits) || 0})`}</div>
              `).join('')}
            </div>
          </div>
        `;
    }).join('')}
    </div>
  `;
    // Page 8: Cover - First to Tenth Semester
    const page8 = `<div class="imca-page-break">${renderCoverBoxHtml(regYear, ['FIRST TO TENTH SEMESTER'])}</div>`;
    // Pages 9-10: Courses of Study (Semesters I to X)
    const studyGroupOrder = [
        { key: 'THEORY', label: 'THEORY' },
        { key: 'TCP', label: 'THEORY CUM PRACTICAL' },
        { key: 'ELECTIVE', label: 'ELECTIVE' },
        { key: 'PRACTICAL', label: 'PRACTICAL' },
        { key: 'AUDIT', label: 'AUDIT COURSES' },
    ];
    const studySemestersHtml = Array.from({ length: 10 }, (_, idx) => {
        const sem = idx + 1;
        const semCourses = stats.bySemester[sem] || [];
        if (semCourses.length === 0)
            return '';
        const sumL = semCourses.reduce((s, c) => s + (Number(c.L) || 0), 0);
        const sumT = semCourses.reduce((s, c) => s + (Number(c.T) || 0), 0);
        const sumP = semCourses.reduce((s, c) => s + (Number(c.P) || 0), 0);
        const sumCr = semCourses.reduce((s, c) => s + ((c.categoryAbbr || '').toUpperCase() === 'AC' ? 0 : (Number(c.credits) || 0)), 0);
        const groupRows = studyGroupOrder.map(grp => {
            const items = semCourses.filter(c => getStudyGroupKey(c) === grp.key);
            if (items.length === 0)
                return '';
            return `
        <tr>
          <td colspan="7" style="font-weight: bold;">${grp.label}</td>
        </tr>
        ${items.map(c => {
                const isAc = (c.categoryAbbr || '').toUpperCase() === 'AC';
                const lVal = Number(c.L) || 0;
                const tVal = Number(c.T) || 0;
                const pVal = Number(c.P) || 0;
                const crVal = Number(c.credits) || 0;
                return `
            <tr>
              <td>${escapeHtml(c.courseCode || '')}</td>
              <td>${escapeHtml(c.courseName || '')}</td>
              <td style="text-align: center;">${escapeHtml(c.categoryAbbr || '')}</td>
              <td style="text-align: center;">${lVal > 0 ? lVal : '-'}</td>
              <td style="text-align: center;">${tVal > 0 ? tVal : '-'}</td>
              <td style="text-align: center;">${pVal > 0 ? pVal : '-'}</td>
              <td style="text-align: center;">${isAc ? '-' : crVal}</td>
            </tr>
          `;
            }).join('')}
      `;
        }).join('');
        return `
      <div style="margin-bottom: 14px; page-break-inside: avoid; break-inside: avoid;">
        <div style="font-weight: bold; font-size: 10pt; margin-bottom: 4px;">${SEMESTER_ORDINALS[idx]} SEMESTER</div>
        <table class="imca-study-table">
          <thead>
            <tr>
              <th rowspan="2" style="width: 13%;">Course code</th>
              <th rowspan="2" style="width: 44%;">Name of the Course</th>
              <th rowspan="2" style="width: 11%;">Category</th>
              <th colspan="3" style="width: 21%;">No. of Hours / Week</th>
              <th rowspan="2" style="width: 11%;">Credits</th>
            </tr>
            <tr>
              <th style="width: 7%;">L</th>
              <th style="width: 7%;">T</th>
              <th style="width: 7%;">P</th>
            </tr>
          </thead>
          <tbody>
            ${groupRows}
            <tr style="font-weight: bold;">
              <td colspan="3" style="text-align: center;">Total</td>
              <td style="text-align: center;">${sumL}</td>
              <td style="text-align: center;">${sumT}</td>
              <td style="text-align: center;">${sumP}</td>
              <td style="text-align: center;">${sumCr}</td>
            </tr>
          </tbody>
        </table>
      </div>
    `;
    }).join('');
    const page9_10 = `
    <div class="imca-front-page imca-page-break">
      <div style="text-align: center; font-weight: bold; font-size: 10.5pt; line-height: 1.4; margin-bottom: 12px;">
        <div>THIAGARAJAR COLLEGE OF ENGINEERING: MADURAI – 625 015</div>
        <div style="margin-top: 4px;">Integrated Master of Computer Applications (iMCA) Degree Program (5 Years)</div>
        <div>COURSES OF STUDY</div>
        <div>(For the candidates admitted from ${regYear}-${regYear + 1} onwards)</div>
      </div>

      ${studySemestersHtml}

      <div style="font-size: 9.5pt; line-height: 1.5; margin-top: 10px;">
        <div>BSC : Basic Science Courses (Foundation Courses)</div>
        <div>PCC : Programme Core Courses</div>
        <div>PEC : Programme Elective Courses</div>
        <div>EEC : Employability Enhancement Courses</div>
        <div style="margin-top: 6px;">L : Lecture &nbsp;&nbsp;&nbsp; T : Tutorial &nbsp;&nbsp;&nbsp; P : Practical</div>
        <div style="font-weight: bold; margin-top: 8px;">Note:</div>
        <div>1 Hour Lecture/week is equivalent to 1 credit</div>
        <div>1 Hour Tutorial/week is equivalent to 1 credit</div>
        <div>2 Hour Practical/week is equivalent to 1 credit</div>
        <div style="font-weight: bold; margin-top: 8px;">Total credits to be earned for the award of degree: ${stats.totalCredits}</div>
      </div>
    </div>
  `;
    // Pages 11-13: Scheme of Examinations (Semesters I to X, non-AC)
    const examSemestersHtml = Array.from({ length: 10 }, (_, idx) => {
        const sem = idx + 1;
        const semCourses = (stats.bySemester[sem] || []).filter(c => (c.categoryAbbr || '').toUpperCase() !== 'AC');
        if (semCourses.length === 0)
            return '';
        let serialNo = 1;
        const groupRows = studyGroupOrder
            .filter(g => g.key !== 'AUDIT')
            .map(grp => {
            const items = semCourses.filter(c => getStudyGroupKey(c) === grp.key);
            if (items.length === 0)
                return '';
            return `
          <tr>
            <td colspan="9" style="font-weight: bold;">${grp.label}</td>
          </tr>
          ${items.map(c => {
                const marks = getExamMarks(c);
                return `
              <tr>
                <td style="text-align: center;">${serialNo++}</td>
                <td style="text-align: center;">${escapeHtml(c.courseCode || '')}</td>
                <td>${escapeHtml(c.courseName || '')}</td>
                <td style="text-align: center;">3</td>
                <td style="text-align: center;">${marks.ca}</td>
                <td style="text-align: center;">${marks.te}</td>
                <td style="text-align: center;">100</td>
                <td style="text-align: center;">45</td>
                <td style="text-align: center;">50</td>
              </tr>
            `;
            }).join('')}
        `;
        }).join('');
        return `
      <div style="margin-bottom: 14px; page-break-inside: avoid; break-inside: avoid;">
        <div style="font-weight: bold; font-size: 10pt; margin-bottom: 4px;">${SEMESTER_ORDINALS[idx]} SEMESTER</div>
        <table class="imca-exam-table">
          <thead>
            <tr>
              <th rowspan="2" style="width: 6%;">S.No.</th>
              <th rowspan="2" style="width: 12%;">Sub. Code</th>
              <th rowspan="2" style="width: 28%;">Name of the Course</th>
              <th rowspan="2" style="width: 11%;">Duration of Terminal Exam. in Hrs.</th>
              <th colspan="3">Marks</th>
              <th colspan="2">Minimum Pass Mark for 100</th>
            </tr>
            <tr>
              <th style="width: 10%;">Continuous Assessment *</th>
              <th style="width: 9%;">Terminal Exam **</th>
              <th style="width: 7%;">Max. Marks</th>
              <th style="width: 9%;">Terminal Exam</th>
              <th style="width: 8%;">Total</th>
            </tr>
          </thead>
          <tbody>
            ${groupRows}
          </tbody>
        </table>
      </div>
    `;
    }).join('');
    const page11_13 = `
    <div class="imca-front-page imca-page-break">
      <div style="text-align: center; font-weight: bold; font-size: 10.5pt; line-height: 1.4; margin-bottom: 12px;">
        <div>THIAGARAJAR COLLEGE OF ENGINEERING, MADURAI – 625 015</div>
        <div style="margin-top: 4px;">Integrated Master of Computer Applications (iMCA) Degree Program</div>
        <div>SCHEME OF EXAMINATIONS</div>
        <div>(For the candidates admitted from ${regYear}-${regYear + 1} onwards)</div>
      </div>

      ${examSemestersHtml}

      <div style="font-size: 9pt; margin-top: 8px; text-align: justify;">
        * Continuous Assessment (CA) evaluation pattern will differ from subject to subject and for different tests. This will have to be declared in advance to students. The department will put a process in place to ensure that the actual test paper follow the declared pattern.
      </div>
    </div>
  `;
    // Page 14: Cover before Detailed Syllabi
    const page14 = `<div class="imca-page-break">${renderCoverBoxHtml(regYear, ['DETAILED SYLLABI', 'FIRST TO TENTH SEMESTER'])}</div>`;
    return `${page1}\n${page2_3}\n${page4}\n${page5}\n${page6}\n${page7}\n${page8}\n${page9_10}\n${page11_13}\n${page14}`;
}
/**
 * Generate standalone printable HTML for iMCA Curriculum Front Pages only.
 */
export function generateImcaFrontPagesHtml(courses, options = {}) {
    const regYear = Number(options.regulationYear) || 2026;
    const headerText = `iMCA Degree Program (5 Years) ${regYear}-${regYear + 1} Onwards`;
    const shouldIncludeFooter = options.includeApprovalFooter !== false;
    const bosMeetingText = options.bosMeetingText || 'Passed in BoS Meeting';
    const acmMeetingText = options.academicCouncilText || 'Approved in Academic Council Meeting';
    const bodyHtml = buildImcaFrontPagesBodyHtml(courses, options);
    return `<!DOCTYPE html>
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
    font-size: 10.5pt;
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
  }
  .print-page-wrapper {
    width: 100%;
    border-collapse: collapse;
    border: none !important;
    margin: 0;
    padding: 0;
  }
  .print-page-wrapper > thead { display: table-header-group !important; }
  .print-page-wrapper > tfoot { display: table-footer-group !important; }
  .print-page-wrapper > thead > tr > th,
  .print-page-wrapper > tfoot > tr > td {
    border: none !important;
    padding: 0 !important;
  }
  .page-header-spacer { height: 18mm !important; border: none !important; padding: 0 !important; }
  .page-footer-spacer { height: 18mm !important; border: none !important; padding: 0 !important; }
  .print-page-wrapper > tbody > tr > td.page-body-cell,
  .page-body-cell {
    border: none !important;
    padding: 0 18mm !important;
    vertical-align: top;
  }
  ${IMCA_FRONT_PAGES_CSS}
</style>
</head>
<body>
  <div class="fixed-running-header">${escapeHtml(headerText)}</div>
  ${shouldIncludeFooter ? `
  <div class="fixed-running-footer">
    <span>${escapeHtml(bosMeetingText)}</span>
    <span>${escapeHtml(acmMeetingText)}</span>
  </div>` : ''}
  <table class="print-page-wrapper">
    <thead><tr><th class="page-header-spacer"></th></tr></thead>
    <tfoot><tr><td class="page-footer-spacer"></td></tr></tfoot>
    <tbody>
      <tr>
        <td class="page-body-cell">
          ${bodyHtml}
        </td>
      </tr>
    </tbody>
  </table>
</body>
</html>`;
}
/**
 * Build DOCX sections for the iMCA Curriculum Front Pages (Pages 1–14 adapted for 5-year 10-semester iMCA).
 */
export function buildImcaFrontPagesDocxSections(courses, options = {}) {
    const regYear = Number(options.regulationYear) || 2026;
    const nextYear = regYear + 1;
    const stats = computeStats(courses);
    const headerText = `iMCA Degree Program (5 Years) ${regYear}-${nextYear} Onwards`;
    const shouldIncludeFooter = options.includeApprovalFooter !== false;
    const bosMeetingText = options.bosMeetingText || 'Passed in BoS Meeting';
    const acmMeetingText = options.academicCouncilText || 'Approved in Academic Council Meeting';
    const makeHeader = () => new Header({
        children: [
            new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [new TextRun({ text: headerText, font: 'Arial', size: 18 })],
            }),
        ],
    });
    const makeFooter = () => shouldIncludeFooter ? new Footer({
        children: [
            new Paragraph({
                border: { top: { style: BorderStyle.SINGLE, size: 6, color: '000000' } },
                tabStops: [{ type: TabStopType.RIGHT, position: 9500 }],
                children: [
                    new TextRun({ text: bosMeetingText, font: 'Arial', size: 16 }),
                    new TextRun({ text: `\t${acmMeetingText}`, font: 'Arial', size: 16 }),
                ],
            }),
        ],
    }) : undefined;
    const portraitProps = {
        page: { margin: { top: 850, bottom: 850, left: 850, right: 850 } },
    };
    const landscapeProps = {
        page: {
            size: { orientation: PageOrientation.LANDSCAPE },
            margin: { top: 600, bottom: 600, left: 600, right: 600 },
        },
    };
    const makeCoverParagraphs = (middleLines) => [
        new Paragraph({ spacing: { before: 1200, after: 300 }, alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'CURRICULUM AND DETAILED SYLLABI', bold: true, size: 24, font: 'Arial' })] }),
        new Paragraph({ spacing: { after: 300 }, alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'FOR', bold: true, size: 24, font: 'Arial' })] }),
        new Paragraph({ spacing: { after: 360 }, alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'iMCA DEGREE PROGRAMME', bold: true, size: 26, font: 'Arial' })] }),
        ...middleLines.map(l => new Paragraph({ spacing: { after: 180 }, alignment: AlignmentType.CENTER, children: [new TextRun({ text: l, bold: true, size: 24, font: 'Arial' })] })),
        new Paragraph({ spacing: { before: 240, after: 480 }, alignment: AlignmentType.CENTER, children: [new TextRun({ text: `ACADEMIC YEAR ${regYear} – ${nextYear} ONWARDS`, bold: true, size: 24, font: 'Arial' })] }),
        new Paragraph({ spacing: { after: 200 }, alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'THIAGARAJAR COLLEGE OF ENGINEERING', bold: true, size: 24, font: 'Arial' })] }),
        new Paragraph({ spacing: { after: 120 }, alignment: AlignmentType.CENTER, children: [new TextRun({ text: '(A Government Aided ISO 9001-2008 Certified', size: 22, font: 'Arial' })] }),
        new Paragraph({ spacing: { after: 120 }, alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'Autonomous Institution affiliated to Anna University)', size: 22, font: 'Arial' })] }),
        new Paragraph({ spacing: { after: 120 }, alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'MADURAI – 625 015, TAMILNADU', size: 22, font: 'Arial' })] }),
        new Paragraph({ spacing: { after: 120 }, alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'Phone: 0452 – 2482240, 41', size: 22, font: 'Arial' })] }),
        new Paragraph({ spacing: { after: 120 }, alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'Fax: 0452 2483427', size: 22, font: 'Arial' })] }),
        new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'Web: www.tce.edu', size: 22, color: '0563C1', underline: {}, font: 'Arial' })] }),
    ];
    const makeSection = (children, isLandscape = false) => ({
        properties: isLandscape ? landscapeProps : portraitProps,
        headers: { default: makeHeader() },
        ...(makeFooter() ? { footers: { default: makeFooter() } } : {}),
        children,
    });
    const cellBorder = { style: BorderStyle.SINGLE, size: 6, color: '000000' };
    const blackBorders = { top: cellBorder, bottom: cellBorder, left: cellBorder, right: cellBorder };
    const redBorder = { style: BorderStyle.SINGLE, size: 6, color: 'C00000' };
    const redBorders = { top: redBorder, bottom: redBorder, left: redBorder, right: redBorder };
    // Section 1: Cover 1
    const sec1 = makeSection(makeCoverParagraphs(['Department Vision and Mission']));
    // Section 2: Vision, Mission, PEOs, POs
    const sec2 = makeSection([
        new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'THIAGARAJAR COLLEGE OF ENGINEERING, MADURAI 625 015', bold: true, size: 24, font: 'Arial' })] }),
        new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 240 }, children: [new TextRun({ text: 'DEPARTMENT OF COMPUTER APPLICATIONS', bold: true, size: 24, font: 'Arial' })] }),
        new Paragraph({ spacing: { before: 120, after: 80 }, children: [new TextRun({ text: 'Vision', bold: true, size: 22, font: 'Arial' })] }),
        new Paragraph({ spacing: { after: 160 }, children: [new TextRun({ text: 'Transforming individuals into globally competent computing professionals to address technological challenges and contribute to societal development', size: 22, font: 'Arial' })] }),
        new Paragraph({ spacing: { before: 120, after: 80 }, children: [new TextRun({ text: 'Mission', bold: true, size: 22, font: 'Arial' })] }),
        new Paragraph({ spacing: { after: 80 }, children: [new TextRun({ text: 'The Department of iMCA is committed to:', size: 22, font: 'Arial' })] }),
        ...[
            'Empowering students with knowledge, skills, and attitude to develop competency in Computer applications through a well-defined curriculum',
            'Adopting innovative content delivery, assessment and continuous improvement methods to achieve desired outcomes',
            'Promoting active collaboration with Industry to address the technological needs of the society.',
            'Practicing ethical standards by the faculty and students.',
        ].map(b => new Paragraph({ bullet: { level: 0 }, spacing: { after: 60 }, children: [new TextRun({ text: b, size: 22, font: 'Arial' })] })),
        new Paragraph({ spacing: { before: 160, after: 80 }, children: [new TextRun({ text: 'PEOs', bold: true, size: 22, font: 'Arial' })] }),
        new Paragraph({ spacing: { after: 100 }, children: [new TextRun({ text: 'PEO1: Graduates will pursue a professional career in the domain of Computer Applications in industry or academia.', size: 22, font: 'Arial' })] }),
        new Paragraph({ spacing: { after: 100 }, children: [new TextRun({ text: 'PEO2: Graduates will demonstrate technical, managerial, and leadership skills to develop and manage computing solutions that address societal and industrial needs.', size: 22, font: 'Arial' })] }),
        new Paragraph({ spacing: { after: 160 }, children: [new TextRun({ text: 'PEO3: Graduates will demonstrate ethics, leadership, communication skills and lifelong learning for sustained career growth and societal contribution.', size: 22, font: 'Arial' })] }),
        new Paragraph({ spacing: { before: 120, after: 80 }, children: [new TextRun({ text: 'POs', bold: true, size: 22, font: 'Arial' })] }),
        ...[
            ['PO1 (Foundation Knowledge):', 'Apply knowledge of mathematics, programming logic and coding fundamentals for solution architecture and problem solving.'],
            ['PO2 (Problem Analysis):', 'Identify, review, formulate and analyze problems for primarily focusing on customer requirements using critical thinking frameworks.'],
            ['PO3 (Development of Solutions):', 'Design, develop and investigate problems with an innovative approach for solutions incorporating ESG/SDG goals.'],
            ['PO4 (Modern Tool Usage):', 'Select, adapt and apply modern computational tools such as development of algorithms with an understanding of the limitations including human biases.'],
            ['PO5 (Individual and Teamwork):', 'Function and communicate effectively as an individual or a team leader in diverse and multidisciplinary groups. Use methodologies such as agile.'],
            ['PO6 (Project Management and Finance):', 'Use the principles of project management such as scheduling, work breakdown structure and be conversant with the principles of Finance for profitable project management.'],
            ['PO7 (Ethics):', 'Commit to professional ethics in managing software projects with financial aspects. Learn to use new technologies for cyber security and insulate customers from malware.'],
            ['PO8 (Life-long Learning):', 'Change management skills and the ability to learn, keep up with contemporary technologies and ways of working.'],
        ].flatMap(([title, desc]) => [
            new Paragraph({ spacing: { before: 100, after: 40 }, children: [new TextRun({ text: title, bold: true, size: 22, font: 'Arial' })] }),
            new Paragraph({ spacing: { after: 100 }, children: [new TextRun({ text: desc, size: 22, font: 'Arial' })] }),
        ]),
    ]);
    // Section 3: Cover 2
    const sec3 = makeSection(makeCoverParagraphs(['CREDIT DISTRIBUTION', '&', 'SCHEDULING OF COURSES']));
    // Section 4: Credit Distribution
    const creditRowsMeta = [
        { code: 'BSC', label: 'Basic Science Courses (BSC)', always: true },
        { code: 'HSMC', label: 'Humanities and Social Sciences (HSMC)' },
        { code: 'ESC', label: 'Engineering Science Courses (ESC)' },
        { code: 'PCC', label: 'Professional Core Courses (PCC)', always: true },
        { code: 'PEC', label: 'Professional Elective Courses (PEC)', always: true },
        { code: 'OEC', label: 'Open Elective Courses (OEC)' },
        { code: 'EEC', label: 'Employability Enhancement Courses (EEC)', always: true },
    ].filter(r => r.always || (stats.categoryTotals[r.code] || 0) > 0);
    const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const formatTwoDigit = (n) => (n > 0 && n < 10 ? `0${n}` : String(n));
    const creditTable = new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: [
            new TableRow({
                children: ['S.No', 'Category of Courses', 'Credits Regular'].map(h => new TableCell({ borders: blackBorders, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: h, bold: true, size: 20, font: 'Arial' })] })] })),
            }),
            ...creditRowsMeta.map((row, idx) => new TableRow({
                children: [
                    new TableCell({ borders: blackBorders, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: letters[idx], bold: true, size: 20, font: 'Arial' })] })] }),
                    new TableCell({ borders: blackBorders, children: [new Paragraph({ children: [new TextRun({ text: row.label, size: 20, font: 'Arial' })] })] }),
                    new TableCell({ borders: blackBorders, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: formatTwoDigit(stats.categoryTotals[row.code] || 0), bold: true, color: '000080', size: 20, font: 'Arial' })] })] }),
                ],
            })),
            new TableRow({
                children: [
                    new TableCell({ borders: blackBorders, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: letters[creditRowsMeta.length], bold: true, size: 20, font: 'Arial' })] })] }),
                    new TableCell({ borders: blackBorders, children: [new Paragraph({ children: [new TextRun({ text: 'Internship and Mandatory Audit Courses (AC) as per Regulatory authorities (Non-Credit and not included in CGPA)', size: 20, font: 'Arial' })] })] }),
                    new TableCell({ borders: blackBorders, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: '-', bold: true, size: 20, font: 'Arial' })] })] }),
                ],
            }),
            new TableRow({
                children: [
                    new TableCell({ borders: blackBorders, children: [new Paragraph({ text: '' })] }),
                    new TableCell({ borders: blackBorders, children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: 'Minimum Credits to be earned for the award of the Degree', bold: true, size: 20, font: 'Arial' })] })] }),
                    new TableCell({ borders: blackBorders, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: String(stats.totalCredits), bold: true, size: 20, font: 'Arial' })] })] }),
                ],
            }),
        ],
    });
    const sec4 = makeSection([
        new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 140 }, children: [new TextRun({ text: 'Thiagarajar College of Engineering, Madurai - 625015', bold: true, underline: {}, size: 22, font: 'Arial' })] }),
        new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 200 }, children: [new TextRun({ text: `Credit Distribution for iMCA Degree Programme – ${regYear} – ${nextYear} Batch`, bold: true, size: 22, font: 'Arial' })] }),
        creditTable,
    ]);
    // Section 5: Scheduling of Courses (Landscape, 10 Semesters)
    const orderCols = Array.from({ length: stats.maxSemOrder }, (_, i) => i + 1);
    const schedTable = new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: [
            new TableRow({
                children: [
                    new TableCell({ rowSpan: 2, borders: redBorders, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'Sem', bold: true, size: 15, font: 'Arial' })] })] }),
                    new TableCell({ columnSpan: stats.maxSemOrder, borders: redBorders, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'Theory / Theory cum Practical / Practical', bold: true, size: 15, font: 'Arial' })] })] }),
                    new TableCell({ rowSpan: 2, borders: redBorders, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'Audit Courses (Mandatory Non-credit)', bold: true, size: 14, font: 'Arial' })] })] }),
                    new TableCell({ rowSpan: 2, borders: redBorders, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'Credit', bold: true, size: 15, font: 'Arial' })] })] }),
                ],
            }),
            new TableRow({
                children: orderCols.map(o => new TableCell({ borders: redBorders, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: String(o), bold: true, size: 15, font: 'Arial' })] })] })),
            }),
            ...Array.from({ length: 10 }, (_, idx) => {
                const sem = idx + 1;
                const semCourses = stats.bySemester[sem] || [];
                const auditCourses = semCourses.filter(c => (c.categoryAbbr || '').toUpperCase() === 'AC');
                const regularCourses = semCourses.filter(c => (c.categoryAbbr || '').toUpperCase() !== 'AC');
                const colMap = {};
                for (const o of orderCols)
                    colMap[o] = [];
                const unplaced = [];
                for (const c of regularCourses) {
                    const ord = Number(c.semesterOrder) || 0;
                    if (ord >= 1 && ord <= stats.maxSemOrder)
                        colMap[ord].push(c);
                    else
                        unplaced.push(c);
                }
                for (const c of unplaced) {
                    const emptyCol = orderCols.find(o => colMap[o].length === 0) || orderCols[orderCols.length - 1];
                    colMap[emptyCol].push(c);
                }
                const semCredits = regularCourses.reduce((sum, c) => sum + (Number(c.credits) || 0), 0);
                const makeCourseParas = (list) => list.length === 0
                    ? [new Paragraph({ text: '' })]
                    : list.flatMap(c => {
                        const color = getCategoryColorHex(c.categoryAbbr).replace('#', '');
                        return [
                            new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: c.courseCode || '', size: 13, color, font: 'Arial' })] }),
                            new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: c.courseName || '', size: 13, color, font: 'Arial' })] }),
                            new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 40 }, children: [new TextRun({ text: formatScheduleCourseTag(c), size: 13, color, font: 'Arial' })] }),
                        ];
                    });
                return new TableRow({
                    children: [
                        new TableCell({ borders: redBorders, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: ROMAN_SEMESTERS[idx], bold: true, size: 15, font: 'Arial' })] })] }),
                        ...orderCols.map(o => new TableCell({ borders: redBorders, children: makeCourseParas(colMap[o]) })),
                        new TableCell({ borders: redBorders, children: makeCourseParas(auditCourses) }),
                        new TableCell({ borders: redBorders, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: semCredits > 0 ? String(semCredits) : '-', bold: true, size: 15, font: 'Arial' })] })] }),
                    ],
                });
            }),
            new TableRow({
                children: [
                    new TableCell({ borders: redBorders, children: [new Paragraph({ text: '' })] }),
                    new TableCell({ columnSpan: stats.maxSemOrder + 1, borders: redBorders, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'Total', bold: true, size: 15, font: 'Arial' })] })] }),
                    new TableCell({ borders: redBorders, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: String(stats.totalCredits), bold: true, size: 15, font: 'Arial' })] })] }),
                ],
            }),
        ],
    });
    const sec5 = makeSection([
        new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'THIAGARAJAR COLLEGE OF ENGINEERING, MADURAI – 625 015', bold: true, size: 18, font: 'Arial' })] }),
        new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'DEPARTMENT OF COMPUTER APPLICATIONS', bold: true, size: 18, font: 'Arial' })] }),
        new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 120 }, children: [new TextRun({ text: 'SCHEDULING OF COURSES (iMCA – 5 Years)', bold: true, size: 18, font: 'Arial' })] }),
        schedTable,
    ], true);
    // Section 6: Categorization of Courses
    const catSections = [
        { code: 'BSC', title: 'List of Basic Science Course' },
        { code: 'HSMC', title: 'List of Humanities and Social Sciences' },
        { code: 'ESC', title: 'List of Engineering Science Courses' },
        { code: 'PCC', title: 'List of Professional Core Courses' },
        { code: 'PEC', title: 'Programme Elective Courses' },
        { code: 'OEC', title: 'Open Elective Courses' },
        { code: 'EEC', title: 'Employability Enhancement Courses (EEC)' },
        { code: 'AC', title: 'Audit Course', hideCredits: true },
    ];
    const sec6 = makeSection([
        new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'THIAGARAJAR COLLEGE OF ENGINEERING, MADURAI- 625 015', bold: true, size: 22, font: 'Arial' })] }),
        new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: '(A Govt. Aided, ISO 9001:2008 certified Autonomous Institution affiliated to Anna University)', size: 20, font: 'Arial' })] }),
        new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 80 }, children: [new TextRun({ text: 'iMCA (Integrated Master of Computer Applications) Programme', bold: true, size: 22, font: 'Arial' })] }),
        new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 80, after: 160 }, children: [new TextRun({ text: 'Categorization of Courses', bold: true, underline: {}, size: 22, font: 'Arial' })] }),
        ...catSections.flatMap(sec => {
            const list = stats.byCategory[sec.code] || [];
            if (list.length === 0)
                return [];
            const secCredits = stats.categoryTotals[sec.code] || 0;
            return [
                new Paragraph({ spacing: { before: 120, after: 60 }, children: [new TextRun({ text: `${sec.title} (${sec.hideCredits ? 0 : secCredits})`, bold: true, underline: {}, size: 21, font: 'Arial' })] }),
                ...list.map(c => new Paragraph({
                    indent: { left: 720 },
                    spacing: { after: 30 },
                    children: [new TextRun({ text: `${c.courseCode || ''} - ${c.courseName || ''}${sec.hideCredits ? '' : ` (${Number(c.credits) || 0})`}`, size: 20, font: 'Arial' })],
                })),
            ];
        }),
    ]);
    // Section 7: Cover 3 (First to Tenth Semester)
    const sec7 = makeSection(makeCoverParagraphs(['FIRST TO TENTH SEMESTER']));
    // Section 8: Courses of Study (Semesters I-X)
    const studyGroupOrder = [
        { key: 'THEORY', label: 'THEORY' },
        { key: 'TCP', label: 'THEORY CUM PRACTICAL' },
        { key: 'ELECTIVE', label: 'ELECTIVE' },
        { key: 'PRACTICAL', label: 'PRACTICAL' },
        { key: 'AUDIT', label: 'AUDIT COURSES' },
    ];
    const studyChildren = [
        new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'THIAGARAJAR COLLEGE OF ENGINEERING: MADURAI – 625 015', bold: true, size: 22, font: 'Arial' })] }),
        new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'Integrated Master of Computer Applications (iMCA) Degree Program (5 Years)', bold: true, size: 21, font: 'Arial' })] }),
        new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'COURSES OF STUDY', bold: true, size: 21, font: 'Arial' })] }),
        new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 160 }, children: [new TextRun({ text: `(For the candidates admitted from ${regYear}-${nextYear} onwards)`, bold: true, size: 20, font: 'Arial' })] }),
    ];
    for (let idx = 0; idx < 10; idx++) {
        const sem = idx + 1;
        const semCourses = stats.bySemester[sem] || [];
        if (semCourses.length === 0)
            continue;
        const sumL = semCourses.reduce((s, c) => s + (Number(c.L) || 0), 0);
        const sumT = semCourses.reduce((s, c) => s + (Number(c.T) || 0), 0);
        const sumP = semCourses.reduce((s, c) => s + (Number(c.P) || 0), 0);
        const sumCr = semCourses.reduce((s, c) => s + ((c.categoryAbbr || '').toUpperCase() === 'AC' ? 0 : (Number(c.credits) || 0)), 0);
        const rows = [
            new TableRow({
                children: [
                    new TableCell({ rowSpan: 2, borders: blackBorders, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'Course code', bold: true, size: 18, font: 'Arial' })] })] }),
                    new TableCell({ rowSpan: 2, borders: blackBorders, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'Name of the Course', bold: true, size: 18, font: 'Arial' })] })] }),
                    new TableCell({ rowSpan: 2, borders: blackBorders, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'Category', bold: true, size: 18, font: 'Arial' })] })] }),
                    new TableCell({ columnSpan: 3, borders: blackBorders, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'No. of Hours / Week', bold: true, size: 18, font: 'Arial' })] })] }),
                    new TableCell({ rowSpan: 2, borders: blackBorders, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'Credits', bold: true, size: 18, font: 'Arial' })] })] }),
                ],
            }),
            new TableRow({
                children: ['L', 'T', 'P'].map(h => new TableCell({ borders: blackBorders, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: h, bold: true, size: 18, font: 'Arial' })] })] })),
            }),
        ];
        for (const grp of studyGroupOrder) {
            const items = semCourses.filter(c => getStudyGroupKey(c) === grp.key);
            if (items.length === 0)
                continue;
            rows.push(new TableRow({
                children: [new TableCell({ columnSpan: 7, borders: blackBorders, children: [new Paragraph({ children: [new TextRun({ text: grp.label, bold: true, size: 18, font: 'Arial' })] })] })],
            }));
            for (const c of items) {
                const isAc = (c.categoryAbbr || '').toUpperCase() === 'AC';
                rows.push(new TableRow({
                    children: [
                        new TableCell({ borders: blackBorders, children: [new Paragraph({ children: [new TextRun({ text: c.courseCode || '', size: 18, font: 'Arial' })] })] }),
                        new TableCell({ borders: blackBorders, children: [new Paragraph({ children: [new TextRun({ text: c.courseName || '', size: 18, font: 'Arial' })] })] }),
                        new TableCell({ borders: blackBorders, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: c.categoryAbbr || '', size: 18, font: 'Arial' })] })] }),
                        new TableCell({ borders: blackBorders, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: (Number(c.L) || 0) > 0 ? String(c.L) : '-', size: 18, font: 'Arial' })] })] }),
                        new TableCell({ borders: blackBorders, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: (Number(c.T) || 0) > 0 ? String(c.T) : '-', size: 18, font: 'Arial' })] })] }),
                        new TableCell({ borders: blackBorders, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: (Number(c.P) || 0) > 0 ? String(c.P) : '-', size: 18, font: 'Arial' })] })] }),
                        new TableCell({ borders: blackBorders, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: isAc ? '-' : String(Number(c.credits) || 0), size: 18, font: 'Arial' })] })] }),
                    ],
                }));
            }
        }
        rows.push(new TableRow({
            children: [
                new TableCell({ columnSpan: 3, borders: blackBorders, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'Total', bold: true, size: 18, font: 'Arial' })] })] }),
                new TableCell({ borders: blackBorders, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: String(sumL), bold: true, size: 18, font: 'Arial' })] })] }),
                new TableCell({ borders: blackBorders, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: String(sumT), bold: true, size: 18, font: 'Arial' })] })] }),
                new TableCell({ borders: blackBorders, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: String(sumP), bold: true, size: 18, font: 'Arial' })] })] }),
                new TableCell({ borders: blackBorders, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: String(sumCr), bold: true, size: 18, font: 'Arial' })] })] }),
            ],
        }));
        studyChildren.push(new Paragraph({ spacing: { before: 140, after: 60 }, children: [new TextRun({ text: `${SEMESTER_ORDINALS[idx]} SEMESTER`, bold: true, size: 20, font: 'Arial' })] }), new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows }));
    }
    studyChildren.push(new Paragraph({ spacing: { before: 160 }, children: [new TextRun({ text: `Total credits to be earned for the award of degree: ${stats.totalCredits}`, bold: true, size: 20, font: 'Arial' })] }));
    const sec8 = makeSection(studyChildren);
    // Section 9: Scheme of Examinations (Semesters I-X)
    const examChildren = [
        new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'THIAGARAJAR COLLEGE OF ENGINEERING, MADURAI – 625 015', bold: true, size: 22, font: 'Arial' })] }),
        new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'Integrated Master of Computer Applications (iMCA) Degree Program', bold: true, size: 21, font: 'Arial' })] }),
        new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'SCHEME OF EXAMINATIONS', bold: true, size: 21, font: 'Arial' })] }),
        new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 160 }, children: [new TextRun({ text: `(For the candidates admitted from ${regYear}-${nextYear} onwards)`, bold: true, size: 20, font: 'Arial' })] }),
    ];
    for (let idx = 0; idx < 10; idx++) {
        const sem = idx + 1;
        const semCourses = (stats.bySemester[sem] || []).filter(c => (c.categoryAbbr || '').toUpperCase() !== 'AC');
        if (semCourses.length === 0)
            continue;
        let serialNo = 1;
        const rows = [
            new TableRow({
                children: [
                    new TableCell({ rowSpan: 2, borders: blackBorders, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'S.No.', bold: true, size: 17, font: 'Arial' })] })] }),
                    new TableCell({ rowSpan: 2, borders: blackBorders, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'Sub. Code', bold: true, size: 17, font: 'Arial' })] })] }),
                    new TableCell({ rowSpan: 2, borders: blackBorders, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'Name of the Course', bold: true, size: 17, font: 'Arial' })] })] }),
                    new TableCell({ rowSpan: 2, borders: blackBorders, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'Duration of Terminal Exam. in Hrs.', bold: true, size: 17, font: 'Arial' })] })] }),
                    new TableCell({ columnSpan: 3, borders: blackBorders, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'Marks', bold: true, size: 17, font: 'Arial' })] })] }),
                    new TableCell({ columnSpan: 2, borders: blackBorders, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'Minimum Pass Mark for 100', bold: true, size: 17, font: 'Arial' })] })] }),
                ],
            }),
            new TableRow({
                children: ['Continuous Assessment *', 'Terminal Exam **', 'Max. Marks', 'Terminal Exam', 'Total'].map(h => new TableCell({ borders: blackBorders, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: h, bold: true, size: 16, font: 'Arial' })] })] })),
            }),
        ];
        for (const grp of studyGroupOrder.filter(g => g.key !== 'AUDIT')) {
            const items = semCourses.filter(c => getStudyGroupKey(c) === grp.key);
            if (items.length === 0)
                continue;
            rows.push(new TableRow({
                children: [new TableCell({ columnSpan: 9, borders: blackBorders, children: [new Paragraph({ children: [new TextRun({ text: grp.label, bold: true, size: 17, font: 'Arial' })] })] })],
            }));
            for (const c of items) {
                const marks = getExamMarks(c);
                rows.push(new TableRow({
                    children: [
                        new TableCell({ borders: blackBorders, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: String(serialNo++), size: 17, font: 'Arial' })] })] }),
                        new TableCell({ borders: blackBorders, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: c.courseCode || '', size: 17, font: 'Arial' })] })] }),
                        new TableCell({ borders: blackBorders, children: [new Paragraph({ children: [new TextRun({ text: c.courseName || '', size: 17, font: 'Arial' })] })] }),
                        new TableCell({ borders: blackBorders, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: '3', size: 17, font: 'Arial' })] })] }),
                        new TableCell({ borders: blackBorders, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: String(marks.ca), size: 17, font: 'Arial' })] })] }),
                        new TableCell({ borders: blackBorders, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: String(marks.te), size: 17, font: 'Arial' })] })] }),
                        new TableCell({ borders: blackBorders, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: '100', size: 17, font: 'Arial' })] })] }),
                        new TableCell({ borders: blackBorders, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: '45', size: 17, font: 'Arial' })] })] }),
                        new TableCell({ borders: blackBorders, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: '50', size: 17, font: 'Arial' })] })] }),
                    ],
                }));
            }
        }
        examChildren.push(new Paragraph({ spacing: { before: 140, after: 60 }, children: [new TextRun({ text: `${SEMESTER_ORDINALS[idx]} SEMESTER`, bold: true, size: 20, font: 'Arial' })] }), new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows }));
    }
    examChildren.push(new Paragraph({
        spacing: { before: 140 },
        children: [new TextRun({ text: '* Continuous Assessment (CA) evaluation pattern will differ from subject to subject and for different tests. This will have to be declared in advance to students. The department will put a process in place to ensure that the actual test paper follow the declared pattern.', size: 18, font: 'Arial' })],
    }));
    const sec9 = makeSection(examChildren);
    // Section 10: Cover 4 (Detailed Syllabi)
    const sec10 = makeSection(makeCoverParagraphs(['DETAILED SYLLABI', 'FIRST TO TENTH SEMESTER']));
    return [sec1, sec2, sec3, sec4, sec5, sec6, sec7, sec8, sec9, sec10];
}
export async function generateImcaFrontPagesDocx(courses, options = {}) {
    const sections = buildImcaFrontPagesDocxSections(courses, options);
    const doc = new Document({
        styles: {
            default: {
                document: {
                    run: { font: 'Arial', size: 22, color: '000000' },
                },
            },
        },
        sections,
    });
    return Packer.toBuffer(doc);
}
