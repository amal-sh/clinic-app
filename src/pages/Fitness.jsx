import React, { useState, useEffect } from 'react';
import { Printer, Save, Eye, X, CheckCircle, HeartPulse, Briefcase, Stethoscope } from 'lucide-react';
import { generateFitnessHTML } from '../utils/fitnessTemplate';
import { getLiveAge } from '../utils/ageHelper';

// Suggestions only: the doctor can type anything else
const SPECIALISTS = [
  'The Ophthalmologist', 'The Surgeon', 'The Gynaecologist', 'The Orthopaedic Surgeon',
  'The ENT Surgeon', 'The Urologist', 'The Neurosurgeon', 'The Cardiothoracic Surgeon',
  'The Plastic Surgeon', 'The Dental Surgeon', 'The Gastroenterologist', 'The Anaesthetist',
];

const CONDITIONS = [
  'Diabetes', 'Hypertension', 'COPD', 'Ischaemic Heart Disease', 'Chronic Kidney Disease', 'CVA',
];

const EMPTY_SURGERY = {
  referTo: '', history: [], otherHistory: '', pulse: '', bpSystolic: '', bpDiastolic: '',
  rbs: '', hb: '', creatinine: '', ecg: '', status: '', anaesthesia: '',
};

const filterSpecialists = (text) => {
  const q = text.trim().toLowerCase().replace(/^the\b\s*/, '');
  if (!q || SPECIALISTS.includes(text)) return SPECIALISTS;
  return SPECIALISTS.filter(s => s.toLowerCase().includes(` ${q}`));
};

const labelStyle = { display: 'block', fontSize: '11px', fontWeight: 800, color: '#475569', marginBottom: '8px', textTransform: 'uppercase' };
const unitStyle = { textTransform: 'none', color: '#94a3b8' };

const Choice = ({ options, value, onChange }) => (
  <div style={{ display: 'flex', gap: '10px' }}>
    {options.map(o => (
      <button
        key={o.value}
        type="button"
        aria-pressed={value === o.value}
        className={`choice-btn ${value === o.value ? 'selected' : ''}`}
        style={value === o.value ? { backgroundColor: o.color, borderColor: o.color } : undefined}
        onClick={() => onChange(o.value)}
      >
        {o.icon} {o.label}
      </button>
    ))}
  </div>
);

const NumberField = ({ label, unit, value, onChange, placeholder }) => (
  <div>
    <label style={labelStyle}>{label} <span style={unitStyle}>({unit})</span></label>
    <input
      className="form-input"
      inputMode="decimal"
      aria-label={label}
      placeholder={placeholder}
      value={value}
      onChange={(e) => onChange(e.target.value.replace(/[^\d.]/g, ''))}
      style={{ width: '100%' }}
    />
  </div>
);

