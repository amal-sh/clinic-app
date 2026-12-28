import React, { useState, useEffect } from 'react';
import { Printer, Save, Eye, X, CheckCircle, XCircle, Check, HeartPulse, Briefcase, Stethoscope, ChevronDown } from 'lucide-react';
import { generateFitnessHTML } from '../utils/fitnessTemplate';
import { useSaveLock } from '../utils/useSaveLock';

// Suggestions only: the doctor can type anything else
const SPECIALISTS = [
  'The Ophthalmologist', 'The Surgeon', 'The Gynaecologist', 'The Orthopaedic Surgeon',
  'The ENT Surgeon', 'The Urologist', 'The Neurosurgeon', 'The Cardiothoracic Surgeon',
  'The Plastic Surgeon', 'The Dental Surgeon', 'The Gastroenterologist', 'The Anaesthetist',
];

// Suggestions only: the doctor can type any other surgery
const SURGERIES = [
  'Cataract Surgery', 'Hysterectomy', 'LSCS', 'Appendicectomy', 'Cholecystectomy', 'Hernia Repair',
  'Tonsillectomy', 'Septoplasty', 'TURP', 'Circumcision', 'Dental Extraction', 'Total Knee Replacement',
];

const CONDITIONS = [
  'Diabetes', 'Hypertension', 'COPD', 'Ischaemic Heart Disease', 'Chronic Kidney Disease', 'CVA',
];

const EMPTY_SURGERY = {
  referTo: '', doctorName: '', surgeryName: '', history: [], otherHistory: '', pulse: '', bpSystolic: '', bpDiastolic: '',
  rbs: '', hb: '', creatinine: '', ecg: '', status: '', anaesthesia: '',
};

const filterSpecialists = (text) => {
  const q = text.trim().toLowerCase().replace(/^the\b\s*/, '');
  if (!q || SPECIALISTS.includes(text)) return SPECIALISTS;
  return SPECIALISTS.filter(s => s.toLowerCase().includes(` ${q}`));
};

// One choice out of a few. `tone` colours the chosen option: blue, fit (green) or unfit (red).
const Choice = ({ options, value, onChange, label }) => (
  <div className="fit-choice" role="radiogroup" aria-label={label}>
    {options.map(o => (
      <button
        key={o.value}
        type="button"
        role="radio"
        aria-checked={value === o.value}
        className={`fit-choice-btn tone-${o.tone || 'blue'} ${value === o.value ? 'selected' : ''}`}
        onClick={() => onChange(o.value)}
      >
        {o.icon} {o.label}
      </button>
    ))}
  </div>
);

const Field = ({ label, optional, children }) => (
  <div className="fit-field">
    <label className="fit-label">
      {label}{optional && <span className="fit-optional"> (optional)</span>}
    </label>
    {children}
  </div>
);

// A number box with its unit shown inside, at the right
const NumberField = ({ label, unit, value, onChange, placeholder }) => (
  <Field label={label}>
    <div className="fit-unit-wrap">
      <input
        className="fit-input"
        inputMode="decimal"
        aria-label={label}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/[^\d.]/g, ''))}
      />
      {unit && <span className="fit-unit">{unit}</span>}
    </div>
  </Field>
);

const Section = ({ title, hint, children }) => (
  <section className="fit-section">
    <div className="fit-section-head">
      <h4>{title}</h4>
      {hint && <span>{hint}</span>}
    </div>
    {children}
  </section>
);

