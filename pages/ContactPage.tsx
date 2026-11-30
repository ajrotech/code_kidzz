import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { CONTACT } from '../data';
import { api, ApiError } from '../lib/api';

export default function ContactPage() {
  const [status, setStatus] = useState<'idle' | 'sending' | 'done'>('idle');
  const [error, setError] = useState('');
  const [fields, setFields] = useState<Record<string, string>>({});
  const submitting = useRef(false);
  const requestId = useRef<string | null>(null);
  const confirmation = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (status === 'done') confirmation.current?.focus();
  }, [status]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;

    const values = Object.fromEntries(new FormData(event.currentTarget));
    submitting.current = true;
    requestId.current ??= crypto.randomUUID();
    setStatus('sending');
    setError('');
    setFields({});

    try {
      await api('/inquiries', {
        method: 'POST',
        body: JSON.stringify({ ...values, kind: 'CONTACT', requestId: requestId.current }),
      });
      setStatus('done');
    } catch (failure) {
      if (failure instanceof ApiError) setFields(failure.fields);
      setError(failure instanceof Error ? failure.message : 'Please try again.');
      setStatus('idle');
    } finally {
      submitting.current = false;
    }
  }

  function field(name: string) {
    return {
      name,
      'aria-invalid': fields[name] ? true : undefined,
      'aria-describedby': fields[name] ? `contact-${name}-error` : undefined,
    };
  }

  function fieldError(name: string) {
    return fields[name] ? <span className="field-error" id={`contact-${name}-error`}>{fields[name]}</span> : null;
  }

  return (
    <div className="k-page k-inner">
      <section className="k-page-heading">
        <h1>Contact {CONTACT.brand}</h1>
        <p>Ask about programs, class times, or working with KIDEX.</p>
      </section>
      <section className="k-contact-grid" aria-label="Contact options">
        {status === 'done' ? (
          <div className="form-card">
            <h2 tabIndex={-1} ref={confirmation}>Message received</h2>
            <p>We’ll reply to the email you provided.</p>
          </div>
        ) : (
          <form className="form-card" onSubmit={submit} aria-busy={status === 'sending'}
            onChange={() => { requestId.current = null; }}>
            <fieldset className="k-inquiry-fields" disabled={status === 'sending'}>
              <legend className="visually-hidden">Your message to KIDEX</legend>
              <label>Your name <input {...field('contactName')} autoComplete="name" required maxLength={100} />{fieldError('contactName')}</label>
              <label>Email <input {...field('email')} type="email" autoComplete="email" required maxLength={254} />{fieldError('email')}</label>
              <label>Message <textarea {...field('message')} rows={5} required maxLength={2000} />{fieldError('message')}</label>
              <p className="note">KIDEX staff use these details to respond to your message.</p>
              {error && <p className="status-message error" role="alert">{error}</p>}
              <button className="primary-btn" type="submit">{status === 'sending' ? 'Sending…' : 'Send message'}</button>
            </fieldset>
          </form>
        )}
        <aside className="sidebar-card k-contact-aside">
          <h2>For schools</h2>
          <p>Interested in a STEM program for your school?</p>
          <Link className="secondary-btn" to="/demo">Request a school demo</Link>
          {CONTACT.whatsappNumber && <p><a href={`https://wa.me/${CONTACT.whatsappNumber}`}>Chat on WhatsApp</a></p>}
          {CONTACT.email && <p><a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a></p>}
          {CONTACT.phone && <p><a href={`tel:${CONTACT.phone.replace(/[^+\d]/g, '')}`}>{CONTACT.phone}</a></p>}
        </aside>
      </section>
    </div>
  );
}
