import React, { useEffect, useMemo, useState } from 'react';

const API_BASE_URL = 'http://localhost:8080/api';
const STORAGE_TOKEN = 'rideeasy_token';
const STORAGE_USER = 'rideeasy_user';

const CATEGORIES = ['All', 'Scooter', 'Sports', 'Cruiser', 'Electric', 'Commuter'];

const MOCK_BIKES = [
  { id: 1, name: 'Honda Activa 6G', category: 'Scooter', pricePerHour: 60, rating: 4.7, cc: '110cc', kmLimit: '120km/day', fuelType: 'Petrol', status: 'Available', desc: 'Perfect city scooter for office and errands in Patia.' },
  { id: 2, name: 'Royal Enfield Classic 350', category: 'Cruiser', pricePerHour: 150, rating: 4.9, cc: '349cc', kmLimit: '200km/day', fuelType: 'Petrol', status: 'Booked', desc: 'Classic long-ride machine for scenic Odisha highways.' },
  { id: 3, name: 'KTM Duke 200', category: 'Sports', pricePerHour: 180, rating: 4.8, cc: '199cc', kmLimit: '180km/day', fuelType: 'Petrol', status: 'Available', desc: 'Aggressive street performance and top handling.' },
  { id: 4, name: 'TVS Jupiter', category: 'Scooter', pricePerHour: 55, rating: 4.6, cc: '109cc', kmLimit: '110km/day', fuelType: 'Petrol', status: 'Available', desc: 'Comfort commuter with smooth suspension setup.' },
  { id: 5, name: 'Bajaj Pulsar NS200', category: 'Sports', pricePerHour: 140, rating: 4.7, cc: '199cc', kmLimit: '170km/day', fuelType: 'Petrol', status: 'Available', desc: 'Balanced sporty ride with great city pickup.' },
  { id: 6, name: 'Ather 450X', category: 'Electric', pricePerHour: 100, rating: 4.8, cc: 'N/A', kmLimit: '130km/charge', fuelType: 'Electric', status: 'Available', desc: 'Fast EV with smart dashboard and instant torque.' },
  { id: 7, name: 'Jawa 42', category: 'Cruiser', pricePerHour: 130, rating: 4.5, cc: '294cc', kmLimit: '160km/day', fuelType: 'Petrol', status: 'Available', desc: 'Retro-modern styling for premium road presence.' },
  { id: 8, name: 'Hero Splendor+', category: 'Commuter', pricePerHour: 45, rating: 4.4, cc: '97cc', kmLimit: '100km/day', fuelType: 'Petrol', status: 'Available', desc: 'Budget reliable ride for daily travel needs.' }
];

const FAQS = [
  ['What documents do I need?', 'Valid driving licence + one government ID proof is mandatory.'],
  ['Is helmet provided?', 'Yes, one ISI-certified helmet is included with every rental.'],
  ['Can I extend my rental?', 'Yes, extension can be requested from My Bookings in one click.'],
  ['What is the fuel policy?', 'Return at same fuel level as pickup, otherwise refuel charge applies.'],
  ['Do you provide roadside support?', 'Yes, 24/7 support is available in Bhubaneswar city limits.'],
  ['How does advance payment work?', 'You pay 50% in demo payment step and rest at pickup/settlement.'],
  ['Can admin book bikes?', 'Admin is for operational access; customer flow handles bookings.']
];

const testimonials = [
  ['"Super smooth process and clean bike."', 'Amit, Patia'],
  ['"Got an Ather in 7 minutes. Great UX."', 'Sneha, KIIT Square'],
  ['"No hidden fee. Transparent billing."', 'Rahul, Jaydev Vihar']
];

const defaultBookingState = { pickup: '', returnAt: '', cardNumber: '', expiry: '', cvv: '' };
const defaultSearch = { location: 'Bhubaneswar', pickup: '', returnAt: '', category: 'All' };

