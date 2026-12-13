import { marinaLogo } from './marinaLogo';
import { getLiveAge } from './ageHelper';

// Text typed by the doctor must not be read as HTML
const escapeHTML = (str = '') =>
  String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const formatDateDMY = (dateStr) => {
  const d = dateStr ? new Date(dateStr) : new Date();
  if (isNaN(d)) return '';
  return `${String(d.getDate()).padStart(2, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}-${d.getFullYear()}`;
};

export const REFERRAL_OPENING = 'This patient admitted with ';
export const REFERRAL_CLOSING = 'Referring to you for expert management.';
export const DEFAULT_REFERRAL_BODY = `${REFERRAL_OPENING}\n\n${REFERRAL_CLOSING}`;

/**
 * data: { refDoctor, refDepartment, refHospital, salutation, body, letterDate }
 */
export const generateReferralHTML = (patient, data, settings = {}) => {
  const isA5 = settings.paperSize === 'A5';
  const isMarina = settings.letterheadTemplate === 'marina';

  const scale = {
    padding: isA5 ? '10mm' : '15mm',
    h1: isA5 ? '15pt' : '18pt',
    h2: isA5 ? '11pt' : '13pt',
    small: isA5 ? '8pt' : '9pt',
    content: isA5 ? '10pt' : '12pt',
  };

  const docName = settings.doctorName || (isMarina ? 'Dr. T.R. SHANTO' : 'Dr. SHANTO T.R.');
  const docQual = settings.qualification || (isMarina ? 'MBBS; MD' : 'M.B.B.S., MD (Gen. Med.)');
  const docSpec = settings.speciality || 'Consultant Physician';
  const docReg = settings.regNumber || '26315';
  const clinicName = settings.clinicName || "Dr. SHANTO'S CLINIC";
  const address = settings.address || 'PERINJANAM, THRISSUR';
  const phone = settings.phone || '9495280251';
  const place = isMarina ? 'Irinjalakuda' : (address.split(',')[0] || '').trim();

  const prefix = patient.gender === 'Male' ? 'Mr.' : (patient.gender === 'Female' ? 'Mrs.' : 'Mr./Mrs.');
  const age = getLiveAge(patient);

  const toLines = [data.refDoctor, data.refDepartment, data.refHospital]
    .map(s => (s || '').trim())
    .filter(Boolean)
    .map(escapeHTML);

  const salutation = escapeHTML(data.salutation || 'Respected Sir/Madam,');

  const letterhead = isMarina
    ? `
      <div class="top-phone">Phone : 2825261, 2825361, 8089265361</div>
      <div class="marina-header">
        <img src="${marinaLogo}" width="65" height="65" alt="Marina Logo" style="display:block; margin-right:15px;" />
        <div>
          <span class="marina-title-main">Marina Hospital,</span>
          <span class="marina-title-sub"> Irinjalakuda</span>
        </div>
      </div>
      <div class="m-doc">
        <h2>${escapeHTML(docName)}</h2>
        <p>${escapeHTML(docQual)}</p>
        <p>${escapeHTML(docSpec)}</p>
        <p>Reg. No. ${escapeHTML(docReg)}</p>
      </div>
      <div class="m-thick"></div><div class="m-thin"></div>
    `
    : `
      <div class="clinic-header">
        <h1>${escapeHTML(clinicName)}, ${escapeHTML(address.split(',')[0])}</h1>
      </div>
      <div class="header-content">
        <div class="doc-details">
          <h2>${escapeHTML(docName)}</h2>
          <p>${escapeHTML(docQual)}</p>
          <p>${escapeHTML(docSpec)}${docReg ? ', Reg. No: ' + escapeHTML(docReg) : ''}</p>
          <p>Contact No: ${escapeHTML(phone)}</p>
        </div>
        <div class="consultation-timings">
          പരിശോധന സമയം:<br>
          രാവിലെ 8.00 - 11.30<br>
          വൈകിട്ട് 1.30 - 5.00<br>
          ഞായർ മുടക്കം
        </div>
      </div>
    `;

  return `
    <html>
    <head>
      <meta charset="utf-8">
      <style>
        @page { size: ${isA5 ? 'A5' : 'A4'}; margin: 0; }
        body {
          font-family: "Helvetica", "Arial", sans-serif;
          padding: ${scale.padding};
          color: #000;
          margin: 0;
          line-height: 1.5;
          -webkit-print-color-adjust: exact;
        }
        b, strong { font-weight: 700; }

        /* Default letterhead */
        .clinic-header { text-align: center; padding-bottom: 5px; margin-bottom: 12px; position: relative; border-bottom: 2pt solid #000; }
        .clinic-header::after { content: ""; position: absolute; bottom: -4pt; left: 0; right: 0; border-bottom: 0.5pt solid #000; }
        .clinic-header h1 { margin: 0; font-size: ${scale.h1}; font-weight: 800; text-transform: uppercase; letter-spacing: 1px; }
        .header-content { display: flex; justify-content: space-between; align-items: flex-start; padding-bottom: 8px; border-bottom: 2pt solid #000; position: relative; margin-bottom: 20px; }
        .header-content::after { content: ""; position: absolute; bottom: -4pt; left: 0; right: 0; border-bottom: 0.5pt solid #000; }
        .doc-details { width: 60%; }
        .doc-details h2 { margin: 0; font-size: ${scale.h2}; font-weight: 800; text-transform: uppercase; letter-spacing: 1px; }
        .doc-details p { margin: 2px 0; font-size: ${scale.small}; font-weight: 600; }
        .consultation-timings { width: 38%; text-align: right; font-size: ${scale.small}; font-weight: 600; line-height: 1.4; }

        /* Marina letterhead */
        .top-phone { text-align: right; font-size: ${scale.small}; margin-bottom: 5px; color: #333; }
        .marina-header { display: flex; align-items: center; margin-bottom: 5px; }
        .marina-title-main { font-size: 24pt; font-weight: 800; color: #2e1d70; letter-spacing: -0.5px; }
        .marina-title-sub { font-size: 16pt; font-weight: 500; color: #2e1d70; }
        .m-doc { margin: 5px 0; }
        .m-doc h2 { margin: 0; font-size: 14pt; font-weight: 800; color: #2e1d70; }
        .m-doc p { margin: 2px 0; font-size: ${scale.small}; }
        .m-thick { border-bottom: 2pt solid #2e1d70; margin-bottom: 2px; }
        .m-thin { border-bottom: 0.5pt solid #2e1d70; margin-bottom: 20px; }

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
            <b>Place:</b> ${escapeHTML(place)}<br>
            <b>Date:</b> ${formatDateDMY(data.letterDate)}
          </div>
          <div class="signature-area">
            <br><br>
            <b>${escapeHTML(docName)}</b><br>
            Reg. No: ${escapeHTML(docReg)}
          </div>
        </div>
      </div>
    </body>
    </html>
  `;
};
