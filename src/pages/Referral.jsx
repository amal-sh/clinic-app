import React, { useState, useEffect } from 'react';
import { Printer, Save, Eye, X, CheckCircle, Send, UserCheck } from 'lucide-react';
import { generateReferralHTML, REFERRAL_OPENING, DEFAULT_REFERRAL_BODY } from '../utils/referralTemplate';
import { useSaveLock } from '../utils/useSaveLock';

const SALUTATIONS = ['Respected Sir/Madam,', 'Dear Sir/Madam,', 'Dear Doctor,'];

// Suggestions only: the doctor can type any other department.
// keywords: other words that should also find the department
const DEPARTMENTS = [
  { name: 'Cardiology', keywords: 'heart' },
  { name: 'Orthopaedics', keywords: 'orthopedics bone' },
  { name: 'ENT', keywords: 'ear nose throat' },
  { name: 'Gastroenterology', keywords: 'stomach' },
  { name: 'General Surgery', keywords: '' },
  { name: 'General Medicine', keywords: '' },
  { name: 'Neurology', keywords: 'brain' },
  { name: 'Neurosurgery', keywords: 'surgery' },
  { name: 'Nephrology', keywords: 'kidney' },
  { name: 'Urology', keywords: '' },
  { name: 'Pulmonology', keywords: 'chest lung respiratory' },
  { name: 'Endocrinology', keywords: 'diabetes thyroid' },
  { name: 'Dermatology', keywords: 'skin' },
  { name: 'Ophthalmology', keywords: 'eye' },
  { name: 'Obstetrics & Gynaecology', keywords: 'gynecology obg' },
  { name: 'Paediatrics', keywords: 'pediatrics child' },
  { name: 'Psychiatry', keywords: '' },
  { name: 'Oncology', keywords: 'cancer' },
].map(d => ({ ...d, label: `Dept. of ${d.name}` }));

// Matches the start of words, so "ent" finds ENT but not Gastroenterology
const filterDepartments = (text) => {
  if (DEPARTMENTS.some(d => d.label === text)) return DEPARTMENTS;
  const q = text.trim().toLowerCase().replace(/^(dept\.?|department)(\s+of\b)?\s*/, '');
  if (!q) return DEPARTMENTS;
  return DEPARTMENTS.filter(d => ` ${d.name} ${d.keywords}`.toLowerCase().includes(` ${q}`));
};

