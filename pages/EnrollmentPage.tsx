import KidexIcon from '../components/KidexIcon';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { courses } from '../data';
import { api, ApiError } from '../lib/api';

const ages = ['6–8 years', '9–11 years', '12–14 years', '15–16 years'];

function EnrollmentForm({ initialCourseId }: { initialCourseId: string }) {
  const [courseId, setCourseId] = useState(initialCourseId);
  const [status, setStatus] = useState<'idle' | 'sending' | 'done'>('idle');
  const [error, setError] = useState('');
  const [fields, setFields] = useState<Record<string, string>>({});
  const requestId = useRef<string | null>(null);
  const submitting = useRef(false);
  const confirmationHeading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (status === 'done') confirmationHeading.current?.focus();
  }, [status]);
  const course = courses.find((item) => item.id === courseId);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form));
    submitting.current = true;
    requestId.current ??= crypto.randomUUID();
    setStatus('sending');
    setError('');
    setFields({});

    try {
      await api('/enrollments', { method: 'POST', body: JSON.stringify({
        ...values, requestId: requestId.current, guardianConsent: values.guardianConsent === 'on',
      }) });
      setStatus('done');
    } catch (failure) {
      setStatus('idle');
      if (failure instanceof ApiError) {
        setError(failure.message);
        setFields(failure.fields);
        const firstField = Object.keys(failure.fields)[0];
        if (firstField) requestAnimationFrame(() => {
          const control = form.elements.namedItem(firstField);
          if (control instanceof HTMLElement) control.focus();
        });
      } else {
        setError('We couldn’t send your request. Please try again.');
      }
    } finally {
      submitting.current = false;
    }
  }

  const field = (name: string) => ({
    name,
    'aria-labelledby': `label-${name}`,
    'aria-invalid': Boolean(fields[name]),
    'aria-describedby': fields[name] ? `error-${name}` : undefined,
  });

  const fieldError = (name: string) => fields[name] && <span id={`error-${name}`} className="field-error">{fields[name]}</span>;

  return (
    <section className="k-page k-inner k-form-layout enrollment-layout-new">
      <div className="trial-intro k-form-aside">
        <Link className="back-link" to="/services"><KidexIcon name="left" /> Explore programs</Link>
        <span className="k-emblem"><KidexIcon name="calendar" /></span>
        <h1>Request a free trial class</h1>
        <p>Choose a program and tell us a little about your child. We’ll contact you to arrange a class time.</p>
        <dl className="trial-details">
          <div><dt>Ages</dt><dd>6–16 years</dd></div>
          <div><dt>Format</dt><dd>Live, project-based class</dd></div>
          <div><dt>Trial cost</dt><dd>Free</dd></div>
        </dl>
      </div>
      {status === 'done' ? (
        <div className="form-card trial-card" role="status">
          <h2 tabIndex={-1} ref={confirmationHeading}>Trial request received</h2>
          <p>We’ll contact you to arrange a class time.</p>
          <Link className="secondary-btn" to="/services">Explore programs</Link>
        </div>
      ) : (
        <form className="form-card trial-card" onSubmit={submit} aria-busy={status === 'sending'} onChange={() => { requestId.current = null; }}>
          <h2>Who’s joining the trial?</h2>
          <p className="note">All fields are required. A parent or guardian should complete this form.</p>
          <fieldset disabled={status === 'sending'} className="trial-fields">
            <legend className="visually-hidden">Trial request details</legend>
            <div className="form-grid">
              <label><span id="label-studentName">Child’s first name</span> <input {...field('studentName')} required maxLength={80} />{fieldError('studentName')}</label>
              <label><span id="label-ageClass">Child’s age range</span>
                <select {...field('ageClass')} required defaultValue="">
                  <option value="" disabled>Select an age range</option>
                  {ages.map((age) => <option key={age}>{age}</option>)}
                </select>{fieldError('ageClass')}
              </label>
              <label><span id="label-parentName">Parent or guardian name</span> <input {...field('parentName')} required autoComplete="name" maxLength={100} />{fieldError('parentName')}</label>
              <label><span id="label-whatsappNumber">WhatsApp number</span> <input {...field('whatsappNumber')} type="tel" required autoComplete="tel" maxLength={22} placeholder="+92 300 1234567" />{fieldError('whatsappNumber')}</label>
              <label><span id="label-emailAddress">Parent or guardian email</span> <input {...field('emailAddress')} type="email" required autoComplete="email" maxLength={254} placeholder="parent@example.com" />{fieldError('emailAddress')}</label>
              <label><span id="label-courseId">Program</span>
                <select {...field('courseId')} required value={courseId} onChange={(event) => setCourseId(event.target.value)}>
                  <option value="" disabled>Choose a program</option>
                  {courses.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
                </select>{fieldError('courseId')}
              </label>
            </div>
            {course && <p className="course-selection">{course.title} · Ages {course.ages.replace('-', '–')} · {course.duration}</p>}
            <label className="guardian-consent">
              <input {...field('guardianConsent')} type="checkbox" required />
              <span><span id="label-guardianConsent">I’m the parent or guardian and agree that KIDEX may use these details to contact me about this class.</span>{fieldError('guardianConsent')}</span>
            </label>
            {error && <p role="alert" className="status-message error">{error}</p>}
            <button className="primary-btn" type="submit">{status === 'sending' ? 'Sending request…' : 'Request a free trial'}</button>
          </fieldset>
        </form>
      )}
    </section>
  );
}

export default function EnrollmentPage() {
  const [searchParams] = useSearchParams();
  const course = courses.find((item) => item.id === searchParams.get('course'));
  return <EnrollmentForm key={course?.id ?? ''} initialCourseId={course?.id ?? ''} />;
}