const Fitness = ({ patient, onBack }) => {
  const todayStr = new Date().toLocaleString('sv-SE').split(' ')[0];

  const [kind, setKind] = useState('WORK');
  const [issueDate, setIssueDate] = useState(todayStr);
  const [designation, setDesignation] = useState('');
  const [surgery, setSurgery] = useState(EMPTY_SURGERY);
  const [showSpecialists, setShowSpecialists] = useState(false);
  const [showSurgeries, setShowSurgeries] = useState(false);

  const [settings, setSettings] = useState({});
  const [toast, setToast] = useState(null);
  const [previewContent, setPreviewContent] = useState('');
  const [showPreview, setShowPreview] = useState(false);
  const { saving, lock, unlock } = useSaveLock();

  useEffect(() => { window.api.getSettings().then(setSettings); }, []);

  const set = (field) => (value) => setSurgery(prev => ({ ...prev, [field]: value }));
  const toggleCondition = (c) => setSurgery(prev => ({
    ...prev,
    history: prev.history.includes(c) ? prev.history.filter(x => x !== c) : [...prev.history, c],
  }));

  const filteredSpecialists = filterSpecialists(surgery.referTo);
  const surgeryQuery = surgery.surgeryName.trim().toLowerCase();
  const filteredSurgeries = !surgeryQuery || SURGERIES.includes(surgery.surgeryName)
    ? SURGERIES
    : SURGERIES.filter(s => s.toLowerCase().includes(surgeryQuery));

  const showToast = (message, type) => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const certificateData = () => {
    if (kind === 'WORK') return { designation: designation.trim() };
    const { otherHistory, ...rest } = surgery;
    return {
      ...rest,
      referTo: surgery.referTo.trim(),
      doctorName: surgery.doctorName.trim(),
      surgeryName: surgery.surgeryName.trim(),
      ecg: surgery.ecg.trim(),
      // Always listed in the same order, with anything typed at the end
      history: [...CONDITIONS.filter(c => surgery.history.includes(c)), otherHistory.trim()].filter(Boolean),
    };
  };

  const validate = () => {
    const fail = (message) => { showToast(`⚠️ ${message}`, 'error'); return false; };
    if (!issueDate) return fail('Please select the date');
    if (kind === 'SURGERY') {
      if (!surgery.referTo.trim()) return fail('Please enter who the certificate is addressed to');
      if (!!surgery.bpSystolic !== !!surgery.bpDiastolic) return fail('Please enter both blood pressure values');
      if (!surgery.status) return fail('Please select Fit or Unfit');
      if (!surgery.anaesthesia) return fail('Please select LA or GA');
    }
    return true;
  };

  const handlePreview = () => {
    if (!validate()) return;
    setPreviewContent(generateFitnessHTML(patient, kind, certificateData(), issueDate, settings));
    setShowPreview(true);
  };

  const handleSave = async (shouldPrint) => {
    if (!validate() || !lock()) return;
    const data = certificateData();
    const result = await window.api.saveFitness({ patientId: patient.id, kind, data, issueDate });

    if (result.success) {
      if (shouldPrint) {
        await window.api.printPrescription(generateFitnessHTML(patient, kind, data, issueDate, settings));
        showToast('✅ Saved & Sent to Printer', 'success');
      } else {
        showToast('✅ Fitness Certificate Saved', 'success');
      }
      setTimeout(() => onBack(), 1500);
    } else {
      unlock();
      showToast('❌ Error: ' + result.error, 'error');
    }
  };

  const isA5 = settings.paperSize === 'A5';
  const isSurgery = kind === 'SURGERY';

  const dateField = (
    <Field label="Date of issue">
      <input type="date" className="fit-input" aria-label="Date of issue" value={issueDate} onChange={(e) => setIssueDate(e.target.value)} />
    </Field>
  );

  return (
    <div className="fit-page">
      <div className="fit-scroll">
        <div className="fit-toolbar">
          <div className="fit-kind" role="tablist" aria-label="Certificate type">
            <button type="button" role="tab" aria-selected={!isSurgery} className={!isSurgery ? 'active' : ''} onClick={() => setKind('WORK')}>
              <Briefcase size={16} /> For Work
            </button>
            <button type="button" role="tab" aria-selected={isSurgery} className={isSurgery ? 'active' : ''} onClick={() => setKind('SURGERY')}>
              <Stethoscope size={16} /> For Surgery
            </button>
          </div>
          <div className="fit-actions">
            <button className="btn btn-secondary hover-effect" onClick={handlePreview}><Eye size={18} /> Preview</button>
            <button className="btn btn-secondary hover-effect" onClick={() => handleSave(false)} disabled={saving}><Save size={18} /> Save Only</button>
            <button className="btn btn-primary hover-effect" onClick={() => handleSave(true)} disabled={saving}><Printer size={18} /> Save & Print</button>
          </div>
        </div>

        <div className="fit-card">
          <div className="fit-card-head">
            <div className="fit-card-icon"><HeartPulse size={22} /></div>
            <div>
              <h3>{isSurgery ? 'Fitness for Surgery' : 'Fitness for Work'}</h3>
              <p>
                {isSurgery
                  ? 'Addressed to the operating specialist, with history, findings and your opinion.'
                  : `Certifies that ${patient.name} is physically and mentally fit to join duty.`}
              </p>
            </div>
          </div>

          {!isSurgery ? (
            <Section title="Certificate details">
              <div className="fit-grid fit-grid-main">
                <Field label="Designation" optional>
                  <input className="fit-input" aria-label="Designation" placeholder="e.g. Staff Nurse" value={designation} onChange={(e) => setDesignation(e.target.value)} />
                </Field>
                {dateField}
              </div>
            </Section>
          ) : (
            <>
              <Section title="Addressed to">
                <div className="fit-grid fit-grid-main">
                  <Field label="To">
                    <div className="fit-combo">
                      <input
                        className="fit-input"
                        aria-label="To"
                        placeholder="Select or type, e.g. The Ophthalmologist"
                        value={surgery.referTo}
                        onChange={(e) => { set('referTo')(e.target.value); setShowSpecialists(true); }}
                        onFocus={() => setShowSpecialists(true)}
                        onClick={() => setShowSpecialists(true)}
                        onBlur={() => setShowSpecialists(false)}
                        autoComplete="off"
                        spellCheck={false}
                      />
                      <ChevronDown size={18} className="fit-combo-caret" />
                      {showSpecialists && filteredSpecialists.length > 0 && (
                        <ul className="fit-dropdown">
                          {filteredSpecialists.map(s => (
                            <li key={s} className={s === surgery.referTo ? 'current' : ''} onMouseDown={(e) => { e.preventDefault(); set('referTo')(s); setShowSpecialists(false); }}>{s}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </Field>
                  {dateField}
                  <Field label="Doctor's name" optional>
                    <input className="fit-input" aria-label="Doctor's name" placeholder="e.g. Dr. Anil Kumar" value={surgery.doctorName} onChange={(e) => set('doctorName')(e.target.value)} autoComplete="off" spellCheck={false} />
                  </Field>
                </div>
              </Section>

              <Section title="History of (H/o)" hint="Tick all that apply">
                <div className="fit-chips">
                  {CONDITIONS.map(c => {
                    const on = surgery.history.includes(c);
                    return (
                      <label key={c} className={`fit-chip ${on ? 'selected' : ''}`}>
                        <input type="checkbox" checked={on} onChange={() => toggleCondition(c)} />
                        <span className="fit-chip-box">{on && <Check size={13} strokeWidth={3} />}</span>
                        {c}
                      </label>
                    );
                  })}
                </div>
                <input className="fit-input" aria-label="Other history" placeholder="Other history (optional)" value={surgery.otherHistory} onChange={(e) => set('otherHistory')(e.target.value)} />
              </Section>

              <Section title="On examination & investigations" hint="Leave blank if not done">
                <div className="fit-grid fit-grid-3">
                  <NumberField label="Pulse" unit="/min" placeholder="78" value={surgery.pulse} onChange={set('pulse')} />
                  <Field label="Blood pressure">
                    <div className="fit-bp">
                      <input className="fit-input" inputMode="numeric" aria-label="Systolic" placeholder="120" value={surgery.bpSystolic} onChange={(e) => set('bpSystolic')(e.target.value.replace(/\D/g, ''))} />
                      <span className="fit-bp-slash">/</span>
                      <div className="fit-unit-wrap">
                        <input className="fit-input" inputMode="numeric" aria-label="Diastolic" placeholder="80" value={surgery.bpDiastolic} onChange={(e) => set('bpDiastolic')(e.target.value.replace(/\D/g, ''))} />
                        <span className="fit-unit">mmHg</span>
                      </div>
                    </div>
                  </Field>
                  <NumberField label="Random blood sugar" unit="mg/dL" placeholder="110" value={surgery.rbs} onChange={set('rbs')} />
                  <NumberField label="Haemoglobin" unit="g/dL" placeholder="13.2" value={surgery.hb} onChange={set('hb')} />
                  <NumberField label="Serum creatinine" unit="mg/dL" placeholder="0.9" value={surgery.creatinine} onChange={set('creatinine')} />
                  <Field label="ECG">
                    <input className="fit-input" aria-label="ECG" placeholder="e.g. Normal" value={surgery.ecg} onChange={(e) => set('ecg')(e.target.value)} />
                  </Field>
                </div>
              </Section>

              <Section title="Opinion">
                <div className="fit-surgery-name">
                  <Field label="Name of surgery" optional>
                    <div className="fit-combo">
                      <input
                        className="fit-input"
                        aria-label="Name of surgery"
                        placeholder="e.g. Cataract Surgery (prints “surgery” if left empty)"
                        value={surgery.surgeryName}
                        onChange={(e) => { set('surgeryName')(e.target.value); setShowSurgeries(true); }}
                        onFocus={() => setShowSurgeries(true)}
                        onClick={() => setShowSurgeries(true)}
                        onBlur={() => setShowSurgeries(false)}
                        autoComplete="off"
                        spellCheck={false}
                      />
                      <ChevronDown size={18} className="fit-combo-caret" />
                      {showSurgeries && filteredSurgeries.length > 0 && (
                        <ul className="fit-dropdown">
                          {filteredSurgeries.map(s => (
                            <li key={s} className={s === surgery.surgeryName ? 'current' : ''} onMouseDown={(e) => { e.preventDefault(); set('surgeryName')(s); setShowSurgeries(false); }}>{s}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </Field>
                </div>
                <div className="fit-grid fit-grid-2">
                  <Field label="Fitness for surgery">
                    <Choice
                      label="Fitness for surgery"
                      value={surgery.status}
                      onChange={set('status')}
                      options={[
                        { value: 'FIT', label: 'Fit', tone: 'fit', icon: <CheckCircle size={17} /> },
                        { value: 'UNFIT', label: 'Unfit', tone: 'unfit', icon: <XCircle size={17} /> },
                      ]}
                    />
                  </Field>
                  <Field label="Anaesthesia">
                    <Choice
                      label="Anaesthesia"
                      value={surgery.anaesthesia}
                      onChange={set('anaesthesia')}
                      options={[
                        { value: 'LA', label: 'Local (LA)' },
                        { value: 'GA', label: 'General (GA)' },
                      ]}
                    />
                  </Field>
                </div>
                <p className="fit-note">History and readings left empty are not printed.</p>
              </Section>
            </>
          )}
        </div>
      </div>

      {showPreview && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.6)', zIndex: 2000, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
          <div style={{ backgroundColor: 'white', borderRadius: '12px', width: '850px', height: '90vh', display: 'flex', flexDirection: 'column', overflow: 'hidden', boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)' }}>
            <div style={{ padding: '16px 24px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#f8fafc' }}>
              <h3 style={{ margin: 0, color: '#334155' }}>Fitness Certificate Preview ({settings.paperSize || 'A4'})</h3>
              <div style={{ display: 'flex', gap: '10px' }}>
                <button className="btn btn-primary" onClick={() => handleSave(true)} disabled={saving}><Printer size={16} /> Print Now</button>
                <button className="btn btn-secondary" aria-label="Close preview" onClick={() => setShowPreview(false)} style={{ padding: '8px' }}><X size={20} /></button>
              </div>
            </div>
            <div style={{ flex: 1, backgroundColor: '#525659', padding: '20px', overflowY: 'auto', display: 'flex', justifyContent: 'center' }}>
              <iframe srcDoc={previewContent} title="Preview" style={{ flexShrink: 0, width: isA5 ? '148mm' : '210mm', height: isA5 ? '210mm' : '297mm', backgroundColor: 'white', border: 'none', boxShadow: '0 0 10px rgba(0,0,0,0.5)', transform: isA5 ? 'scale(1.2)' : 'scale(0.85)', transformOrigin: 'top center' }} />
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div style={{ position: 'fixed', bottom: '20px', right: '20px', backgroundColor: toast.type === 'error' ? '#ef4444' : '#10b981', color: 'white', padding: '12px 24px', borderRadius: '8px', boxShadow: '0 4px 6px rgba(0,0,0,0.1)', display: 'flex', alignItems: 'center', gap: '10px', zIndex: 3000 }}>
          {toast.type === 'success' && <CheckCircle size={20} />}
          <span style={{ fontWeight: 500 }}>{toast.message}</span>
        </div>
      )}

      <style>{`
        .hover-effect { transition: all 0.2s ease; }
        .hover-effect:hover { transform: translateY(-1px); box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1); }

        .fit-page { height: 100%; display: flex; flex-direction: column; position: relative; }

        /* Top bar: certificate type on the left, actions on the right */
        .fit-toolbar { position: sticky; top: 0; z-index: 5; max-width: 880px; margin: 0 auto; padding: 0 0 16px; background: #f8fafc; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; }
        .fit-actions { display: flex; gap: 10px; }
        .fit-kind { display: inline-flex; padding: 4px; background: #e2e8f0; border-radius: 10px; gap: 2px; }
        .fit-kind button { display: flex; align-items: center; gap: 8px; padding: 9px 18px; border: none; border-radius: 7px; background: transparent; color: #475569; font-size: 14px; font-weight: 600; cursor: pointer; transition: background 0.15s, color 0.15s; }
        .fit-kind button:hover { color: #0f172a; }
        .fit-kind button.active { background: white; color: #0369a1; box-shadow: 0 1px 3px rgba(15, 23, 42, 0.12); }

        /* The page scrolls; the card is never clipped */
        .fit-scroll { flex: 1; overflow-y: auto; padding: 0 4px 24px; }
        .fit-card { max-width: 880px; margin: 0 auto; background: white; border: 1px solid #e2e8f0; border-radius: 14px; box-shadow: 0 1px 3px rgba(15, 23, 42, 0.06); }
        .fit-card-head { display: flex; align-items: center; gap: 14px; padding: 22px 32px; border-bottom: 1px solid #f1f5f9; }
        .fit-card-head h3 { margin: 0; font-size: 19px; color: #0f172a; }
        .fit-card-head p { margin: 3px 0 0; font-size: 13.5px; color: #64748b; }
        .fit-card-icon { width: 42px; height: 42px; flex-shrink: 0; border-radius: 10px; background: #e0f2fe; color: #0284c7; display: flex; align-items: center; justify-content: center; }

        .fit-section { padding: 22px 32px; border-bottom: 1px solid #f1f5f9; }
        .fit-section:last-child { border-bottom: none; }
        .fit-section-head { display: flex; align-items: baseline; justify-content: space-between; margin-bottom: 14px; }
        .fit-section-head h4 { margin: 0; font-size: 13px; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; color: #0369a1; }
        .fit-section-head span { font-size: 12.5px; color: #94a3b8; }

        .fit-grid { display: grid; gap: 16px 20px; }
        .fit-grid-main { grid-template-columns: minmax(0, 2fr) minmax(0, 1fr); }
        .fit-grid-2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        .fit-grid-3 { grid-template-columns: repeat(3, minmax(0, 1fr)); }
        @media (max-width: 1100px) { .fit-grid-3 { grid-template-columns: repeat(2, minmax(0, 1fr)); } }

        .fit-field { min-width: 0; }
        .fit-label { display: block; font-size: 13px; font-weight: 600; color: #334155; margin-bottom: 6px; }
        .fit-optional { font-weight: 400; color: #94a3b8; }

        .fit-input { width: 100%; box-sizing: border-box; height: 42px; padding: 0 12px; border: 1px solid #cbd5e1; border-radius: 8px; background: white; font-size: 15px; color: #0f172a; outline: none; transition: border-color 0.15s, box-shadow 0.15s; font-family: inherit; }
        .fit-input::placeholder { color: #a0aec0; }
        .fit-input:hover { border-color: #94a3b8; }
        .fit-input:focus { border-color: #0ea5e9; box-shadow: 0 0 0 3px rgba(14, 165, 233, 0.15); }

        .fit-unit-wrap { position: relative; flex: 1; min-width: 0; }
        .fit-unit-wrap .fit-input { padding-right: 58px; }
        .fit-unit { position: absolute; right: 12px; top: 50%; transform: translateY(-50%); font-size: 13px; color: #94a3b8; pointer-events: none; }
        .fit-bp { display: flex; align-items: center; gap: 8px; }
        .fit-bp > .fit-input { flex: 1; min-width: 0; }
        .fit-bp-slash { color: #94a3b8; font-size: 18px; }

        .fit-combo { position: relative; }
        .fit-combo .fit-input { padding-right: 38px; }
        .fit-combo-caret { position: absolute; right: 12px; top: 12px; color: #94a3b8; pointer-events: none; }
        .fit-dropdown { position: absolute; left: 0; right: 0; top: calc(100% + 4px); background: white; border: 1px solid #cbd5e1; border-radius: 8px; box-shadow: 0 12px 24px -6px rgba(15, 23, 42, 0.18); list-style: none; padding: 4px; margin: 0; z-index: 100; max-height: 260px; overflow-y: auto; }
        .fit-dropdown li { padding: 9px 12px; border-radius: 6px; font-size: 14px; cursor: pointer; color: #334155; }
        .fit-dropdown li:hover { background: #f0f9ff; color: #0369a1; }
        .fit-dropdown li.current { font-weight: 600; color: #0369a1; }

        .fit-chips { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 12px; }
        .fit-chip { display: inline-flex; align-items: center; gap: 8px; padding: 8px 14px 8px 10px; border: 1px solid #cbd5e1; border-radius: 999px; font-size: 14px; color: #334155; cursor: pointer; user-select: none; transition: all 0.15s; }
        .fit-chip:hover { border-color: #7dd3fc; background: #f8fafc; }
        .fit-chip input { position: absolute; opacity: 0; width: 0; height: 0; }
        .fit-chip-box { width: 17px; height: 17px; border-radius: 5px; border: 1.5px solid #94a3b8; display: flex; align-items: center; justify-content: center; color: white; box-sizing: border-box; }
        .fit-chip.selected { border-color: #0ea5e9; background: #f0f9ff; color: #0369a1; font-weight: 600; }
        .fit-chip.selected .fit-chip-box { background: #0ea5e9; border-color: #0ea5e9; }
        .fit-chip:focus-within { box-shadow: 0 0 0 3px rgba(14, 165, 233, 0.2); }

        .fit-choice { display: flex; gap: 10px; }
        .fit-choice-btn { flex: 1; height: 44px; display: flex; align-items: center; justify-content: center; gap: 8px; border: 1px solid #cbd5e1; border-radius: 8px; background: white; color: #475569; font-size: 14.5px; font-weight: 600; cursor: pointer; transition: all 0.15s; }
        .fit-choice-btn:hover { border-color: #94a3b8; background: #f8fafc; }
        .fit-choice-btn.tone-blue.selected { background: #0ea5e9; border-color: #0ea5e9; color: white; }
        .fit-choice-btn.tone-fit.selected { background: #f0fdf4; border-color: #16a34a; color: #15803d; box-shadow: inset 0 0 0 1px #16a34a; }
        .fit-choice-btn.tone-unfit.selected { background: #fef2f2; border-color: #dc2626; color: #b91c1c; box-shadow: inset 0 0 0 1px #dc2626; }

        .fit-surgery-name { margin-bottom: 16px; }
        .fit-note { margin: 16px 0 0; font-size: 12.5px; color: #94a3b8; }
      `}</style>
    </div>
  );
};

export default Fitness;
