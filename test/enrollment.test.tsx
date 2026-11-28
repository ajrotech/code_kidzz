import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import EnrollmentPage from '../pages/EnrollmentPage';

describe('free trial booking', () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  async function completeForm() {
    const user = userEvent.setup();
    render(<MemoryRouter initialEntries={['/enroll?course=robotics-lab']}><EnrollmentPage /></MemoryRouter>);
    expect(screen.getByLabelText(/^Program/)).toHaveValue('robotics-lab');
    await user.type(screen.getByLabelText(/^Child’s first name/), 'Sample');
    await user.selectOptions(screen.getByLabelText(/^Child’s age range/), '12–14 years');
    await user.type(screen.getByLabelText(/^Parent or guardian name/), 'Test Parent');
    await user.type(screen.getByLabelText(/^WhatsApp number/), '+92 321 0000000');
    await user.type(screen.getByLabelText(/^Parent or guardian email/), 'parent@example.test');
    await user.click(screen.getByRole('checkbox'));
    return user;
  }

  it('keeps the form and submission ID after a failed request, and confirms a successful retry', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('Network unavailable'));
    fetchMock.mockResolvedValueOnce(Response.json({ ok: true }, { status: 201 }));
    const user = await completeForm();
    const submit = screen.getByRole('button', { name: 'Request a free trial' });

    await user.click(submit);
    expect(await screen.findByRole('alert')).toHaveTextContent('Connection lost');
    expect(screen.getByLabelText(/^Child’s first name/)).toHaveValue('Sample');

    await user.click(submit);
    expect(await screen.findByRole('heading', { name: 'Trial request received' })).toBeInTheDocument();
    const bodies = fetchMock.mock.calls.map(([, options]) => JSON.parse(String(options?.body)));
    expect(fetchMock.mock.calls[0][0]).toBe('/api/enrollments');
    expect(bodies[0]).toMatchObject({ courseId: 'robotics-lab', guardianConsent: true, requestId: expect.any(String) });
    expect(bodies[1]).toEqual(bodies[0]);
  });

  it('shows a server-side field error and sends a fresh ID if the submission changes', async () => {
    fetchMock.mockResolvedValueOnce(Response.json({
      error: 'Please review your details and try again.',
      fields: { whatsappNumber: 'Enter a valid phone number.' },
    }, { status: 400 }));
    fetchMock.mockResolvedValueOnce(Response.json({ ok: true }, { status: 201 }));
    const user = await completeForm();

    await user.click(screen.getByRole('button', { name: 'Request a free trial' }));
    expect(await screen.findByText('Enter a valid phone number.')).toBeInTheDocument();
    const phone = screen.getByRole('textbox', { name: /WhatsApp number/ });
    expect(phone).toHaveAttribute('aria-invalid', 'true');
    await user.clear(phone);
    await user.type(phone, '+92 321 1234567');
    await user.click(screen.getByRole('button', { name: 'Request a free trial' }));
    await screen.findByRole('heading', { name: 'Trial request received' });

    const bodies = fetchMock.mock.calls.map(([, options]) => JSON.parse(String(options?.body)));
    expect(bodies[1].requestId).not.toBe(bodies[0].requestId);
  });
});
