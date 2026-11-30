import KidexIcon from '../components/KidexIcon';
import { FormEvent, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { pillars } from '../data';
import type { SchoolInquiryFormValues } from '../lib/storage';
import { api } from '../lib/api';

const emptySchoolForm: SchoolInquiryFormValues = {
  schoolName: '',
  contactName: '',
  role: '',
  email: '',
  phone: '',
  studentCount: '',
  programInterest: pillars[0].label,
  message: '',
};

function DemoPage() {
  const [schoolForm, setSchoolForm] = useState<SchoolInquiryFormValues>(emptySchoolForm);
  const [submitted, setSubmitted] = useState(false);
  const submitting = useRef(false);
  const requestId = useRef<string | null>(null);
  const [pending, setPending] = useState(false);
  const [formError, setFormError] = useState('');
  const confirmation = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (submitted) confirmation.current?.focus();
  }, [submitted]);

  const updateSchoolForm = (field: keyof SchoolInquiryFormValues) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>,
  ) => setSchoolForm((state) => ({ ...state, [field]: e.target.value }));

  const submitSchoolForm = async (event: FormEvent) => {
    event.preventDefault();
    if (submitting.current) return;
    submitting.current = true;
    requestId.current ??= crypto.randomUUID();
    setPending(true);
    setFormError('');
    try {
      await api('/inquiries', { method: 'POST', body: JSON.stringify({ ...schoolForm, kind: 'SCHOOL', requestId: requestId.current }) });
      setSubmitted(true);
    } catch (failure) {
      setFormError(failure instanceof Error ? failure.message : 'Please try again.');
    } finally {
      submitting.current = false;
      setPending(false);
    }
  };

  return (
    <div className="k-page k-inner">
      <section className="k-form-layout k-school-form">
        <div className="k-form-aside">
          <div>
            <span className="k-emblem"><KidexIcon name="school" /></span>
            <p className="k-label">For schools</p>
            <h1>Bring hands-on STEM to your school</h1>
            <p>Request a walkthrough to see how KIDEX classes and workshops could fit your school.</p>
          </div>
        </div>

        {submitted ? (
          <div className="form-card" role="status">
            <h2 tabIndex={-1} ref={confirmation}>Request received</h2>
            <p>We’ll use the email you provided to discuss a demo.</p>
            <Link className="primary-btn" to="/services">Explore programs</Link>
          </div>
        ) : (
          <form className="form-card" onSubmit={submitSchoolForm} aria-busy={pending} onChange={() => { requestId.current = null; }}>
            <h2>Request a school demo</h2>
            <p className="note">School name, your name, and email are required.</p>
            <fieldset className="k-inquiry-fields" disabled={pending}>
              <div className="form-grid">

              <label>
                School name
                <input required maxLength={120} autoComplete="organization" value={schoolForm.schoolName} onChange={updateSchoolForm('schoolName')} placeholder="Greenwood Academy" />
              </label>
              <label>
                Your name
                <input required maxLength={100} autoComplete="name" value={schoolForm.contactName} onChange={updateSchoolForm('contactName')} placeholder="Your full name" />
              </label>
              <label>
                Your role
                <input maxLength={80} autoComplete="organization-title" value={schoolForm.role} onChange={updateSchoolForm('role')} placeholder="STEM Coordinator, Principal, etc." />
              </label>
              <label>
                Email
                <input required maxLength={254} autoComplete="email" type="email" value={schoolForm.email} onChange={updateSchoolForm('email')} placeholder="you@school.edu" />
              </label>
              <label>
                Phone
                <input type="tel" autoComplete="tel" maxLength={30} value={schoolForm.phone} onChange={updateSchoolForm('phone')} placeholder="+92 300 0000000" />
              </label>
              <label>
                Approx. number of students
                <input maxLength={30} value={schoolForm.studentCount} onChange={updateSchoolForm('studentCount')} placeholder="e.g. 30-50" />
              </label>
              </div>
              <label>
                Program of interest
                <select value={schoolForm.programInterest} onChange={updateSchoolForm('programInterest')}>
                  {pillars.map((pillar) => (
                    <option key={pillar.key} value={pillar.label}>{pillar.label}</option>
                  ))}
                </select>
              </label>
              <label>
                Message
                <textarea maxLength={2000} value={schoolForm.message} onChange={updateSchoolForm('message')} rows={3} placeholder="Anything else we should know?" />
              </label>

              {formError && <p className="field-error" role="alert">{formError}</p>}
              <button className="primary-btn" type="submit" disabled={pending}>{pending ? 'Sending…' : 'Request a demo'}</button>
            </fieldset>
          </form>
        )}
      </section>
    </div>
  );
}

export default DemoPage;
