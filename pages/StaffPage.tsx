import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api, ApiError } from '../lib/api';

type Staff = { fullName: string; role: 'ADMIN' | 'TUTOR' };
const enrollmentStates = ['NEW', 'CONTACTED', 'CONFIRMED'] as const;
const verificationStates = ['PENDING', 'APPROVED', 'REJECTED', 'WAITLISTED'] as const;
const quoteStates = ['NOT_SENT', 'SENT', 'ACCEPTED', 'DECLINED'] as const;
const studentStates = ['ACTIVE', 'PAUSED', 'COMPLETED', 'SUSPENDED'] as const;

type Enrollment = {
  id: string;
  studentName: string;
  parentName: string;
  ageClass: string;
  whatsappNumber: string;
  emailAddress: string;
  selectedCourse: string;
  createdAt: string;
  status: typeof enrollmentStates[number];
  verificationStatus: typeof verificationStates[number];
  notes: string;
  quoteAmountMinor: number | null;
  quoteCurrency: 'PKR' | 'USD' | null;
  quoteStatus: typeof quoteStates[number];
  student: { id: string } | null;
};

type Inquiry = {
  id: string;
  kind: 'CONTACT' | 'SCHOOL';
  contactName: string;
  email: string;
  schoolName: string | null;
  role: string | null;
  phone: string | null;
  studentCount: string | null;
  programInterest: string | null;
  message: string;
  contacted: boolean;
  createdAt: string;
};

type Student = {
  id: string;
  fullName: string;
  assignedCourse: string;
  progress: number;
  status: typeof studentStates[number];
};

function label(value: string) {
  return value[0].toUpperCase() + value.slice(1).toLowerCase().replaceAll('_', ' ');
}

function date(value: string) {
  return new Intl.DateTimeFormat('en-PK', { dateStyle: 'medium', timeZone: 'Asia/Karachi' }).format(new Date(value));
}

const signInMessages: Record<string, string> = {
  denied: 'This Google account is not authorized for the KIDEX staff workspace.',
  retry: 'Google sign-in didn’t complete. Please try again.',
  unavailable: 'Google sign-in is temporarily unavailable. Please try again later.',
  limited: 'Too many sign-in attempts. Please try again in a few minutes.',
};

function StaffLogin() {
  const [params] = useSearchParams();
  const status = params.get('auth') ?? '';
  const message = Object.hasOwn(signInMessages, status) ? signInMessages[status] : '';

  return (
    <form className="form-card staff-login" action="/api/auth/google" method="post">
      <h1>Staff sign-in</h1>
      <p>Use the Google account registered with KIDEX.</p>
      {message && <p className="status-message error" role="alert">{message}</p>}
      <button className="primary-btn" type="submit">Continue with Google</button>
    </form>
  );
}