const icons = {
  logo: (
    <svg viewBox="0 0 48 48" aria-hidden="true"><path d="M8 29h8l5-7h10l7 10h2"/><circle cx="13" cy="32" r="6"/><circle cx="35" cy="32" r="6"/></svg>
  ),
  menu: (<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>),
  pin: (<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s6-5.2 6-11a6 6 0 1 0-12 0c0 5.8 6 11 6 11Z"/></svg>)
};

function App() {
  const [bikes, setBikes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState('All');
  const [search, setSearch] = useState(defaultSearch);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [modal, setModal] = useState('');
  const [toast, setToast] = useState(null);
  const [selectedBike, setSelectedBike] = useState(null);
  const [bookingStep, setBookingStep] = useState(1);
  const [bookingForm, setBookingForm] = useState(defaultBookingState);
  const [bookings, setBookings] = useState([]);
  const [token, setToken] = useState(() => localStorage.getItem(STORAGE_TOKEN) || '');
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem(STORAGE_USER) || 'null'));

  const filtered = useMemo(
    () => bikes.filter((bike) => activeCategory === 'All' || bike.category === activeCategory),
    [bikes, activeCategory]
  );

  const durationHours = useMemo(() => {
    if (!bookingForm.pickup || !bookingForm.returnAt) return 0;
    const ms = new Date(bookingForm.returnAt) - new Date(bookingForm.pickup);
    return ms > 0 ? ms / 3600000 : 0;
  }, [bookingForm.pickup, bookingForm.returnAt]);

  const bill = useMemo(() => {
    const rate = selectedBike?.pricePerHour || 0;
    const rounded = Math.max(1, Math.ceil(durationHours));
    const total = durationHours ? rounded * rate : 0;
    return { rate, rounded, total, advance: Math.ceil(total * 0.5) };
  }, [durationHours, selectedBike]);

  useEffect(() => {
    fetchBikes();
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => entry.isIntersecting && entry.target.classList.add('show'));
    }, { threshold: 0.15 });
    document.querySelectorAll('.fade').forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    const onEsc = (e) => {
      if (e.key !== 'Escape') return;
      setModal('');
      setDrawerOpen(false);
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, []);

  async function fetchBikes(requestCategory = '') {
    setLoading(true);
    try {
      const q = requestCategory && requestCategory !== 'All' ? `?category=${encodeURIComponent(requestCategory)}` : '';
      const res = await fetch(`${API_BASE_URL}/bikes${q}`);
      if (!res.ok) throw new Error('Failed bikes API');
      const json = await res.json();
      setBikes(Array.isArray(json) && json.length ? json : MOCK_BIKES);
    } catch {
      setBikes(MOCK_BIKES);
      notify('warn', 'API not reachable. Loaded local demo fleet.');
    } finally {
      setLoading(false);
    }
  }

  function notify(type, msg) {
    setToast({ type, msg });
  }

  function openModal(name) {
    setModal(name);
    setBookingStep(1);
  }

  function closeModal() {
    setModal('');
  }

  async function login(ev) {
    ev.preventDefault();
    const fd = new FormData(ev.currentTarget);
    const email = (fd.get('email') || '').toString().trim().toLowerCase();
    const password = (fd.get('password') || '').toString().trim();
    const role = email.includes('admin') ? 'admin' : 'customer';

    try {
      const res = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password })
      });
      if (!res.ok) throw new Error('Login failed');
      const json = await res.json();
      const profile = { name: json.name || (role === 'admin' ? 'System Admin' : 'Customer'), email, role };
      const nextToken = json.token || 'demo-token';
      localStorage.setItem(STORAGE_TOKEN, nextToken);
      localStorage.setItem(STORAGE_USER, JSON.stringify(profile));
      setToken(nextToken);
      setUser(profile);
      closeModal();
      notify('ok', role === 'admin' ? 'Admin verified successfully.' : `Welcome back, ${profile.name}.`);
    } catch {
      const profile = { name: role === 'admin' ? 'System Admin' : 'Demo Customer', email, role };
      localStorage.setItem(STORAGE_TOKEN, 'demo-token');
      localStorage.setItem(STORAGE_USER, JSON.stringify(profile));
      setToken('demo-token');
      setUser(profile);
      closeModal();
      notify('warn', 'Backend offline. Signed in with demo session.');
    }
  }

  async function register(ev) {
    ev.preventDefault();
    const fd = new FormData(ev.currentTarget);
    const payload = {
      name: fd.get('name'),
      email: fd.get('email'),
      phone: fd.get('phone'),
      password: fd.get('password'),
      confirmPassword: fd.get('confirmPassword')
    };
    if (payload.password !== payload.confirmPassword) {
      notify('error', 'Password and Confirm Password must match.');
      return;
    }
    try {
      const res = await fetch(`${API_BASE_URL}/auth/register`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error('Register failed');
      await res.json();
      const profile = { name: payload.name, email: payload.email, role: 'customer' };
      localStorage.setItem(STORAGE_TOKEN, 'fresh-token');
      localStorage.setItem(STORAGE_USER, JSON.stringify(profile));
      setToken('fresh-token');
      setUser(profile);
      closeModal();
      notify('ok', 'Registration successful. You are now logged in.');
    } catch {
      const profile = { name: payload.name, email: payload.email, role: 'customer' };
      localStorage.setItem(STORAGE_TOKEN, 'demo-token');
      localStorage.setItem(STORAGE_USER, JSON.stringify(profile));
      setToken('demo-token');
      setUser(profile);
      closeModal();
      notify('warn', 'Backend offline. Demo registration completed.');
    }
  }

  function logout() {
    localStorage.removeItem(STORAGE_TOKEN);
    localStorage.removeItem(STORAGE_USER);
    setToken('');
    setUser(null);
    notify('ok', 'Logged out successfully.');
  }

  function startBooking(bike) {
    if (!token) {
      openModal('login');
      notify('warn', 'Please login first to continue booking.');
      return;
    }
    if (user?.role === 'admin') {
      notify('warn', 'Admin accounts cannot create customer bookings.');
      return;
    }
    setSelectedBike(bike);
    setBookingForm(defaultBookingState);
    openModal('booking');
  }

  async function confirmBooking(ev) {
    ev.preventDefault();
    if (new Date(bookingForm.returnAt) <= new Date(bookingForm.pickup)) {
      notify('error', 'Return time must be later than pick-up time.');
      return;
    }
    try {
      const bookingRes = await fetch(`${API_BASE_URL}/bookings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ bikeId: selectedBike.id, startTime: bookingForm.pickup, endTime: bookingForm.returnAt })
      });
      if (!bookingRes.ok) throw new Error('booking failed');
      const booking = await bookingRes.json();
      const adv = await fetch(`${API_BASE_URL}/payments/bookings/${booking.id}/advance`, { method: 'POST' });
      const pay = await adv.json();
      await fetch(`${API_BASE_URL}/payments/${pay.id}/confirm`, { method: 'POST' });
    } catch {
      // fallback path is below (always create local booking)
    }

    const local = {
      id: Date.now(),
      bikeId: selectedBike.id,
      bikeName: selectedBike.name,
      pickup: bookingForm.pickup,
      returnAt: bookingForm.returnAt,
      status: 'Booked',
      total: bill.total
    };
    setBookings((prev) => [local, ...prev]);
    closeModal();
    notify('ok', '🎉 Booking Confirmed!');
  }

  function cancelBooking(id) {
    setBookings((prev) => prev.map((b) => (b.id === id ? { ...b, status: 'Cancelled' } : b)));
    notify('ok', 'Booking cancelled.');
  }

  function extendBooking(id) {
    setBookings((prev) => prev.map((b) => {
      if (b.id !== id || b.status !== 'Booked') return b;
      const newReturn = new Date(b.returnAt);
      newReturn.setHours(newReturn.getHours() + 2);
      return { ...b, returnAt: newReturn.toISOString().slice(0, 16), total: b.total + 2 * (selectedBike?.pricePerHour || 80) };
    }));
    notify('ok', 'Booking extended by 2 hours.');
  }

  function applySearch() {
    setActiveCategory(search.category);
    fetchBikes(search.category);
  }

  return (
    <div className="app-shell">
      <header className="nav glass">
        <a className="brand" href="#home">{icons.logo}<span>RideEasy</span></a>
        <nav className={`links ${drawerOpen ? 'open' : ''}`}>
          {['Home', 'Bikes', 'How It Works', 'About', 'Contact'].map((item) => (
            <a key={item} href={`#${item.toLowerCase().replaceAll(' ', '-')}`} onClick={() => setDrawerOpen(false)}>{item}</a>
          ))}
        </nav>
        <div className="auth-row">
          {!user ? (
            <>
              <button className="ghost" onClick={() => openModal('login')}>Login</button>
              <button onClick={() => openModal('register')}>Sign Up</button>
            </>
          ) : (
            <div className="profile-pill">
              <b>{user.name.charAt(0).toUpperCase()}</b>
              <span>{user.name}</span>
              <small>{user.role}</small>
              <button className="ghost" onClick={logout}>Logout</button>
            </div>
          )}
          <button className="icon-btn" onClick={() => setDrawerOpen((v) => !v)} aria-label="Toggle menu">{icons.menu}</button>
        </div>
      </header>

      <main>
        <section id="home" className="hero fade">
          <div className="hero-content">
            <p className="pill">● Now Available in Bhubaneswar</p>
            <h1>RIDE BHUBANESWAR YOUR WAY</h1>
            <p className="subtitle">Smart rentals. Premium bikes. Zero hidden costs. One-tap booking experience.</p>
            <div className="cta-row">
              <a href="#bikes" className="btn-link">Browse Bikes →</a>
              <a href="#how-it-works" className="ghost btn-link">How It Works</a>
            </div>
            <div className="stats-grid">
              <div><strong>{bikes.length || 8}+</strong><span>Total bikes</span></div>
              <div><strong>12k+</strong><span>Happy riders</span></div>
              <div><strong>1</strong><span>Locations</span></div>
              <div><strong>5+</strong><span>Years active</span></div>
            </div>
          </div>
          <div className="hero-visual">
            <svg viewBox="0 0 320 240" aria-hidden="true">
              <rect x="0" y="0" width="320" height="240" fill="none" />
              <path d="M42 152h63l26-36h64l34 48h12"/>
              <circle cx="79" cy="160" r="28"/>
              <circle cx="236" cy="160" r="28"/>
            </svg>
          </div>
        </section>

        <section className="search-bar glass fade">
          <label><span>{icons.pin}Location</span><select value={search.location} onChange={(e) => setSearch((s) => ({ ...s, location: e.target.value }))}><option value="Bhubaneswar">Bhubaneswar</option></select></label>
          <label><span>Pick-up</span><input type="datetime-local" value={search.pickup} onChange={(e) => setSearch((s) => ({ ...s, pickup: e.target.value }))} /></label>
          <label><span>Return</span><input type="datetime-local" value={search.returnAt} onChange={(e) => setSearch((s) => ({ ...s, returnAt: e.target.value }))} /></label>
          <label><span>Category</span><select value={search.category} onChange={(e) => setSearch((s) => ({ ...s, category: e.target.value }))}>{CATEGORIES.map((cat) => <option key={cat} value={cat}>{cat}</option>)}</select></label>
          <button onClick={applySearch}>Find Bikes</button>
        </section>

        <section id="bikes" className="fade">
          <div className="section-head"><h2>Our Fleet</h2></div>
          <div className="tab-row">
            {CATEGORIES.map((cat) => (
              <button key={cat} className={activeCategory === cat ? 'active' : 'ghost'} onClick={() => { setActiveCategory(cat); fetchBikes(cat); }}>{cat}</button>
            ))}
          </div>
          <div className="grid fleet-grid">
            {loading
              ? [...Array(6)].map((_, i) => <div key={i} className="skeleton" />)
              : filtered.map((bike) => (
                <article key={bike.id} className="fleet-card glass">
                  <div className="bike-image"><span>{bike.category}</span></div>
                  <div className="split"><strong>{bike.name}</strong><span className={bike.status === 'Available' ? 'ok' : 'bad'}>{bike.status}</span></div>
                  <p className="muted">{bike.desc}</p>
                  <p>★ {bike.rating}</p>
                  <p className="price">₹{bike.pricePerHour}/hr</p>
                  <div className="chips"><span>{bike.cc}</span><span>{bike.kmLimit}</span><span>{bike.fuelType}</span></div>
                  <div className="split"><button className="ghost">View Details</button><button disabled={bike.status !== 'Available'} onClick={() => startBooking(bike)}>Book Now</button></div>
                </article>
              ))}
          </div>
        </section>

        <section id="how-it-works" className="fade">
          <h2>How It Works</h2>
          <div className="grid steps">
            {['Create Account', 'Choose Bike', 'Pick Up in Bhubaneswar', 'Ride & Return'].map((step, idx) => (
              <div className="glass step-card" key={step}><strong>{idx + 1}</strong><p>{step}</p></div>
            ))}
          </div>
        </section>

        <section id="about" className="fade">
          <h2>Why Choose Us</h2>
          <div className="grid feature-grid">
            {['GPS Tracking', 'Helmets Included', '24/7 Support', 'No Hidden Fees', 'Flexible Hours', 'Verified Bikes'].map((f) => (
              <article key={f} className="glass"><h3>{f}</h3><p className="muted">Designed for safe, premium, and frictionless urban mobility.</p></article>
            ))}
          </div>
        </section>

        <section className="fade">
          <h2>Testimonials</h2>
          <div className="grid testimonials">
            {testimonials.map(([quote, who]) => <article key={who} className="glass"><p>★★★★★</p><blockquote>{quote}</blockquote><strong>{who}</strong></article>)}
          </div>
        </section>

        <section id="contact" className="fade">
          <h2>Where to Find Us</h2>
          <article className="glass location-card">
            <h3>Bhubaneswar Hub</h3>
            <p>Janpath Road, Near Master Canteen, Odisha 751001.</p>
            <p>7:00 AM – 10:00 PM • +91 9090 909 090 • support@rideeasy.in</p>
            <div className="map-placeholder">Map Preview: Bhubaneswar, Odisha</div>
            <p className="muted">More cities coming soon!</p>
          </article>
        </section>

        <section id="faqs" className="fade">
          <h2>Frequently Asked Questions</h2>
          <div className="faq-list">
            {FAQS.map(([q, a]) => (
              <details key={q} className="glass"><summary>{q}</summary><p>{a}</p></details>
            ))}
          </div>
        </section>

        {user?.role === 'customer' && (
          <section className="fade">
            <h2>My Bookings</h2>
            <div className="grid bookings-grid">
              {bookings.length === 0 && <p className="muted">No booking found yet. Book your first ride now.</p>}
              {bookings.map((b) => (
                <article key={b.id} className="glass">
                  <h3>{b.bikeName}</h3>
                  <p>{b.pickup} → {b.returnAt}</p>
                  <p>Status: <b>{b.status}</b> | Total: <span className="price">₹{b.total}</span></p>
                  <div className="split"><button className="ghost" onClick={() => extendBooking(b.id)}>Extend</button><button className="danger" onClick={() => cancelBooking(b.id)}>Cancel</button></div>
                </article>
              ))}
            </div>
          </section>
        )}
      </main>

      <footer>
        <div className="brand-foot"><span>RideEasy</span><p>Future-ready rentals for Bhubaneswar.</p></div>
        <div className="foot-links"><a href="#about">About</a><a href="#bikes">Fleet</a><a href="#faqs">FAQs</a><a href="#contact">Contact</a><a href="#">Privacy Policy</a></div>
        <small>© 2025 RideEasy. All rights reserved. Bhubaneswar, Odisha.</small>
      </footer>

      {modal && (
        <div className="overlay" onClick={closeModal}>
          <div className="modal glass" onClick={(e) => e.stopPropagation()}>
            {modal === 'login' && (
              <form onSubmit={login} className="form-stack">
                <h3>Login</h3>
                <input name="email" type="email" placeholder="Email" required />
                <input name="password" type="password" placeholder="Password" required />
                <a href="#" className="muted">Forgot Password?</a>
                <button type="submit">Login</button>
                <button type="button" className="ghost" onClick={() => setModal('register')}>Switch to Register</button>
              </form>
            )}
            {modal === 'register' && (
              <form onSubmit={register} className="form-stack">
                <h3>Create Account</h3>
                <input name="name" placeholder="Full Name" required />
                <input name="email" type="email" placeholder="Email" required />
                <input name="phone" placeholder="Phone" required />
                <input name="password" type="password" placeholder="Password" required />
                <input name="confirmPassword" type="password" placeholder="Confirm Password" required />
                <button type="submit">Create Account</button>
                <button type="button" className="ghost" onClick={() => setModal('login')}>Switch to Login</button>
              </form>
            )}
            {modal === 'booking' && selectedBike && (
              <form onSubmit={confirmBooking} className="form-stack">
                <h3>Book {selectedBike.name}</h3>
                <div className="step-indicator"><button type="button" className={bookingStep === 1 ? 'active' : 'ghost'} onClick={() => setBookingStep(1)}>1</button><button type="button" className={bookingStep === 2 ? 'active' : 'ghost'} onClick={() => setBookingStep(2)}>2</button><button type="button" className={bookingStep === 3 ? 'active' : 'ghost'} onClick={() => setBookingStep(3)}>3</button></div>

                {bookingStep === 1 && (
                  <div>
                    <p><b>{selectedBike.name}</b> • {selectedBike.category}</p>
                    <p>Rate: <span className="price">₹{selectedBike.pricePerHour}/hr</span></p>
                    <p>Location: Bhubaneswar</p>
                    <button type="button" onClick={() => setBookingStep(2)}>Continue</button>
                  </div>
                )}

                {bookingStep === 2 && (
                  <div className="form-stack">
                    <input type="datetime-local" value={bookingForm.pickup} onChange={(e) => setBookingForm((s) => ({ ...s, pickup: e.target.value }))} required />
                    <input type="datetime-local" value={bookingForm.returnAt} onChange={(e) => setBookingForm((s) => ({ ...s, returnAt: e.target.value }))} required />
                    <p>Hours: {bill.rounded || 0} | Total: <span className="price">₹{bill.total}</span> | 50% Advance: <span className="price">₹{bill.advance}</span></p>
                    <button type="button" onClick={() => setBookingStep(3)}>Continue to Payment</button>
                  </div>
                )}

                {bookingStep === 3 && (
                  <div className="form-stack">
                    <p className="pill">Demo Mode Payment</p>
                    <input
                      placeholder="Card Number"
                      value={bookingForm.cardNumber}
                      onChange={(e) => setBookingForm((s) => ({ ...s, cardNumber: e.target.value.replace(/\D/g, '').slice(0, 16).replace(/(\d{4})(?=\d)/g, '$1 ') }))}
                      required
                    />
                    <div className="split">
                      <input placeholder="MM/YY" value={bookingForm.expiry} onChange={(e) => setBookingForm((s) => ({ ...s, expiry: e.target.value.slice(0, 5) }))} required />
                      <input placeholder="CVV" value={bookingForm.cvv} onChange={(e) => setBookingForm((s) => ({ ...s, cvv: e.target.value.replace(/\D/g, '').slice(0, 3) }))} required />
                    </div>
                    <button type="submit">Confirm Booking</button>
                  </div>
                )}
              </form>
            )}
          </div>
        </div>
      )}

      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}

export default App;