const Referral = ({ patient, onBack }) => {
  const todayStr = new Date().toLocaleString('sv-SE').split(' ')[0];

  const [refDoctor, setRefDoctor] = useState('');
  const [refDepartment, setRefDepartment] = useState('');
  const [refHospital, setRefHospital] = useState('');
  const [salutation, setSalutation] = useState(SALUTATIONS[0]);
  const [body, setBody] = useState(DEFAULT_REFERRAL_BODY);
  const [letterDate, setLetterDate] = useState(todayStr);

  const [settings, setSettings] = useState({});
  const [knownDoctors, setKnownDoctors] = useState([]);
  const [showDoctorSuggestions, setShowDoctorSuggestions] = useState(false);
  const [showDeptSuggestions, setShowDeptSuggestions] = useState(false);

  const [toast, setToast] = useState(null);
  const [showPreview, setShowPreview] = useState(false);
  const [previewContent, setPreviewContent] = useState('');
  const { saving, lock, unlock } = useSaveLock();

  useEffect(() => {
    (async () => {
      setSettings(await window.api.getSettings());
      setKnownDoctors(await window.api.getReferralDoctors());
    })();
    const close = () => setShowDoctorSuggestions(false);
    document.addEventListener('click', close);
    return () => document.removeEventListener('click', close);
  }, []);

  const filteredDoctors = knownDoctors.filter(d => {
    const q = refDoctor.trim().toLowerCase();
    if (!q) return true;
    return [d.ref_doctor, d.ref_department, d.ref_hospital]
      .some(v => (v || '').toLowerCase().includes(q));
  }).slice(0, 8);

  const filteredDepartments = filterDepartments(refDepartment);

  const pickDoctor = (d) => {
    setRefDoctor(d.ref_doctor || '');
    setRefDepartment(d.ref_department || '');
    setRefHospital(d.ref_hospital || '');
    setShowDoctorSuggestions(false);
  };

  // If the doctor's name is filled, "Dear Dr. X," becomes an option
  const salutationOptions = [...SALUTATIONS];
  if (refDoctor.trim()) {
    const name = refDoctor.trim().split(',')[0];
    salutationOptions.push(`Dear ${/^dr\.?\s/i.test(name) ? name : 'Dr. ' + name},`);
  }
  // A "Dear Dr. X," chosen earlier stops matching once the name is edited
  const activeSalutation = salutationOptions.includes(salutation) ? salutation : SALUTATIONS[0];

  const letterData = () => ({
    refDoctor: refDoctor.trim(),
    refDepartment: refDepartment.trim(),
    refHospital: refHospital.trim(),
    salutation: activeSalutation,
    body: body.trim(),
    letterDate,
  });

  const validate = () => {
    if (!body.trim() || body.trim() === DEFAULT_REFERRAL_BODY.trim()) {
      showToast('⚠️ Please write the referral details', 'error');
      return false;
    }
    if (!letterDate) { showToast('⚠️ Please select the date', 'error'); return false; }
    return true;
  };

  const handlePreview = () => {
    if (!validate()) return;
    setPreviewContent(generateReferralHTML(patient, letterData(), settings));
    setShowPreview(true);
  };

  const handleSave = async (shouldPrint) => {
    if (!validate() || !lock()) return;
    const data = letterData();
    const result = await window.api.saveReferral({ patientId: patient.id, ...data });

    if (result.success) {
      if (shouldPrint) {
        await window.api.printPrescription(generateReferralHTML(patient, data, settings));
        showToast('✅ Saved & Sent to Printer', 'success');
      } else {
        showToast('✅ Referral Letter Saved', 'success');
      }
      setTimeout(() => onBack(), 1500);
    } else {
      unlock();
      showToast('❌ Error: ' + result.error, 'error');
    }
  };

  const showToast = (message, type) => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const labelStyle = { display: 'block', fontSize: '11px', fontWeight: 800, color: '#475569', marginBottom: '8px', textTransform: 'uppercase' };

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', position: 'relative' }}>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '20px', gap: '10px' }}>
        <button className="btn btn-secondary hover-effect" onClick={handlePreview}><Eye size={18} /> Preview</button>
        <button className="btn btn-secondary hover-effect" onClick={() => handleSave(false)} disabled={saving}><Save size={18} /> Save Only</button>
        <button className="btn btn-primary hover-effect" onClick={() => handleSave(true)} disabled={saving}><Printer size={18} /> Save & Print</button>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', display: 'flex', justifyContent: 'center' }}>
        <div style={{
          backgroundColor: 'white', padding: '30px 40px', borderRadius: '12px',
          border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)',
          maxWidth: '750px', width: '100%', height: 'fit-content'
        }}>
          <h3 style={{ marginTop: 0, marginBottom: '25px', color: '#1e293b', display: 'flex', alignItems: 'center', gap: '10px', borderBottom: '1px solid #f1f5f9', paddingBottom: '15px' }}>
            <Send size={22} color="#8b5cf6" />
            Referral Letter
          </h3>

          {/* REFERRED TO */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '20px' }}>
            <div style={{ position: 'relative' }}>
              <label style={labelStyle}>Refer To (Doctor) (Optional)</label>
              <input
                className="form-input"
                placeholder="e.g. Dr. Rajesh Kumar, MD"
                value={refDoctor}
                onChange={(e) => { setRefDoctor(e.target.value); setShowDoctorSuggestions(true); }}
                onClick={(e) => { e.stopPropagation(); setShowDoctorSuggestions(true); }}
                onBlur={() => setShowDoctorSuggestions(false)}
                style={{ width: '100%' }}
                autoComplete="off"
              />
              {showDoctorSuggestions && filteredDoctors.length > 0 && (
                <ul className="custom-dropdown">
                  {filteredDoctors.map((d, i) => (
                    <li key={i} onMouseDown={(e) => { e.preventDefault(); pickDoctor(d); }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 700 }}>
                        <UserCheck size={13} /> {d.ref_doctor}
                      </div>
                      <div style={{ fontSize: '12px', color: '#64748b' }}>
                        {[d.ref_department, d.ref_hospital].filter(Boolean).join(' · ')}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div style={{ position: 'relative' }}>
              <label style={labelStyle}>Speciality / Department (Optional)</label>
              <input
                className="form-input"
                placeholder="Select or type, e.g. Dept. of Cardiology"
                value={refDepartment}
                onChange={(e) => { setRefDepartment(e.target.value); setShowDeptSuggestions(true); }}
                onFocus={() => setShowDeptSuggestions(true)}
                onClick={(e) => { e.stopPropagation(); setShowDeptSuggestions(true); }}
                onBlur={() => setShowDeptSuggestions(false)}
                style={{ width: '100%' }}
                autoComplete="off"
              />
              {showDeptSuggestions && filteredDepartments.length > 0 && (
                <ul className="custom-dropdown">
                  {filteredDepartments.map((d) => (
                    <li key={d.label} onMouseDown={(e) => { e.preventDefault(); setRefDepartment(d.label); setShowDeptSuggestions(false); }}>
                      {d.label}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '20px', marginBottom: '20px' }}>
            <div>
              <label style={labelStyle}>Hospital / Place (Optional)</label>
              <input className="form-input" placeholder="e.g. Jubilee Mission Hospital, Thrissur" value={refHospital} onChange={(e) => setRefHospital(e.target.value)} style={{ width: '100%' }} />
            </div>
            <div>
              <label style={labelStyle}>Date</label>
              <input type="date" className="form-input" value={letterDate} onChange={(e) => setLetterDate(e.target.value)} style={{ width: '100%' }} />
            </div>
          </div>

          <div style={{ marginBottom: '20px' }}>
            <label style={labelStyle}>Salutation</label>
            <select className="form-input" value={activeSalutation} onChange={(e) => setSalutation(e.target.value)} style={{ width: '100%', background: 'white' }}>
              {salutationOptions.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>

          {/* AUTO SUBJECT */}
          <div style={{ marginBottom: '20px', padding: '10px 14px', background: '#f5f3ff', border: '1px solid #ddd6fe', borderRadius: '8px', fontSize: '14px', color: '#4c1d95' }}>
            <b>Sub:</b> Referral of {patient.gender === 'Male' ? 'Mr.' : patient.gender === 'Female' ? 'Mrs.' : 'Mr./Mrs.'} {patient.name} <span style={{ color: '#7c3aed', fontSize: '12px' }}>(added automatically)</span>
          </div>

          <div>
            <label style={labelStyle}>Letter Content</label>
            <textarea
              className="form-input"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              onFocus={(e) => {
                // Untouched letter: start typing right after the opening words
                const el = e.target;
                if (body === DEFAULT_REFERRAL_BODY) {
                  setTimeout(() => el.setSelectionRange(REFERRAL_OPENING.length, REFERRAL_OPENING.length), 0);
                }
              }}
              rows={12}
              placeholder="Complaints, findings, provisional diagnosis, treatment given, reason for referral..."
              style={{ width: '100%', resize: 'vertical', lineHeight: 1.6, fontFamily: 'inherit' }}
            />
            <div style={{ fontSize: '12px', color: '#94a3b8', marginTop: '6px' }}>
              Tip: mention complaints, findings / vitals, provisional diagnosis, treatment given and the reason for referral. Line breaks are kept in the print.
            </div>
          </div>
        </div>
      </div>

      {showPreview && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.6)', zIndex: 2000, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
          <div style={{ backgroundColor: 'white', borderRadius: '12px', width: '850px', height: '90vh', display: 'flex', flexDirection: 'column', overflow: 'hidden', boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)' }}>
            <div style={{ padding: '16px 24px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#f8fafc' }}>
              <h3 style={{ margin: 0, color: '#334155' }}>Referral Letter Preview ({settings.paperSize || 'A4'})</h3>
              <div style={{ display: 'flex', gap: '10px' }}>
                <button className="btn btn-primary" onClick={() => handleSave(true)} disabled={saving}><Printer size={16} /> Print Now</button>
                <button className="btn btn-secondary" onClick={() => setShowPreview(false)} style={{ padding: '8px' }}><X size={20} /></button>
              </div>
            </div>
            <div style={{ flex: 1, backgroundColor: '#525659', padding: '20px', overflowY: 'auto', display: 'flex', justifyContent: 'center' }}>
              <iframe srcDoc={previewContent} title="Preview" style={{ width: settings.paperSize === 'A5' ? '148mm' : '210mm', height: settings.paperSize === 'A5' ? '210mm' : '297mm', backgroundColor: 'white', border: 'none', boxShadow: '0 0 10px rgba(0,0,0,0.5)', transform: settings.paperSize === 'A5' ? 'scale(1.2)' : 'scale(0.85)', transformOrigin: 'top center' }} />
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div style={{ position: 'fixed', bottom: '20px', right: '20px', backgroundColor: toast.type === 'error' ? '#ef4444' : '#10b981', color: 'white', padding: '12px 24px', borderRadius: '8px', boxShadow: '0 4px 6px rgba(0,0,0,0.1)', display: 'flex', alignItems: 'center', gap: '10px', zIndex: 1000 }}>
          {toast.type === 'success' && <CheckCircle size={20} />}
          <span style={{ fontWeight: 500 }}>{toast.message}</span>
        </div>
      )}

      <style>{`
        .hover-effect { transition: all 0.2s ease; }
        .hover-effect:hover { transform: translateY(-1px); box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1); }
        .form-input { border: 1px solid #a4a8ae !important; border-radius: 6px; padding: 10px 12px; transition: all 0.2s; outline: none; font-size: 15px; box-sizing: border-box; }
        .form-input:focus { border-color: #8b5cf6 !important; box-shadow: 0 0 0 2px rgba(139, 92, 246, 0.1); }
        .custom-dropdown { position: absolute; left: 0; right: 0; background: #f5f3ff; border: 1.5px solid #8b5cf6; border-radius: 6px; box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1); list-style: none; padding: 0; margin: 0; z-index: 100; max-height: 240px; overflow-y: auto; }
        .custom-dropdown li { padding: 8px 12px; font-size: 14px; cursor: pointer; color: #334155; border-bottom: 1px solid #ede9fe; }
        .custom-dropdown li:hover { background-color: #ede9fe; color: #6d28d9; }
      `}</style>
    </div>
  );
};

export default Referral;
