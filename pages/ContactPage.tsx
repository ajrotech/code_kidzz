import { useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { CONTACT } from '../data';
import { api } from '../lib/api';

export default function ContactPage() {
  const [status, setStatus] = useState<'idle' | 'sending' | 'done'>('idle');
  const [error, setError] = useState('');
  const submitting = useRef(false);
  const requestId = useRef<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    submitting.current = true;
    requestId.current ??= crypto.randomUUID();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    setStatus('sending');
    setError('');
    try {
      await api('/inquiries', { method: 'POST', body: JSON.stringify({ ...values, kind: 'CONTACT', requestId: requestId.current }) });
      setStatus('done');
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Please try again.');
      setStatus('idle');
    } finally {
      submitting.current = false;
    }
  }

  return (
    <div className="k-page k-inner">
      <section className="k-page-heading">
        <h1>Contact {CONTACT.brand}</h1>
        <p>Ask about classes, schedules, or a trial session.</p>
      </section>
      <section className="k-contact-grid">
        {status === 'done' ? <div className="form-card" role="status"><h2>Message received</h2><p>We’ll reply to the email you provided.</p></div> :
          <form className="form-card" onSubmit={submit} aria-busy={status === 'sending'} onChange={() => { requestId.current = null; }}>
            <label>Your name <input name="contactName" autoComplete="name" required maxLength={100} /></label>
            <label>Email <input name="email" type="email" autoComplete="email" required maxLength={254} /></label>
            <label>Message <textarea name="message" rows={6} required maxLength={2000} /></label>
            {error && <p className="status-message error" role="alert">{error}</p>}
            <button className="primary-btn" type="submit" disabled={status === 'sending'}>{status === 'sending' ? 'Sending…' : 'Send message'}</button>
          </form>}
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
