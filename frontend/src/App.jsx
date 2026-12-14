import { useEffect, useMemo, useState } from 'react';
import { api } from './api';
import clinicReceptionFallback from './assets/clinic-reception.svg';
import doctorAvatarFallback from './assets/doctor-avatar.svg';
import pharmacyFallback from './assets/pharmacy.svg';
import emptyQueueFallback from './assets/empty-queue.svg';

const TIME_SLOTS = [
  '09:00-09:30',
  '09:30-10:00',
  '10:00-10:30',
  '10:30-11:00',
  '11:00-11:30',
  '14:00-14:30'
];

const SPECIALIZATIONS = [
  'GENERAL',
  'DERMATOLOGY',
  'CARDIOLOGY',
  'PEDIATRICS',
  'ORTHOPEDICS'
];

const CLINIC_PHOTO =
  'https://images.unsplash.com/photo-1538108149393-fbbd81895907?auto=format&fit=crop&w=1400&q=88';

const DOCTOR_PHOTOS = [
  'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=500&q=88',
  'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?auto=format&fit=crop&w=500&q=88',
  'https://images.unsplash.com/photo-1594824476967-48c8b964273f?auto=format&fit=crop&w=500&q=88'
];

function localDateIso(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function readSession() {
  try {
    return JSON.parse(sessionStorage.getItem('carequeue_session')) || null;
  } catch {
    return null;
  }
}

function initials(name) {
  return name
    .replace(/^Dr\.?\s*/i, '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
}

function formatCurrency(value) {
  return `Rs. ${Number(value || 0).toLocaleString('en-IN')}`;
}

function DoctorPortrait({ doctor, index }) {
  const photo = DOCTOR_PHOTOS[index % DOCTOR_PHOTOS.length];
  return (
    <img
      className="doctor-portrait"
      src={photo}
      alt={`${doctor.name}, ${doctor.specialization}`}
      loading="lazy"
      onError={(event) => {
        event.currentTarget.onerror = null;
        event.currentTarget.src = doctorAvatarFallback;
      }}
    />
  );
}

function ClinicIllustration({ compact = false }) {
  return (
    <svg
      className={compact ? 'clinic-illustration compact' : 'clinic-illustration'}
      viewBox="0 0 460 280"
      role="img"
      aria-label="Modern clinic with healthcare staff"
    >
      <defs>
        <linearGradient id="clinic-bg" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#dff5ef" />
          <stop offset="1" stopColor="#b9dfd8" />
        </linearGradient>
      </defs>
      <rect width="460" height="280" rx="24" fill="url(#clinic-bg)" />
      <circle cx="375" cy="58" r="58" fill="#fff" opacity=".48" />
      <circle cx="62" cy="218" r="82" fill="#fff" opacity=".32" />
      <rect x="58" y="66" width="344" height="174" rx="18" fill="#fbfdfc" />
      <rect x="82" y="89" width="296" height="12" rx="6" fill="#dcebe7" />
      <rect x="82" y="111" width="118" height="9" rx="4.5" fill="#b8d4ce" />
      <rect x="82" y="130" width="118" height="9" rx="4.5" fill="#d7e8e4" />
      <rect x="82" y="149" width="118" height="9" rx="4.5" fill="#d7e8e4" />
      <rect x="82" y="168" width="118" height="9" rx="4.5" fill="#d7e8e4" />
      <circle cx="302" cy="145" r="45" fill="#e4f3ef" />
      <circle cx="302" cy="137" r="18" fill="#7caeaa" />
      <path d="M263 193c4-30 18-45 39-45s35 15 39 45" fill="#6fa49e" />
      <rect x="329" y="108" width="9" height="49" rx="4.5" fill="#0f766e" />
      <rect x="309" y="128" width="49" height="9" rx="4.5" fill="#0f766e" />
      <rect x="191" y="130" width="70" height="92" rx="35" fill="#ecf5f3" />
      <path d="M220 130c0-16 10-30 26-30s26 14 26 30" fill="#6fa49e" />
      <circle cx="246" cy="128" r="22" fill="#a9cbc7" />
      <path d="M220 167c5-17 14-25 26-25s21 8 26 25v55h-52z" fill="#0f766e" />
      <rect x="239" y="180" width="14" height="42" rx="7" fill="#fff" opacity=".9" />
      <rect x="226" y="193" width="40" height="14" rx="7" fill="#fff" opacity=".9" />
      <rect x="112" y="206" width="74" height="18" rx="9" fill="#f1d7a3" />
    </svg>
  );
}

function EmptyIllustration({ type = 'appointments' }) {
  return (
    <img
      className="empty-illustration"
      src={emptyQueueFallback}
      alt={`No ${type}`}
      loading="lazy"
    />
  );
}

function expiryState(medicine, today) {
  const expiry = new Date(`${medicine.expiryDate}T00:00:00`);
  const todayDate = new Date(`${today}T00:00:00`);
  const threshold = new Date(todayDate);
  threshold.setDate(threshold.getDate() + 30);
  const lowStock = medicine.stockQuantity <= medicine.reorderLevel;

  if (expiry < todayDate) {
    const days = Math.floor((todayDate - expiry) / 86400000);
    return { status: 'EXPIRED', lowStock, label: `Expired ${days} ${days === 1 ? 'day' : 'days'} ago` };
  }
  if (expiry <= threshold) {
    const days = Math.ceil((expiry - todayDate) / 86400000);
    return {
      status: 'NEAR_EXPIRY',
      lowStock,
      label: days === 0 ? 'Expires today' : `Near expiry • ${days} days`
    };
  }
  return { status: 'HEALTHY', lowStock, label: 'IN STOCK / OK' };
}

function App() {
  const [session, setSession] = useState(readSession);
  const [publicView, setPublicView] = useState('landing');
  const [tab, setTab] = useState(() => session?.role === 'STAFF' ? 'appointments' : 'patient');
  const [doctors, setDoctors] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [medicines, setMedicines] = useState([]);
  const [notice, setNotice] = useState(null);
  const [highlightedAppointmentId, setHighlightedAppointmentId] = useState(null);
  const [highlightedMedicineId, setHighlightedMedicineId] = useState(null);

  const [login, setLogin] = useState({ role: 'STAFF', name: '', email: '' });
  const [appointment, setAppointment] = useState({
    doctorId: '',
    patientName: session?.name || '',
    patientPhone: '',
    appointmentDate: localDateIso(),
    timeSlot: TIME_SLOTS[0],
    notes: ''
  });
  const [doctor, setDoctor] = useState({
    name: '',
    specialization: 'GENERAL',
    consultationFee: ''
  });
  const [medicine, setMedicine] = useState({
    name: '',
    batchNumber: '',
    stockQuantity: '',
    reorderLevel: '',
    expiryDate: ''
  });
  const [filters, setFilters] = useState({
    date: localDateIso(),
    doctorId: ''
  });
  const [restockDraft, setRestockDraft] = useState({});
  const [searchQuery, setSearchQuery] = useState('');

  async function loadAll() {
    try {
      const [doctorsResult, appointmentsResult, medicinesResult] = await Promise.allSettled([
        api.getDoctors(),
        api.getAppointments(),
        api.getMedicines()
      ]);

      if (doctorsResult.status === 'fulfilled') {
        setDoctors(Array.isArray(doctorsResult.value) ? doctorsResult.value : []);
      } else {
        setNotice({
          type: 'error',
          text: `Doctors could not be loaded: ${doctorsResult.reason.message}`
        });
      }
      if (appointmentsResult.status === 'fulfilled') {
        setAppointments(Array.isArray(appointmentsResult.value) ? appointmentsResult.value : []);
      }
      if (medicinesResult.status === 'fulfilled') {
        setMedicines(Array.isArray(medicinesResult.value) ? medicinesResult.value : []);
      }

      if (doctorsResult.status === 'rejected'
        && appointmentsResult.status === 'rejected'
        && medicinesResult.status === 'rejected') {
        setNotice({
          type: 'error',
          text: 'Cannot connect to the backend. Make sure the CareQueue API is running on port 8080.'
        });
      }
    } catch (error) {
      setNotice({ type: 'error', text: error.message });
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  useEffect(() => {
    if (!session) return;
    setAppointment((current) => ({
      ...current,
      patientName: session.name || current.patientName
    }));
  }, [session]);

  function showNotice(type, text) {
    setNotice({ type, text });
  }

  function signIn(event) {
    event.preventDefault();
    if (!login.name.trim() || !login.email.trim()) {
      showNotice('error', 'Enter both name and email to sign in.');
      return;
    }
    const nextSession = {
      role: login.role,
      name: login.name.trim(),
      email: login.email.trim()
    };
    sessionStorage.setItem('carequeue_session', JSON.stringify(nextSession));
    setSession(nextSession);
    setTab(login.role === 'STAFF' ? 'appointments' : 'patient');
    setNotice(null);
  }

  function fillDemo(role) {
    setLogin(role === 'STAFF'
      ? { role, name: 'Alex Morgan', email: 'alex@carequeue.demo' }
      : { role, name: 'Jordan Lee', email: 'jordan@example.com' });
  }

  function logout() {
    sessionStorage.removeItem('carequeue_session');
    setSession(null);
    setPublicView('landing');
    setTab('patient');
    setNotice(null);
  }

  async function submitAppointment(event) {
    event.preventDefault();
    if (!appointment.doctorId) {
      showNotice('error', 'Select a doctor before booking.');
      return;
    }
    try {
      const createdAppointment = await api.createAppointment({
        doctorId: Number(appointment.doctorId),
        patientName: appointment.patientName.trim(),
        patientPhone: appointment.patientPhone.trim(),
        appointmentDate: appointment.appointmentDate,
        timeSlot: appointment.timeSlot,
        notes: appointment.notes.trim()
      });
      showNotice('success', 'Appointment booked successfully.');
      setHighlightedAppointmentId(createdAppointment.id);
      window.setTimeout(() => setHighlightedAppointmentId(null), 1500);
      setAppointment((current) => ({
        ...current,
        patientPhone: '',
        notes: ''
      }));
      await loadAll();
    } catch (error) {
      showNotice('error', error.status === 409
        ? 'That doctor is already booked for this date and time slot.'
        : error.message);
    }
  }

  async function submitDoctor(event) {
    event.preventDefault();
    try {
      const createdDoctor = await api.createDoctor({
        name: doctor.name.trim(),
        specialization: doctor.specialization,
        consultationFee: Number(doctor.consultationFee)
      });
      setDoctors((current) => [...current, createdDoctor]);
      setAppointment((current) => ({ ...current, doctorId: String(createdDoctor.id) }));
      setDoctor({ name: '', specialization: 'GENERAL', consultationFee: '' });
      showNotice('success', 'Doctor added successfully.');
      await loadAll();
    } catch (error) {
      showNotice('error', error.message);
    }
  }

  async function createMedicine(event) {
    event.preventDefault();
    try {
      await api.createMedicine({
        name: medicine.name.trim(),
        batchNumber: medicine.batchNumber.trim(),
        stockQuantity: Number(medicine.stockQuantity),
        reorderLevel: Number(medicine.reorderLevel),
        expiryDate: medicine.expiryDate
      });
      setMedicine({
        name: '',
        batchNumber: '',
        stockQuantity: '',
        reorderLevel: '',
        expiryDate: ''
      });
      showNotice('success', 'Medicine added successfully.');
      await loadAll();
    } catch (error) {
      showNotice('error', error.message);
    }
  }

  async function setStatus(id, status) {
    try {
      await api.updateAppointmentStatus(id, status);
      setHighlightedAppointmentId(id);
      window.setTimeout(() => setHighlightedAppointmentId(null), 1500);
      showNotice('success', `Appointment marked ${status}.`);
      await loadAll();
    } catch (error) {
      showNotice('error', error.message);
    }
  }

  async function restockMedicine(id) {
    const raw = restockDraft[id];
    if (raw === undefined || raw === '' || Number(raw) < 0) {
      showNotice('error', 'Enter a valid stock quantity.');
      return;
    }
    try {
      await api.updateStock(id, Number(raw));
      setHighlightedMedicineId(id);
      window.setTimeout(() => setHighlightedMedicineId(null), 1500);
      setRestockDraft((current) => ({ ...current, [id]: '' }));
      showNotice('success', 'Stock quantity updated.');
      await loadAll();
    } catch (error) {
      showNotice('error', error.message);
    }
  }

  const today = localDateIso();

  const pharmacyAlertCount = useMemo(() => medicines.reduce((count, item) => {
    const state = expiryState(item, today);
    return count + (state.status !== 'HEALTHY' || state.lowStock ? 1 : 0);
  }, 0), [medicines, today]);

  const metrics = useMemo(() => ({
    totalAppointments: appointments.length,
    bookedSlots: appointments.filter((item) => item.status === 'BOOKED').length,
    activeDoctors: doctors.length,
    pharmacyAlerts: pharmacyAlertCount
  }), [appointments, doctors, pharmacyAlertCount]);

  const filteredAppointments = useMemo(() => appointments.filter((item) => {
    if (filters.date && item.appointmentDate !== filters.date) return false;
    if (filters.doctorId && String(item.doctorId) !== String(filters.doctorId)) return false;
    if (searchQuery.trim()) {
      const query = searchQuery.trim().toLowerCase();
      const searchable = `${item.patientName} ${item.patientPhone} ${item.doctorName} ${item.appointmentDate} ${item.timeSlot}`.toLowerCase();
      if (!searchable.includes(query)) return false;
    }
    return true;
  }), [appointments, filters, searchQuery]);

  const visibleDoctors = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return doctors;
    return doctors.filter((item) =>
      `${item.name} ${item.specialization}`.toLowerCase().includes(query)
    );
  }, [doctors, searchQuery]);

  const patientAppointments = useMemo(() => {
    if (!session) return [];
    const name = session.name.trim().toLowerCase();
    return appointments
      .filter((item) => item.patientName?.trim().toLowerCase() === name)
      .sort((a, b) =>
        `${a.appointmentDate}${a.timeSlot}`.localeCompare(`${b.appointmentDate}${b.timeSlot}`)
      );
  }, [appointments, session]);

  if (!session && publicView === 'landing') {
    return (
      <main className="landing-page">
        <nav className="landing-nav" aria-label="CareQueue navigation">
          <button className="landing-brand" type="button" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
            <span>+</span><strong>CareQueue</strong>
          </button>
          <div className="landing-links">
            <a href="#services">Services</a>
            <a href="#workflow">How it works</a>
            <a href="#why">Why CareQueue</a>
            <a href="#faq">FAQ</a>
          </div>
          <button className="landing-login" type="button" onClick={() => setPublicView('login')}>Sign in</button>
        </nav>

        <section className="landing-hero">
          <div className="landing-orb landing-orb-one" />
          <div className="landing-orb landing-orb-two" />
          <div className="landing-hero-copy">
            <span className="landing-kicker"><i /> Trusted by modern clinics</span>
            <h1>Smarter Healthcare.<br /><em>Seamless Care.</em></h1>
            <p>Coordinate appointments, doctors, and pharmacy operations in one beautifully simple care platform.</p>
            <div className="landing-actions">
              <button className="landing-primary" type="button" onClick={() => setPublicView('login')}>Get Started <span>→</span></button>
              <button className="landing-secondary" type="button" onClick={() => setPublicView('login')}>Book Appointment</button>
            </div>
            <div className="landing-proof">
              <div><strong>{doctors.length || '—'}</strong><span>Care professionals</span></div>
              <div><strong>{appointments.length || '—'}</strong><span>Appointments</span></div>
              <div><strong>{medicines.length || '—'}</strong><span>Medicines tracked</span></div>
            </div>
          </div>

          <div className="landing-visual">
            <div className="landing-photo-frame">
              <img
                src={CLINIC_PHOTO}
                alt="Modern clinic care team"
                onError={(event) => {
                  event.currentTarget.onerror = null;
                  event.currentTarget.src = clinicReceptionFallback;
                }}
              />
              <div className="landing-photo-overlay" />
            </div>
            <article className="floating-panel floating-appointment">
              <span className="floating-panel-icon">✓</span>
              <div><small>Next appointment</small><strong>{appointments.find((item) => item.status === 'BOOKED')?.timeSlot || 'No visits booked'}</strong></div>
            </article>
            <article className="floating-panel floating-doctor">
              <DoctorPortrait
                doctor={{ name: 'Dr. Maya Shah', specialization: 'CARDIOLOGY' }}
                index={0}
              />
              <div><small>Available now</small><strong>Dr. Maya Shah</strong></div>
            </article>
            <div className="landing-availability"><i /> {doctors.length} doctors available</div>
          </div>
        </section>

        <section className="landing-trust">
          <p>Built for clear, connected care</p>
          <div><span>Appointments</span><span>Doctors</span><span>Pharmacy</span><span>Secure Sessions</span></div>
        </section>

        <section className="landing-section" id="services">
          <div className="landing-section-heading">
            <p className="eyebrow">One connected workspace</p>
            <h2>Everything your clinic needs</h2>
          </div>
          <div className="landing-service-grid">
            <article><div className="service-icon">▣</div><h3>Appointment care</h3><p>Find a doctor, choose a time, and keep every visit organized.</p></article>
            <article><div className="service-icon">♙</div><h3>Doctor directory</h3><p>See specialties, fees, and availability in a polished care team view.</p></article>
            <article><div className="service-icon">+</div><h3>Pharmacy control</h3><p>Monitor stock, expiry risk, and low-inventory alerts with clarity.</p></article>
          </div>
        </section>

        <section className="landing-section landing-workflow" id="workflow">
          <div className="landing-section-heading">
            <p className="eyebrow">Simple from sign-in to visit</p>
            <h2>Care in three clear steps</h2>
          </div>
          <div className="workflow-grid">
            <article><span>01</span><div><h3>Choose your role</h3><p>Sign in as clinic staff or a patient.</p></div></article>
            <article><span>02</span><div><h3>Find the right doctor</h3><p>Filter by specialty and choose a convenient slot.</p></div></article>
            <article><span>03</span><div><h3>Stay in the loop</h3><p>Track status and live updates from booking to completion.</p></div></article>
          </div>
        </section>

        <section className="landing-section landing-why" id="why">
          <div className="landing-why-visual">
            <img
              src="https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=1000&q=88"
              alt="Doctor consulting with a patient"
              onError={(event) => {
                event.currentTarget.onerror = null;
                event.currentTarget.src = doctorAvatarFallback;
              }}
            />
          </div>
          <div className="landing-why-copy">
            <p className="eyebrow">Designed around people</p>
            <h2>Less admin. More attention for care.</h2>
            <ul>
              <li><span>✓</span> Clear, live appointment status</li>
              <li><span>✓</span> Immediate double-booking protection</li>
              <li><span>✓</span> Pharmacy expiry and stock warnings</li>
              <li><span>✓</span> Responsive patient and staff experiences</li>
            </ul>
            <button className="landing-primary" type="button" onClick={() => setPublicView('login')}>Explore CareQueue <span>→</span></button>
          </div>
        </section>

        <section className="landing-section landing-faq" id="faq">
          <div className="landing-section-heading">
            <p className="eyebrow">Frequently asked</p>
            <h2>Quick answers</h2>
          </div>
          <div className="faq-grid">
            <details><summary>Who can use CareQueue?</summary><p>Clinic staff can manage appointments, doctors, and pharmacy inventory. Patients can book and cancel their own visits.</p></details>
            <details><summary>How are double bookings prevented?</summary><p>The backend checks the doctor, date, time slot, and active BOOKED status before saving an appointment.</p></details>
            <details><summary>How are medicine alerts calculated?</summary><p>CareQueue checks low stock, expired medicines, and items expiring within the next 30 days.</p></details>
          </div>
        </section>

        <footer className="landing-footer">
          <div className="landing-brand footer-brand"><span>+</span><strong>CareQueue</strong></div>
          <p>Clarity for every visit.</p>
          <button type="button" onClick={() => setPublicView('login')}>Sign in <span>→</span></button>
        </footer>
      </main>
    );
  }

  if (!session) {
    return (
      <main className="login-page">
        <section className="login-card login-card-split" aria-labelledby="login-title">
          <aside className="login-visual">
            <div className="login-brand"><span>+</span><strong>CareQueue</strong></div>
            <div className="login-hero-copy">
              <p className="eyebrow">Thoughtful care, organized</p>
              <h2>Better days begin with a well-run clinic.</h2>
              <p>Appointments, care teams, and pharmacy stock in one calm workspace.</p>
            </div>
            <div className="login-photo">
              <img
                src={CLINIC_PHOTO}
                alt="Modern healthcare clinic"
                onError={(event) => {
                  event.currentTarget.onerror = null;
                  event.currentTarget.src = clinicReceptionFallback;
                }}
              />
              <div className="photo-badge"><span>✓</span><div><strong>Trusted clinic care</strong><small>Appointments & support</small></div></div>
            </div>
          </aside>
          <div className="login-content">
            <button className="login-back" type="button" onClick={() => setPublicView('landing')}>← Back to CareQueue</button>
            <div className="login-copy">
              <p className="eyebrow">Clinic access</p>
              <h1 id="login-title">Welcome to CareQueue</h1>
              <p>Choose how you would like to continue.</p>
            </div>

            <form className="login-form" onSubmit={signIn}>
            <fieldset className="role-picker">
              <legend>I am signing in as</legend>
              <label className={login.role === 'STAFF' ? 'selected' : ''}>
                <input type="radio" name="role" value="STAFF" checked={login.role === 'STAFF'} onChange={() => setLogin((current) => ({ ...current, role: 'STAFF' }))} />
                <span className="role-icon">⌁</span>
                <span><strong>Receptionist / Clinic Staff</strong><small>Appointments, doctors and pharmacy</small></span>
              </label>
              <label className={login.role === 'PATIENT' ? 'selected' : ''}>
                <input type="radio" name="role" value="PATIENT" checked={login.role === 'PATIENT'} onChange={() => setLogin((current) => ({ ...current, role: 'PATIENT' }))} />
                <span className="role-icon">♙</span>
                <span><strong>Patient / User</strong><small>Book visits and manage your appointments</small></span>
              </label>
            </fieldset>

            <div className="demo-actions">
              <span>Quick demo fill</span>
              <button type="button" onClick={() => fillDemo('STAFF')}>Staff</button>
              <button type="button" onClick={() => fillDemo('PATIENT')}>Patient</button>
            </div>

            <div className="field full">
              <label htmlFor="login-name">Full name</label>
              <input id="login-name" required value={login.name} onChange={(e) => setLogin((current) => ({ ...current, name: e.target.value }))} placeholder="Enter your full name" />
            </div>
            <div className="field full">
              <label htmlFor="login-email">Email address</label>
              <input id="login-email" type="email" required value={login.email} onChange={(e) => setLogin((current) => ({ ...current, email: e.target.value }))} placeholder="name@example.com" />
            </div>
            {notice && <div className={`notice ${notice.type}`} role="alert"><span>{notice.type === 'error' ? '!' : '✓'}</span><p>{notice.text}</p></div>}
              <button className="primary login-button" type="submit">Sign in to CareQueue</button>
            </form>
          </div>
        </section>
      </main>
    );
  }

  const isStaff = session.role === 'STAFF';
  const navItems = isStaff
    ? [
        ['appointments', 'Appointments'],
        ['doctors', 'Doctors'],
        ['pharmacy', 'Pharmacy Inventory']
      ]
    : [
        ['patient', 'Dashboard'],
        ['patient', 'Book Appointment'],
        ['patient', 'My Appointments'],
        ['patient', 'Available Doctors']
      ];

  return (
    <div className={`app-shell ${isStaff ? 'staff-layout' : 'patient-layout'}`}>
        <aside className="sidebar">
          <div className="brand"><span>+</span><strong>CareQueue</strong></div>
          <nav aria-label="Main navigation">
            {navItems.map(([value, label]) => (
              <button key={`${value}-${label}`} className={tab === value ? 'active' : ''} onClick={() => setTab(value)}>
                <span className="nav-dot" />{label}
              </button>
            ))}
          </nav>
          <div className="sidebar-footer">
            <div className="live-dot" />
            <div><strong>System connected</strong><small>Clinic workspace</small></div>
          </div>
        </aside>

      <main key={tab} className={isStaff ? 'workspace' : 'patient-workspace'}>
        <header className="topbar">
          <div className="workspace-title">
            <div>
              <p className="eyebrow">{isStaff ? 'Clinical workspace' : 'Personal care portal'}</p>
              <h1>{isStaff ? navItems.find(([value]) => value === tab)?.[1] : 'My Care'}</h1>
            </div>
            <ClinicIllustration compact />
          </div>
          <div className="navbar-search">
            <span aria-hidden="true">⌕</span>
            <input aria-label="Search CareQueue" type="search" value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} placeholder={isStaff ? 'Search appointments or doctors' : 'Search doctors'} />
          </div>
          <div className="profile">
            <div className="profile-avatar">{initials(session.name) || 'CQ'}</div>
            <div className="profile-copy"><strong>{session.name}</strong><small>{isStaff ? 'Receptionist / Staff' : 'Patient / User'}</small></div>
            <button className="logout-button" type="button" onClick={logout}>Switch User / Logout</button>
          </div>
        </header>

        <section className={`workspace-hero ${isStaff ? 'staff-hero' : 'patient-hero'}`} aria-label="CareQueue overview">
          <div className="hero-copy">
            <p className="hero-kicker">{isStaff ? 'Today at a glance' : 'Your personal care space'}</p>
            <h2>{isStaff ? `Good to see you, ${session.name.split(' ')[0]}.` : `Welcome back, ${session.name.split(' ')[0]}.`}</h2>
            <p>{isStaff
              ? 'Coordinate today’s care, keep the queue moving, and stay ahead of pharmacy alerts.'
              : 'Choose a doctor, reserve a time, and keep every visit in one calm place.'}</p>
          </div>
          <div className="hero-stats">
            {isStaff ? (
              <>
                <div><small>Queue</small><strong>{metrics.bookedSlots}</strong><span>booked</span></div>
                <div><small>Care team</small><strong>{metrics.activeDoctors}</strong><span>doctors</span></div>
              </>
            ) : (
              <>
                <div><small>My visits</small><strong>{patientAppointments.length}</strong><span>scheduled</span></div>
                <div><small>Next step</small><strong>{patientAppointments.filter((item) => item.status === 'BOOKED').length}</strong><span>booked</span></div>
              </>
            )}
          </div>
          <img
            className="hero-photo"
            src={CLINIC_PHOTO}
            alt=""
            aria-hidden="true"
            onError={(event) => {
              event.currentTarget.onerror = null;
              event.currentTarget.src = clinicReceptionFallback;
            }}
          />
          <div className="hero-sheen" />
        </section>

        {notice && (
          <div className={`notice ${notice.type}`} role="alert">
            <span>{notice.type === 'error' ? '!' : '✓'}</span>
            <p>{notice.text}</p>
            <button aria-label="Dismiss message" type="button" onClick={() => setNotice(null)}>×</button>
          </div>
        )}

        {isStaff && (
          <section className="metrics" aria-label="Summary metrics">
            <article key={`appointments-${metrics.totalAppointments}`}><div className="metric-icon teal">▣</div><div><small>Total Appointments</small><strong>{metrics.totalAppointments}</strong></div></article>
            <article key={`booked-${metrics.bookedSlots}`}><div className="metric-icon blue">◷</div><div><small>Booked Slots</small><strong>{metrics.bookedSlots}</strong></div></article>
            <article key={`doctors-${metrics.activeDoctors}`}><div className="metric-icon slate">♙</div><div><small>Active Doctors</small><strong>{metrics.activeDoctors}</strong></div></article>
            <article key={`alerts-${metrics.pharmacyAlerts}`}><div className="metric-icon amber">!</div><div><small>Pharmacy Alerts</small><strong>{metrics.pharmacyAlerts}</strong></div></article>
          </section>
        )}

        {isStaff && tab === 'appointments' && (
          <section className="workspace-grid appointment-layout">
            <article className="card form-card">
              <div className="card-heading"><div><p className="eyebrow">New visit</p><h2>Book Appointment</h2></div></div>
              <form onSubmit={submitAppointment}>
                <div className="field full"><label htmlFor="staff-doctor">Doctor</label>
                  <select id="staff-doctor" required value={appointment.doctorId} onChange={(e) => setAppointment((current) => ({ ...current, doctorId: e.target.value }))}>
                    <option value="">Select a doctor</option>
                    {visibleDoctors.map((item) => <option key={item.id} value={item.id}>{item.name} — {item.specialization}</option>)}
                  </select>
                  {doctors.length === 0 && (
                    <span className="field-helper">No doctors loaded. <button type="button" onClick={loadAll}>Reload doctors</button></span>
                  )}
                </div>
                <div className="field full"><label htmlFor="staff-patient">Patient name</label><input id="staff-patient" required value={appointment.patientName} onChange={(e) => setAppointment((current) => ({ ...current, patientName: e.target.value }))} placeholder="Enter patient name" /></div>
                <div className="field full"><label htmlFor="staff-phone">Phone number</label><input id="staff-phone" required value={appointment.patientPhone} onChange={(e) => setAppointment((current) => ({ ...current, patientPhone: e.target.value }))} placeholder="+91 00000 00000" /></div>
                <div className="field-row">
                  <div className="field"><label htmlFor="staff-date">Date</label><input id="staff-date" required type="date" value={appointment.appointmentDate} onChange={(e) => setAppointment((current) => ({ ...current, appointmentDate: e.target.value }))} /></div>
                  <div className="field"><label htmlFor="staff-slot">Time slot</label><select id="staff-slot" value={appointment.timeSlot} onChange={(e) => setAppointment((current) => ({ ...current, timeSlot: e.target.value }))}>{TIME_SLOTS.map((slot) => <option key={slot}>{slot}</option>)}</select></div>
                </div>
                <div className="field full"><label htmlFor="staff-notes">Notes <span>Optional</span></label><textarea id="staff-notes" value={appointment.notes} onChange={(e) => setAppointment((current) => ({ ...current, notes: e.target.value }))} placeholder="Symptoms or appointment notes" /></div>
                <button className="primary" type="submit">Book appointment</button>
              </form>
            </article>

            <article className="card queue-card">
              <div className="card-heading queue-heading">
                <div><p className="eyebrow">Schedule</p><h2>Daily Appointment Queue</h2></div>
                <div className="filters">
                  <input aria-label="Filter by date" type="date" value={filters.date} onChange={(e) => setFilters((current) => ({ ...current, date: e.target.value }))} />
                  <select aria-label="Filter by doctor" value={filters.doctorId} onChange={(e) => setFilters((current) => ({ ...current, doctorId: e.target.value }))}>
                    <option value="">All doctors</option>
                    {visibleDoctors.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                  </select>
                  <button type="button" onClick={() => setFilters({ date: '', doctorId: '' })}>Clear</button>
                </div>
              </div>
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Patient</th><th>Doctor</th><th>Time</th><th>Status</th><th>Actions</th></tr></thead>
                  <tbody>
                    {filteredAppointments.length ? filteredAppointments.map((item) => (
                      <tr key={item.id} className={highlightedAppointmentId === item.id ? 'updated-row' : ''}>
                        <td><div className="patient"><div className="patient-avatar">{initials(item.patientName)}</div><div><strong>{item.patientName}</strong><small>{item.patientPhone}</small></div></div></td>
                        <td><strong>{item.doctorName}</strong></td>
                        <td><strong>{item.timeSlot}</strong><small>{item.appointmentDate}</small></td>
                        <td><span className={`status ${item.status.toLowerCase()}`}>{item.status}</span></td>
                        <td>{item.status === 'BOOKED'
                          ? <div className="row-actions"><button type="button" className="complete" onClick={() => setStatus(item.id, 'COMPLETED')}>✓ Complete</button><button type="button" className="cancel" onClick={() => setStatus(item.id, 'CANCELLED')}>Cancel</button></div>
                          : <span className="muted">No actions</span>}</td>
                      </tr>
                    )) : (
                      <tr><td colSpan="5"><div className="empty-state"><EmptyIllustration /><strong>No appointments found</strong><span>Change the date or doctor filter.</span></div></td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </article>
          </section>
        )}

        {isStaff && tab === 'doctors' && (
          <section className="workspace-grid doctor-layout">
            <article className="card form-card">
              <div className="card-heading"><div><p className="eyebrow">New practitioner</p><h2>Add Doctor</h2></div></div>
              <form onSubmit={submitDoctor}>
                <div className="field full"><label htmlFor="doctor-name">Doctor name</label><input id="doctor-name" required value={doctor.name} onChange={(e) => setDoctor((current) => ({ ...current, name: e.target.value }))} placeholder="Dr. Full name" /></div>
                <div className="field full"><label htmlFor="doctor-specialization">Specialization</label><select id="doctor-specialization" value={doctor.specialization} onChange={(e) => setDoctor((current) => ({ ...current, specialization: e.target.value }))}>{SPECIALIZATIONS.map((value) => <option key={value}>{value}</option>)}</select></div>
                <div className="field full"><label htmlFor="doctor-fee">Consultation fee</label><input id="doctor-fee" required type="number" min="0" step="0.01" value={doctor.consultationFee} onChange={(e) => setDoctor((current) => ({ ...current, consultationFee: e.target.value }))} placeholder="0.00" /></div>
                <button className="primary" type="submit">Add doctor</button>
              </form>
            </article>
            <article className="card doctors-card">
              <div className="card-heading"><div><p className="eyebrow">Care team</p><h2>Doctors Available</h2></div><span className="count-badge">{doctors.length} doctors</span></div>
              <div className="doctor-grid">
                {visibleDoctors.map((item, index) => (
                  <article className="doctor-card" key={item.id}>
                    <DoctorPortrait doctor={item} index={index} />
                    <div><h3>{item.name}</h3><p>{item.specialization}</p><strong>{formatCurrency(item.consultationFee)}</strong></div>
                    <span className="available">Available</span>
                  </article>
                ))}
              </div>
            </article>
          </section>
        )}

        {isStaff && tab === 'pharmacy' && (
          <section className="workspace-grid pharmacy-layout">
            <article className="card form-card">
              <div className="card-heading"><div><p className="eyebrow">New inventory item</p><h2>Add Medicine</h2></div></div>
              <form onSubmit={createMedicine}>
                <div className="field full"><label htmlFor="medicine-name">Medicine name</label><input id="medicine-name" required value={medicine.name} onChange={(e) => setMedicine((current) => ({ ...current, name: e.target.value }))} placeholder="e.g. Paracetamol 500mg" /></div>
                <div className="field full"><label htmlFor="medicine-batch">Batch number</label><input id="medicine-batch" required value={medicine.batchNumber} onChange={(e) => setMedicine((current) => ({ ...current, batchNumber: e.target.value }))} placeholder="Enter batch number" /></div>
                <div className="field-row">
                  <div className="field"><label htmlFor="medicine-stock">Stock quantity</label><input id="medicine-stock" required type="number" min="0" value={medicine.stockQuantity} onChange={(e) => setMedicine((current) => ({ ...current, stockQuantity: e.target.value }))} /></div>
                  <div className="field"><label htmlFor="medicine-reorder">Reorder level</label><input id="medicine-reorder" required type="number" min="0" value={medicine.reorderLevel} onChange={(e) => setMedicine((current) => ({ ...current, reorderLevel: e.target.value }))} /></div>
                </div>
                <div className="field full"><label htmlFor="medicine-expiry">Expiry date</label><input id="medicine-expiry" required type="date" value={medicine.expiryDate} onChange={(e) => setMedicine((current) => ({ ...current, expiryDate: e.target.value }))} /></div>
                <button className="primary" type="submit">Add medicine</button>
              </form>
            </article>
            <article className="card inventory-card">
              <div className="card-heading"><div><p className="eyebrow">Stock management</p><h2>Pharmacy Inventory & Alerts</h2></div><span className="count-badge alert-count">{metrics.pharmacyAlerts} active alerts</span></div>
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Medicine</th><th>Batch</th><th>Stock</th><th>Expiry</th><th>Alerts</th><th>Restock</th></tr></thead>
                  <tbody>
                    {medicines.map((item) => {
                      const state = expiryState(item, today);
                      return (
                        <tr key={item.id} className={`${state.status !== 'HEALTHY' || state.lowStock ? 'alert-row ' : ''}${highlightedMedicineId === item.id ? 'updated-row' : ''}`}>
                          <td><div className="medicine-name"><img src={pharmacyFallback} alt="" loading="lazy" /><strong>{item.name}</strong></div></td>
                          <td><span className="batch">{item.batchNumber}</span></td>
                          <td><strong className={state.lowStock ? 'low-text' : ''}>{item.stockQuantity}</strong><small>Reorder at {item.reorderLevel}</small></td>
                          <td><strong>{item.expiryDate}</strong></td>
                          <td><div className="warning-badges">
                            {state.status === 'EXPIRED' && <span className="warning expired">{state.label}</span>}
                            {state.status === 'NEAR_EXPIRY' && <span className="warning near-expiry">{state.label}</span>}
                            {state.status === 'HEALTHY' && <span className="warning healthy">IN STOCK / OK</span>}
                            {state.lowStock && <span className="warning low">LOW STOCK</span>}
                          </div></td>
                          <td><div className="restock-control"><input aria-label={`New stock for ${item.name}`} type="number" min="0" value={restockDraft[item.id] ?? ''} placeholder={String(item.stockQuantity)} onChange={(e) => setRestockDraft((current) => ({ ...current, [item.id]: e.target.value }))} /><button type="button" onClick={() => restockMedicine(item.id)}>Save</button></div></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </article>
          </section>
        )}

        {!isStaff && tab === 'patient' && (
          <section className="patient-layout">
            <div className="patient-summary">
              <article><small>My appointments</small><strong>{patientAppointments.length}</strong></article>
              <article><small>Booked visits</small><strong>{patientAppointments.filter((item) => item.status === 'BOOKED').length}</strong></article>
              <article><small>Completed visits</small><strong>{patientAppointments.filter((item) => item.status === 'COMPLETED').length}</strong></article>
              <article><small>Doctors available</small><strong>{doctors.length}</strong></article>
            </div>

            <div className="patient-grid">
              <article className="card form-card">
                <div className="card-heading"><div><p className="eyebrow">New visit</p><h2>Book Appointment</h2></div></div>
                <form onSubmit={submitAppointment}>
                  <div className="field full"><label htmlFor="patient-doctor">Doctor</label><select id="patient-doctor" required value={appointment.doctorId} onChange={(e) => setAppointment((current) => ({ ...current, doctorId: e.target.value }))}><option value="">Select a doctor</option>{visibleDoctors.map((item) => <option key={item.id} value={item.id}>{item.name} — {item.specialization}</option>)}</select>{doctors.length === 0 && <span className="field-helper">No doctors loaded. <button type="button" onClick={loadAll}>Reload doctors</button></span>}</div>
                  <div className="field full"><label htmlFor="patient-name">Patient name</label><input id="patient-name" required value={appointment.patientName} onChange={(e) => setAppointment((current) => ({ ...current, patientName: e.target.value }))} /></div>
                  <div className="field full"><label htmlFor="patient-phone">Phone number</label><input id="patient-phone" required value={appointment.patientPhone} onChange={(e) => setAppointment((current) => ({ ...current, patientPhone: e.target.value }))} placeholder="+91 00000 00000" /></div>
                  <div className="field-row"><div className="field"><label htmlFor="patient-date">Date</label><input id="patient-date" required type="date" value={appointment.appointmentDate} onChange={(e) => setAppointment((current) => ({ ...current, appointmentDate: e.target.value }))} /></div><div className="field"><label htmlFor="patient-slot">Time slot</label><select id="patient-slot" value={appointment.timeSlot} onChange={(e) => setAppointment((current) => ({ ...current, timeSlot: e.target.value }))}>{TIME_SLOTS.map((slot) => <option key={slot}>{slot}</option>)}</select></div></div>
                  <div className="field full"><label htmlFor="patient-notes">Notes <span>Optional</span></label><textarea id="patient-notes" value={appointment.notes} onChange={(e) => setAppointment((current) => ({ ...current, notes: e.target.value }))} placeholder="Symptoms or appointment notes" /></div>
                  <button className="primary" type="submit">Book appointment</button>
                </form>
              </article>

              <div className="patient-main">
                <article className="card visits-card">
                  <div className="card-heading"><div><p className="eyebrow">Appointments</p><h2>My Visits</h2></div></div>
                  <div className="table-wrap">
                    <table>
                      <thead><tr><th>Doctor</th><th>Date & time</th><th>Status</th><th>Action</th></tr></thead>
                      <tbody>
                        {patientAppointments.length ? patientAppointments.map((item) => (
                          <tr key={item.id} className={highlightedAppointmentId === item.id ? 'updated-row' : ''}><td><strong>{item.doctorName}</strong></td><td><strong>{item.appointmentDate}</strong><small>{item.timeSlot}</small></td><td><span className={`status ${item.status.toLowerCase()}`}>{item.status}</span></td><td>{item.status === 'BOOKED' ? <button type="button" className="cancel" onClick={() => setStatus(item.id, 'CANCELLED')}>Cancel</button> : <span className="muted">No actions</span>}</td></tr>
                        )) : <tr><td colSpan="4"><div className="empty-state"><EmptyIllustration /><strong>No visits booked</strong><span>Use the booking form to schedule your first visit.</span></div></td></tr>}
                      </tbody>
                    </table>
                  </div>
                </article>

                <article className="card doctors-card">
                  <div className="card-heading"><div><p className="eyebrow">Care team</p><h2>Available Doctors</h2></div></div>
                  <div className="doctor-grid">
                    {visibleDoctors.map((item) => (
                      <article className="doctor-card" key={item.id}>
                        <DoctorPortrait doctor={item} index={doctors.indexOf(item)} />
                        <div><h3>{item.name}</h3><p>{item.specialization}</p><strong>{formatCurrency(item.consultationFee)}</strong></div>
                        <span className="available">Available</span>
                      </article>
                    ))}
                  </div>
                </article>
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

export default App;
