import { useState } from 'react';
import { clearAdminSession, isAdminAuthenticated } from '../lib/storage';
import AdminPage from './AdminPage';

export default function LocalDemoPage() {
  const [authed, setAuthed] = useState(isAdminAuthenticated);
  return <>
    <p role="note">Local demo. Use sample data only. Records stay in this browser.</p>
    <AdminPage isAuthed={authed} onLogout={() => {
      clearAdminSession();
      setAuthed(false);
    }} />
  </>;
}