const Fitness = ({ patient, onBack }) => {
  const todayStr = new Date().toLocaleString('sv-SE').split(' ')[0];

  const [kind, setKind] = useState('WORK');
  const [issueDate, setIssueDate] = useState(todayStr);
  const [designation, setDesignation] = useState('');
  const [surgery, setSurgery] = useState(EMPTY_SURGERY);
  const [showSpecialists, setShowSpecialists] = useState(false);

  const [settings, setSettings] = useState({});
  const [toast, setToast] = useState(null);
  const [previewContent, setPreviewContent] = useState('');
  const [showPreview, setShowPreview] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => { window.api.getSettings().then(setSettings); }, []);

  const set = (field) => (value) => setSurgery(prev => ({ ...prev, [field]: value }));
  const toggleCondition = (c) => setSurgery(prev => ({
    ...prev,
    history: prev.history.includes(c) ? prev.history.filter(x => x !== c) : [...prev.history, c],
  }));

  const filteredSpecialists = filterSpecialists(surgery.referTo);

  const showToast = (message, type) => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const certificateData = () => {
    const age = getLiveAge(patient);
    if (kind === 'WORK') return { age, designation: designation.trim() };
    const { otherHistory, ...rest } = surgery;
    return {
      ...rest,
      age,
      referTo: surgery.referTo.trim(),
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
    if (saving || !validate()) return;
    setSaving(true);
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
      setSaving(false);
      showToast('❌ Error: ' + result.error, 'error');
    }
  };

  const isA5 = settings.paperSize === 'A5';

  const dateField = (
    <div>
      <label style={labelStyle}>Date of Issue</label>
      <input type="date" className="form-input" value={issueDate} onChange={(e) => setIssueDate(e.target.value)} style={{ width: '100%' }} />
    </div>
  );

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
          <h3 style={{ marginTop: 0, marginBottom: '20px', color: '#1e293b', display: 'flex', alignItems: 'center', gap: '10px', borderBottom: '1px solid #f1f5f9', paddingBottom: '15px' }}>
            <HeartPulse size={24} color="#10b981" />
            Fitness Certificate
          </h3>

          <div style={{ marginBottom: '25px' }}>
            <Choice
              value={kind}
              onChange={setKind}
              options={[
                { value: 'WORK', label: 'For Work', icon: <Briefcase size={16} />, color: '#10b981' },
                { value: 'SURGERY', label: 'For Surgery', icon: <Stethoscope size={16} />, color: '#10b981' },
              ]}
            />
          </div>

          {kind === 'WORK' ? (
            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '20px' }}>
              <div>
                <label style={labelStyle}>Designation (Optional)</label>
                <input className="form-input" placeholder="e.g. Staff Nurse" value={designation} onChange={(e) => setDesignation(e.target.value)} style={{ width: '100%' }} />
              </div>
              {dateField}
            </div>
          ) : (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '20px', marginBottom: '20px' }}>
                <div style={{ position: 'relative' }}>
                  <label style={labelStyle}>To</label>
                  <input
                    className="form-input"
                    placeholder="Select or type, e.g. The Ophthalmologist"
                    value={surgery.referTo}
                    onChange={(e) => { set('referTo')(e.target.value); setShowSpecialists(true); }}
                    onFocus={() => setShowSpecialists(true)}
                    onClick={() => setShowSpecialists(true)}
                    onBlur={() => setShowSpecialists(false)}
                    style={{ width: '100%' }}
                    autoComplete="off"
                  />
                  {showSpecialists && filteredSpecialists.length > 0 && (
                    <ul className="custom-dropdown">
                      {filteredSpecialists.map(s => (
                        <li key={s} onMouseDown={(e) => { e.preventDefault(); set('referTo')(s); setShowSpecialists(false); }}>{s}</li>
                      ))}
                    </ul>
                  )}
                </div>
                {dateField}
              </div>

              <div style={{ marginBottom: '20px' }}>
                <label style={labelStyle}>History of (H/o)</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '10px' }}>
                  {CONDITIONS.map(c => (
                    <label key={c} className={`condition ${surgery.history.includes(c) ? 'selected' : ''}`}>
                      <input type="checkbox" checked={surgery.history.includes(c)} onChange={() => toggleCondition(c)} /> {c}
                    </label>
                  ))}
                </div>
                <input className="form-input" placeholder="Other history (optional)" value={surgery.otherHistory} onChange={(e) => set('otherHistory')(e.target.value)} style={{ width: '100%' }} />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '20px', marginBottom: '20px' }}>
                <NumberField label="Pulse" unit="/min" placeholder="e.g. 78" value={surgery.pulse} onChange={set('pulse')} />
                <div>
                  <label style={labelStyle}>Blood Pressure <span style={unitStyle}>(mmHg)</span></label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <input className="form-input" inputMode="numeric" aria-label="Systolic" placeholder="120" value={surgery.bpSystolic} onChange={(e) => set('bpSystolic')(e.target.value.replace(/\D/g, ''))} style={{ width: '100%', minWidth: 0 }} />
                    <span style={{ color: '#64748b', fontWeight: 700 }}>/</span>
                    <input className="form-input" inputMode="numeric" aria-label="Diastolic" placeholder="80" value={surgery.bpDiastolic} onChange={(e) => set('bpDiastolic')(e.target.value.replace(/\D/g, ''))} style={{ width: '100%', minWidth: 0 }} />
                  </div>
                </div>
                <NumberField label="Random Blood Sugar" unit="mg/dL" placeholder="e.g. 110" value={surgery.rbs} onChange={set('rbs')} />
                <NumberField label="Haemoglobin" unit="g/dL" placeholder="e.g. 13.2" value={surgery.hb} onChange={set('hb')} />
                <NumberField label="Serum Creatinine" unit="mg/dL" placeholder="e.g. 0.9" value={surgery.creatinine} onChange={set('creatinine')} />
                <div>
                  <label style={labelStyle}>ECG</label>
                  <input className="form-input" aria-label="ECG" placeholder="e.g. Normal" value={surgery.ecg} onChange={(e) => set('ecg')(e.target.value)} style={{ width: '100%' }} />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                <div>
                  <label style={labelStyle}>Fitness for Surgery</label>
                  <Choice
                    value={surgery.status}
                    onChange={set('status')}
                    options={[
                      { value: 'FIT', label: 'Fit', color: '#10b981' },
                      { value: 'UNFIT', label: 'Unfit', color: '#ef4444' },
                    ]}
                  />
                </div>
                <div>
                  <label style={labelStyle}>Anaesthesia</label>
                  <Choice
                    value={surgery.anaesthesia}
                    onChange={set('anaesthesia')}
                    options={[
                      { value: 'LA', label: 'Local (LA)', color: '#0ea5e9' },
                      { value: 'GA', label: 'General (GA)', color: '#0ea5e9' },
                    ]}
                  />
                </div>
              </div>

              <div style={{ fontSize: '12px', color: '#94a3b8', marginTop: '15px' }}>
                History and readings left empty are not printed.
              </div>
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
        .form-input { border: 1px solid #a4a8ae !important; border-radius: 6px; padding: 10px 12px; transition: all 0.2s; outline: none; font-size: 15px; box-sizing: border-box; }
        .form-input:focus { border-color: #10b981 !important; box-shadow: 0 0 0 2px rgba(16, 185, 129, 0.1); }
        .custom-dropdown { position: absolute; left: 0; right: 0; background: #ecfdf5; border: 1.5px solid #10b981; border-radius: 6px; box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1); list-style: none; padding: 0; margin: 0; z-index: 100; max-height: 240px; overflow-y: auto; }
        .custom-dropdown li { padding: 8px 12px; font-size: 14px; cursor: pointer; color: #334155; border-bottom: 1px solid #d1fae5; }
        .custom-dropdown li:hover { background-color: #d1fae5; color: #047857; }
        .choice-btn { flex: 1; display: flex; align-items: center; justify-content: center; gap: 8px; padding: 10px 12px; border: 1px solid #a4a8ae; border-radius: 6px; background: white; color: #475569; font-size: 14px; font-weight: 600; cursor: pointer; }
        .choice-btn.selected { color: white; }
        .condition { display: flex; align-items: center; gap: 6px; padding: 7px 12px; border: 1px solid #cbd5e1; border-radius: 6px; font-size: 14px; color: #334155; cursor: pointer; }
        .condition.selected { background: #ecfdf5; border-color: #10b981; color: #047857; font-weight: 600; }
      `}</style>
    </div>
  );
};

export default Fitness;