function EnrollmentItem({ item, onExpired }: { item: Enrollment; onExpired: () => void }) {
  const [enrollment, setEnrollment] = useState(item);
  const [result, setResult] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const submitting = useRef(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    const data = new FormData(event.currentTarget);
    const amount = data.get('amount');
    const activateStudent = (event.nativeEvent as SubmitEvent).submitter?.getAttribute('value') === 'activate';
    submitting.current = true;
    setPending(true);
    setError('');
    setResult('');
    try {
      const updated = await api<{ enrollment: Enrollment }>(`/enrollments/${encodeURIComponent(item.id)}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: data.get('status'),
          verificationStatus: data.get('verificationStatus'),
          notes: data.get('notes'),
          activateStudent,
          quote: {
            amountMinor: amount ? Math.round(Number(amount) * 100) : null,
            status: data.get('quoteStatus'),
            currency: data.get('currency'),
          },
        }),
      });
      setEnrollment(updated.enrollment);
      setResult(activateStudent ? 'Student added.' : 'Changes saved.');
    } catch (failure) {
      if (failure instanceof ApiError && failure.status === 401) return onExpired();
      setError(failure instanceof ApiError ? failure.fields.quote || failure.message : 'Could not save changes.');
    } finally {
      submitting.current = false;
      setPending(false);
    }
  }

  return (
    <form className="form-card staff-item" onSubmit={submit} aria-busy={pending}>
      <div className="staff-toolbar">
        <h3>{enrollment.studentName} · {enrollment.selectedCourse}</h3>
        <time dateTime={enrollment.createdAt}>{date(enrollment.createdAt)}</time>
      </div>
      <p>{enrollment.ageClass} · Parent or guardian: {enrollment.parentName}</p>
      <p><a href={`mailto:${enrollment.emailAddress}`}>{enrollment.emailAddress}</a> · <a href={`tel:${enrollment.whatsappNumber}`}>{enrollment.whatsappNumber}</a></p>
      <div className="form-grid">
        <label>Enrollment status <select name="status" defaultValue={enrollment.status}>{enrollmentStates.map((value) => <option key={value} value={value}>{label(value)}</option>)}</select></label>
        <label>Verification <select name="verificationStatus" defaultValue={enrollment.verificationStatus}>{verificationStates.map((value) => <option key={value} value={value}>{label(value)}</option>)}</select></label>
        <label>Quote amount <input name="amount" type="number" min="0.01" step="0.01" max="20000000" defaultValue={enrollment.quoteAmountMinor == null ? '' : enrollment.quoteAmountMinor / 100} /></label>
        <label>Currency <select name="currency" defaultValue={enrollment.quoteCurrency ?? 'PKR'}><option>PKR</option><option>USD</option></select></label>
        <label>Quote status <select name="quoteStatus" defaultValue={enrollment.quoteStatus}>{quoteStates.map((value) => <option key={value} value={value}>{label(value)}</option>)}</select></label>
      </div>
      <label>Internal notes <textarea name="notes" rows={2} maxLength={3000} defaultValue={enrollment.notes} /></label>
      <div className="form-actions">
        <button className="primary-btn" type="submit" disabled={pending}>Save changes</button>
        {!enrollment.student && <button className="secondary-btn" type="submit" value="activate" disabled={pending}>Save and add student</button>}
      </div>
      {!enrollment.student && <p className="note">To add the student, set enrollment to Confirmed and verification to Approved.</p>}
      {error && <p role="alert" className="status-message error">{error}</p>}
      {result && <p role="status" className="status-message success">{result}</p>}
    </form>
  );
}

function InquiryItem({ item, onExpired }: { item: Inquiry; onExpired: () => void }) {
  const [inquiry, setInquiry] = useState(item);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  async function update() {
    setPending(true);
    setError('');
    try {
      const response = await api<{ inquiry: Inquiry }>('/inquiries', {
        method: 'PATCH',
        body: JSON.stringify({ id: inquiry.id, contacted: !inquiry.contacted }),
      });
      setInquiry(response.inquiry);
    } catch (failure) {
      if (failure instanceof ApiError && failure.status === 401) return onExpired();
      setError(failure instanceof Error ? failure.message : 'Could not update the inquiry.');
    } finally {
      setPending(false);
    }
  }

  return (
    <article className="form-card staff-item">
      <div className="staff-toolbar">
        <h3>{inquiry.schoolName || inquiry.contactName}</h3>
        <time dateTime={inquiry.createdAt}>{date(inquiry.createdAt)}</time>
      </div>
      <p>{inquiry.kind === 'SCHOOL' ? 'School demo' : 'Contact message'} · {inquiry.contacted ? 'Contacted' : 'New'}</p>
      {inquiry.schoolName && <p>{[inquiry.contactName, inquiry.role, inquiry.programInterest, inquiry.studentCount && `${inquiry.studentCount} students`].filter(Boolean).join(' · ')}</p>}
      <p><a href={`mailto:${inquiry.email}`}>{inquiry.email}</a>{inquiry.phone && ` · ${inquiry.phone}`}</p>
      {inquiry.message && <p>{inquiry.message}</p>}
      <div className="form-actions"><button type="button" className="secondary-btn" onClick={update} disabled={pending}>{inquiry.contacted ? 'Mark as new' : 'Mark as contacted'}</button></div>
      {error && <p role="alert" className="status-message error">{error}</p>}
    </article>
  );
}

function StudentItem({ item, canEdit, onExpired }: { item: Student; canEdit: boolean; onExpired: () => void }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setPending(true);
    setError('');
    setSaved(false);
    try {
      await api(`/students/${encodeURIComponent(item.id)}`, {
        method: 'PATCH',
        body: JSON.stringify({ progress: Number(data.get('progress')), status: data.get('status') }),
      });
      setSaved(true);
    } catch (failure) {
      if (failure instanceof ApiError && failure.status === 401) return onExpired();
      setError(failure instanceof Error ? failure.message : 'Could not save changes.');
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="form-card staff-item" onSubmit={submit} aria-busy={pending}>
      <h3>{item.fullName} · {item.assignedCourse}</h3>
      {canEdit ? <>
        <div className="form-grid">
          <label>Progress (%) <input name="progress" type="number" required min={0} max={100} defaultValue={item.progress} /></label>
          <label>Status <select name="status" defaultValue={item.status}>{studentStates.map((value) => <option key={value} value={value}>{label(value)}</option>)}</select></label>
        </div>
        <div className="form-actions"><button className="primary-btn" disabled={pending}>Save changes</button></div>
      </> : <p>{label(item.status)} · {item.progress}% complete</p>}
      {error && <p role="alert" className="status-message error">{error}</p>}
      {saved && <p role="status" className="status-message success">Changes saved.</p>}
    </form>
  );
}

type Inbox = {
  enrollments?: Enrollment[];
  inquiries?: Inquiry[];
  students?: Student[];
  nextCursor?: string | null;
};
type Tab = 'enrollments' | 'inquiries' | 'students';

function StaffInbox({ tab, canEdit, onExpired }: { tab: Tab; canEdit: boolean; onExpired: () => void }) {
  const [data, setData] = useState<Inbox>({});
  const [pending, setPending] = useState(true);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);
  const request = useRef<AbortController | null>(null);

  async function load(cursor?: string) {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setPending(true);
    setError('');
    try {
      const result = await api<Inbox>(`/${tab}${cursor ? `?cursor=${encodeURIComponent(cursor)}` : ''}`, { signal: controller.signal });
      if (controller.signal.aborted) return;
      setData((previous) => {
        if (!cursor) return result;
        return {
          enrollments: [...(previous.enrollments ?? []), ...(result.enrollments ?? [])],
          inquiries: [...(previous.inquiries ?? []), ...(result.inquiries ?? [])],
          students: [...(previous.students ?? []), ...(result.students ?? [])],
          nextCursor: result.nextCursor,
        };
      });
    } catch (failure) {
      if (controller.signal.aborted) return;
      if (failure instanceof ApiError && failure.status === 401) return onExpired();
      setError(failure instanceof Error ? failure.message : 'Could not load records.');
    } finally {
      if (!controller.signal.aborted) setPending(false);
    }
  }

  useEffect(() => {
    void load();
    return () => request.current?.abort();
  }, [tab, reload]);

  return (
    <div className="page" aria-busy={pending}>
      <h2>{tab === 'enrollments' ? 'Trial requests' : label(tab)}</h2>
      {data.enrollments?.map((item) => <EnrollmentItem key={item.id} item={item} onExpired={onExpired} />)}
      {data.inquiries?.map((item) => <InquiryItem key={item.id} item={item} onExpired={onExpired} />)}
      {data.students?.map((item) => <StudentItem key={item.id} item={item} canEdit={canEdit} onExpired={onExpired} />)}
      {pending && <p role="status">Loading records…</p>}
      {error && <div role="alert"><p>{error}</p><button type="button" className="secondary-btn" onClick={() => data.nextCursor ? void load(data.nextCursor) : setReload(reload + 1)}>Try again</button></div>}
      {!error && !pending && !data[tab]?.length && <p>No records yet.</p>}
      {!error && data.nextCursor && <div><button type="button" className="secondary-btn" onClick={() => void load(data.nextCursor ?? undefined)} disabled={pending}>Load more</button></div>}
    </div>
  );
}

export default function StaffPage() {
  const [staff, setStaff] = useState<Staff | null>(null);
  const [initial, setInitial] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState<Tab>('enrollments');
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    api<{ admin: Staff }>('/auth/me', { signal: controller.signal })
      .then(({ admin }) => {
        if (!controller.signal.aborted) {
          setStaff(admin);
          if (admin.role === 'TUTOR') setTab('students');
        }
      })
      .catch((failure) => {
        if (!controller.signal.aborted && !(failure instanceof ApiError && failure.status === 401)) setError(failure.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setInitial(false);
      });
    return () => controller.abort();
  }, []);

  async function logout() {
    setError('');
    setSigningOut(true);
    try {
      await api('/auth/logout', { method: 'POST' });
      setStaff(null);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Could not sign out.');
    } finally {
      setSigningOut(false);
    }
  }

  if (initial) return <p role="status">Checking your session…</p>;
  if (!staff) return <section className="page staff-page">
    {error && <p className="status-message error" role="alert">{error}</p>}
    <StaffLogin />
  </section>;

  return (
    <section className="section staff-page page">
      <div className="staff-toolbar"><div><h1>KIDEX staff workspace</h1><p>Signed in as {staff.fullName}</p></div><button className="secondary-btn" type="button" onClick={logout} disabled={signingOut}>Sign out</button></div>
      {error && <p className="status-message error" role="alert">{error}</p>}
      {staff.role === 'ADMIN' && <nav className="form-actions" aria-label="Staff workspace">
        {(['enrollments', 'inquiries', 'students'] as const).map((entry) =>
          <button className={entry === tab ? 'primary-btn' : 'secondary-btn'} type="button" key={entry} aria-pressed={entry === tab}
            onClick={() => setTab(entry)}>{entry === 'enrollments' ? 'Trial requests' : label(entry)}</button>)}
      </nav>}
      <StaffInbox key={tab} tab={tab} canEdit={staff.role === 'ADMIN'} onExpired={() => { setStaff(null); setError('Your session expired. Sign in again.'); }} />
    </section>
  );
}
