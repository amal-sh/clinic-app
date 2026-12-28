import { getLiveAge } from './ageHelper';
import { getLetterhead, escapeHTML, formatDateDMY } from './letterhead';

const filled = (v) => String(v ?? '').trim();

const workContent = (name, age, data) => {
  const designation = filled(data.designation);
  return `
        <div class="content">
          This is to certify that <b>${name}</b>${designation ? `, <b>${escapeHTML(designation)}</b>` : ''}${age ? `, of age <b>${age}</b> years,` : ''}
          is physically and mentally fit to join duty.
        </div>`;
};

const surgeryContent = (name, age, data) => {
  const history = (data.history || []).map(filled).filter(Boolean).map(escapeHTML);
  const anaesthesia = data.anaesthesia === 'GA' ? 'General Anaesthesia (GA)' : 'Local Anaesthesia (LA)';
  const bp = filled(data.bpSystolic) && filled(data.bpDiastolic) ? `${filled(data.bpSystolic)}/${filled(data.bpDiastolic)}` : '';

  // Only the readings that were entered are printed
  const section = (title, items) => {
    const rows = items
      .filter(([, value]) => filled(value))
      .map(([label, value, unit]) => `<tr><td>${label}</td><td>: &nbsp;<b>${escapeHTML(filled(value))}</b> ${unit}</td></tr>`)
      .join('');
    return rows ? `<div class="section"><div class="section-title">${title}</div><table>${rows}</table></div>` : '';
  };

  // "has H/o" only appears when there is a history to list
  const details = [
    age && `of age <b>${age}</b> years`,
    history.length && `has H/o <b>${history.join(', ')}</b>`,
  ].filter(Boolean).join(', ');

  return `
        <div class="to-block">To,<br>${[data.doctorName, data.referTo].map(filled).filter(Boolean).map(escapeHTML).join('<br>')}</div>
        <div class="salutation">Sir/Madam,</div>
        ${details ? `<div class="content">This patient, <b>${name}</b>, ${details}.</div>` : ''}
        ${section('On Examination', [
          ['Pulse', data.pulse, '/min'],
          ['Blood Pressure', bp, 'mmHg'],
        ])}
        ${section('Investigations', [
          ['Random Blood Sugar', data.rbs, 'mg/dL'],
          ['Haemoglobin', data.hb, 'g/dL'],
          ['Serum Creatinine', data.creatinine, 'mg/dL'],
          ['ECG', data.ecg, ''],
        ])}
        <div class="content">
          ${details ? 'This patient' : `This patient, <b>${name}</b>,`} is <b class="status">${data.status === 'UNFIT' ? 'Unfit' : 'Fit'}</b> for ${filled(data.surgeryName) ? `<b>${escapeHTML(filled(data.surgeryName))}</b>` : 'surgery'} under <b>${anaesthesia}</b>.
        </div>`;
};

/**
 * kind: 'WORK' | 'SURGERY'
 * WORK data:    { designation }
 * SURGERY data: { referTo, doctorName (optional), surgeryName (optional), history[], pulse, bpSystolic, bpDiastolic, rbs, hb, creatinine, ecg,
 *                 status: 'FIT' | 'UNFIT', anaesthesia: 'LA' | 'GA' }
 */
export const generateFitnessHTML = (patient, kind, data, issueDate, settings = {}) => {
  const { html: letterhead, css, scale, docName, docReg, place } = getLetterhead(settings);

  const rawAge = filled(getLiveAge(patient));
  const age = rawAge === '-' ? '' : escapeHTML(rawAge);
  const name = escapeHTML(patient.name);
  const isSurgery = kind === 'SURGERY';

  return `
    <html>
    <head>
      <meta charset="utf-8">
      <style>${css}
        .letter { font-size: ${scale.content}; }
        .title { text-align: center; font-size: ${scale.title}; font-weight: 800; text-decoration: underline; text-transform: uppercase; margin: ${isSurgery ? '20px 0' : '35px 0 30px'}; }
        .to-block { margin-bottom: 14px; line-height: 1.4; }
        .salutation { margin-bottom: 10px; }
        .content { text-align: justify; line-height: ${isSurgery ? 1.7 : 2}; }
        .section { margin: 12px 0; }
        .section-title { font-weight: 700; text-decoration: underline; margin-bottom: 2px; }
        table { border-collapse: collapse; font-size: inherit; }
        td { padding: 2px 0; vertical-align: top; }
        td:first-child { width: 48mm; white-space: nowrap; }
        .status { text-transform: uppercase; }
        .footer { margin-top: ${isSurgery ? '35px' : '50px'}; display: flex; justify-content: space-between; align-items: flex-end; page-break-inside: avoid; }
        .signature-area { text-align: center; width: 200px; }
      </style>
    </head>
    <body>
      ${letterhead}

      <div class="letter">
        <div class="title">Fitness Certificate</div>
        ${isSurgery ? surgeryContent(name, age, data) : workContent(name, age, data)}

        <div class="footer">
          <div>
            <b>Date:</b> ${formatDateDMY(issueDate)}<br>
            <b>Place:</b> ${place}
          </div>
          <div class="signature-area">
            <br><br>
            <b>${docName}</b><br>
            Reg. No: ${docReg}
          </div>
        </div>
      </div>
    </body>
    </html>
  `;
};
