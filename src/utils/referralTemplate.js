import { getLiveAge } from './ageHelper';
import { getLetterhead, escapeHTML, formatDateDMY } from './letterhead';

export const REFERRAL_OPENING = 'This patient admitted with ';
export const REFERRAL_CLOSING = 'Referring to you for expert management.';
export const DEFAULT_REFERRAL_BODY = `${REFERRAL_OPENING}\n\n${REFERRAL_CLOSING}`;

/**
 * data: { refDoctor, refDepartment, refHospital, salutation, body, letterDate }
 */
export const generateReferralHTML = (patient, data, settings = {}) => {
  const { html: letterhead, css, scale, docName, docReg, place } = getLetterhead(settings);

  const prefix = patient.gender === 'Male' ? 'Mr.' : (patient.gender === 'Female' ? 'Mrs.' : 'Mr./Mrs.');
  const age = getLiveAge(patient);

  const toLines = [data.refDoctor, data.refDepartment, data.refHospital]
    .map(s => (s || '').trim())
    .filter(Boolean)
    .map(escapeHTML);

  const salutation = escapeHTML(data.salutation || 'Respected Sir/Madam,');

  return `
    <html>
    <head>
      <meta charset="utf-8">
      <style>${css}
        /* Letter */
        .letter { font-size: ${scale.content}; }
        .to-block { margin-bottom: 18px; line-height: 1.4; }
        .salutation { margin-bottom: 12px; }
        .subject { margin-bottom: 14px; }
        .subject b { text-decoration: underline; }
        .body { white-space: pre-wrap; text-align: justify; line-height: 1.8; }
        .footer { margin-top: 40px; display: flex; justify-content: space-between; align-items: flex-end; }
        .signature-area { text-align: center; width: 200px; }
      </style>
    </head>
    <body>
      ${letterhead}

      <div class="letter">
        ${toLines.length ? `<div class="to-block">To,<br>${toLines.join('<br>')}</div>` : ''}

        <div class="salutation">${salutation}</div>

        <div class="subject">
          <b>Sub:</b> Referral of <b>${prefix} ${escapeHTML(patient.name)}</b>, ${escapeHTML(age)} / ${escapeHTML(patient.gender || '')}
        </div>

        <div class="body">${escapeHTML((data.body || '').trim())}</div>

        <div class="footer">
          <div>
            <b>Place:</b> ${place}<br>
            <b>Date:</b> ${formatDateDMY(data.letterDate)}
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
