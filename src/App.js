import React, { useEffect, useMemo, useState } from 'react';

const API_BASE_URL = 'http://localhost:8080/api';
const STORAGE_TOKEN = 'rideeasy_token';
const STORAGE_USER = 'rideeasy_user';

const mockBikes = [
  { id: 1, name: 'Honda Activa 6G', category: 'Scooter', pricePerHour: 60, rating: 4.7, cc: '110cc', kmLimit: '120km/day', fuel: 'Petrol', status: 'Available', area: 'Patia' },
  { id: 2, name: 'Royal Enfield Classic 350', category: 'Cruiser', pricePerHour: 150, rating: 4.9, cc: '349cc', kmLimit: '200km/day', fuel: 'Petrol', status: 'Booked', area: 'Saheed Nagar' },
  { id: 3, name: 'KTM Duke 200', category: 'Sports', pricePerHour: 180, rating: 4.8, cc: '199cc', kmLimit: '180km/day', fuel: 'Petrol', status: 'Available', area: 'Khandagiri' },
  { id: 4, name: 'TVS Jupiter', category: 'Scooter', pricePerHour: 55, rating: 4.6, cc: '109cc', kmLimit: '110km/day', fuel: 'Petrol', status: 'Available', area: 'Rasulgarh' },
  { id: 5, name: 'Bajaj Pulsar NS200', category: 'Sports', pricePerHour: 140, rating: 4.7, cc: '199cc', kmLimit: '170km/day', fuel: 'Petrol', status: 'Available', area: 'Jaydev Vihar' },
  { id: 6, name: 'Ather 450X', category: 'Electric', pricePerHour: 100, rating: 4.8, cc: 'N/A', kmLimit: '130km/charge', fuel: 'Electric', status: 'Available', area: 'Chandrasekharpur' },
  { id: 7, name: 'Jawa 42', category: 'Cruiser', pricePerHour: 130, rating: 4.5, cc: '294cc', kmLimit: '160km/day', fuel: 'Petrol', status: 'Available', area: 'Old Town' },
  { id: 8, name: 'Hero Splendor+', category: 'Commuter', pricePerHour: 45, rating: 4.4, cc: '97cc', kmLimit: '100km/day', fuel: 'Petrol', status: 'Available', area: 'Nayapalli' }
];

const features = ['GPS Tracking', 'Helmets Included', '24/7 Support', 'No Hidden Fees', 'Flexible Hours', 'Verified Bikes'];
const faqData = [
  { q: 'What documents do I need?', a: 'Carry a valid driving license and one government photo ID at pickup.' },
  { q: 'Is helmet provided?', a: 'Yes, every booking includes 1 ISI-certified helmet. Extra helmet available on request.' },
  { q: 'Can I extend my rental?', a: 'Yes. Customers can extend active bookings from My Bookings until the bike is available.' },
  { q: 'What is the fuel policy?', a: 'Return with the same fuel level as pickup for petrol bikes. EVs should be returned above 30% charge.' },
  { q: 'What if I return late?', a: 'Late return incurs hourly charges and may include a late fee after 2 grace hours.' },
  { q: 'Are there any hidden fees?', a: 'No. Pricing is transparent, visible before payment, including taxes and security terms.' }
];

function App() {
  const [bikes, setBikes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('All');
  const [activeModal, setActiveModal] = useState('');
  const [toast, setToast] = useState(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem(STORAGE_USER) || 'null'));
  const [token, setToken] = useState(() => localStorage.getItem(STORAGE_TOKEN));
  const [selectedBike, setSelectedBike] = useState(null);
  const [bookingStep, setBookingStep] = useState(1);
  const [bookings, setBookings] = useState([]);
  const [bookingForm, setBookingForm] = useState({
    pickup: '',
    returnAt: '',
    cardNumber: '',
    expiry: '',
    cvv: ''
  });
  const [searchForm, setSearchForm] = useState({ location: 'Bhubaneswar', pickup: '', returnAt: '', category: 'All' });

  const filteredBikes = useMemo(() => {
    return bikes.filter((bike) => (category === 'All' ? true : bike.category === category || (category === 'Electric' && bike.category === 'Electric')));
  }, [bikes, category]);

  const currentHours = useMemo(() => {
    if (!bookingForm.pickup || !bookingForm.returnAt) return 0;
    const diff = (new Date(bookingForm.returnAt) - new Date(bookingForm.pickup)) / 36e5;
    return diff > 0 ? diff : 0;
  }, [bookingForm.pickup, bookingForm.returnAt]);

  const totalPrice = selectedBike ? Math.ceil(currentHours) * selectedBike.pricePerHour : 0;

  useEffect(() => {
    loadBikes();
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) entry.target.classList.add('show');
      });
    }, { threshold: 0.2 });
    document.querySelectorAll('.fade-in').forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    const escHandler = (e) => {
      if (e.key === 'Escape') {
        setActiveModal('');
        setDrawerOpen(false);
      }
    };
    document.addEventListener('keydown', escHandler);
    return () => document.removeEventListener('keydown', escHandler);
  }, []);

  async function loadBikes(requestCategory = '') {
    setLoading(true);
    try {
      const url = requestCategory && requestCategory !== 'All' ? `${API_BASE_URL}/bikes?category=${requestCategory}` : `${API_BASE_URL}/bikes`;
      const res = await fetch(url);
      if (!res.ok) throw new Error('Bike API unavailable');
      const data = await res.json();
      setBikes((data || []).length ? data : mockBikes);
    } catch (error) {
      setBikes(mockBikes);
      setToast({ type: 'warn', msg: 'API unavailable. Loaded local demo fleet.' });
    } finally {
      setLoading(false);
    }
  }

  async function handleLogin(e) {
    e.preventDefault();
    const form = new FormData(e.target);
    const payload = { email: form.get('email'), password: form.get('password') };
    try {
      const res = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error('Login failed');
      const data = await res.json();
      const loggedUser = { name: data.name || 'User', email: payload.email, role: payload.email.includes('admin') ? 'admin' : 'customer' };
      localStorage.setItem(STORAGE_TOKEN, data.token || 'demo-token');
      localStorage.setItem(STORAGE_USER, JSON.stringify(loggedUser));
      setToken(data.token || 'demo-token');
      setUser(loggedUser);
      setActiveModal('');
      setToast({ type: 'ok', msg: `Welcome ${loggedUser.role === 'admin' ? 'Admin' : loggedUser.name}!` });
    } catch {
      const demoUser = { name: 'Demo User', email: payload.email, role: payload.email.includes('admin') ? 'admin' : 'customer' };
      localStorage.setItem(STORAGE_TOKEN, 'demo-token');
      localStorage.setItem(STORAGE_USER, JSON.stringify(demoUser));
      setToken('demo-token');
      setUser(demoUser);
      setActiveModal('');
      setToast({ type: 'warn', msg: 'Demo login used. Backend unavailable.' });
    }
  }

  async function handleRegister(e) {
    e.preventDefault();
    const form = new FormData(e.target);
    if (form.get('password') !== form.get('confirmPassword')) {
      setToast({ type: 'error', msg: 'Passwords do not match.' });
      return;
    }
    const payload = { name: form.get('name'), email: form.get('email'), phone: form.get('phone'), password: form.get('password') };
    try {
      const res = await fetch(`${API_BASE_URL}/auth/register`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error('Register failed');
      await res.json();
      localStorage.setItem(STORAGE_TOKEN, 'fresh-token');
      localStorage.setItem(STORAGE_USER, JSON.stringify({ name: payload.name, email: payload.email, role: 'customer' }));
      setToken('fresh-token');
      setUser({ name: payload.name, email: payload.email, role: 'customer' });
      setActiveModal('');
      setToast({ type: 'ok', msg: 'Account created successfully.' });
    } catch {
      setToast({ type: 'warn', msg: 'Demo registration complete in offline mode.' });
      setToken('demo-token');
      setUser({ name: payload.name, email: payload.email, role: 'customer' });
      setActiveModal('');
    }
  }

  function logout() {
    localStorage.removeItem(STORAGE_TOKEN);
    localStorage.removeItem(STORAGE_USER);
    setToken('');
    setUser(null);
    setToast({ type: 'ok', msg: 'Logged out.' });
  }

  function openBooking(bike) {
    if (!token) {
      setToast({ type: 'warn', msg: 'Please login to book a bike.' });
      setActiveModal('login');
      return;
    }
    setSelectedBike(bike);
    setBookingStep(1);
    setActiveModal('booking');
  }

  function createDemoBooking(id) {
    const newBooking = {
      id: Date.now(),
      bikeId: id,
      bikeName: selectedBike.name,
      pickup: bookingForm.pickup,
      returnAt: bookingForm.returnAt,
      status: 'Booked',
      total: totalPrice
    };
    setBookings((prev) => [newBooking, ...prev]);
  }

  async function confirmBooking(e) {
    e.preventDefault();
    if (new Date(bookingForm.returnAt) <= new Date(bookingForm.pickup)) {
      setToast({ type: 'error', msg: 'Return time must be after pick-up time.' });
      return;
    }
    try {
      const bookingRes = await fetch(`${API_BASE_URL}/bookings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ bikeId: selectedBike.id, startTime: bookingForm.pickup, endTime: bookingForm.returnAt })
      });
      if (!bookingRes.ok) throw new Error('Booking create failed');
      const booking = await bookingRes.json();
      const paymentInit = await fetch(`${API_BASE_URL}/payments/bookings/${booking.id}/advance`, { method: 'POST' });
      const paymentData = await paymentInit.json();
      await fetch(`${API_BASE_URL}/payments/${paymentData.id}/confirm`, { method: 'POST' });
      createDemoBooking(booking.id);
    } catch {
      createDemoBooking(Date.now());
    }
    setToast({ type: 'ok', msg: '🎉 Booking Confirmed!' });
    setActiveModal('');
    setBookingForm({ pickup: '', returnAt: '', cardNumber: '', expiry: '', cvv: '' });
  }

  function cancelBooking(id) {
    setBookings((prev) => prev.map((b) => (b.id === id ? { ...b, status: 'Cancelled' } : b)));
    setToast({ type: 'ok', msg: 'Booking cancelled.' });
  }

  function extendBooking(id) {
    setBookings((prev) => prev.map((b) => {
      if (b.id !== id || b.status !== 'Booked') return b;
      const currentReturn = new Date(b.returnAt);
      currentReturn.setHours(currentReturn.getHours() + 2);
      return { ...b, returnAt: currentReturn.toISOString().slice(0, 16), total: b.total + (selectedBike?.pricePerHour || 80) * 2 };
    }));
    setToast({ type: 'ok', msg: 'Booking extended by 2 hours.' });
  }

  return (
    <div className="app">
      <header className="navbar glass">
        <div className="logo">🏍️ RideEasy</div>
        <nav className={`nav-links ${drawerOpen ? 'open' : ''}`}>
          {['Home', 'Bikes', 'How It Works', 'About', 'Contact'].map((item) => (
            <a key={item} href={`#${item.toLowerCase().replaceAll(' ', '-')}`} onClick={() => setDrawerOpen(false)}>{item}</a>
          ))}
        </nav>
        <div className="auth-actions">
          {!user ? <>
            <button className="ghost" onClick={() => setActiveModal('login')}>Login</button>
            <button onClick={() => setActiveModal('register')}>Sign Up</button>
          </> : <div className="user-chip">
            <span>{user.name.charAt(0).toUpperCase()}</span>{user.name} ({user.role}) <button className="ghost" onClick={logout}>Logout</button>
          </div>}
          <button className="menu-btn" onClick={() => setDrawerOpen((v) => !v)}>☰</button>
        </div>
      </header>

      <section id="home" className="hero fade-in">
        <div>
          <p className="badge">● Now Available in Bhubaneswar</p>
          <h1>RIDE BHUBANESWAR YOUR WAY</h1>
          <p>Book premium scooters, cruisers, and electric bikes with instant confirmation and zero hidden charges.</p>
          <div className="hero-cta">
            <a className="btn" href="#bikes">Browse Bikes →</a>
            <a className="ghost" href="#how-it-works">How It Works</a>
          </div>
          <div className="stats">
            <div><strong>{bikes.length || 8}+</strong><span>Total Bikes</span></div>
            <div><strong>4.8/5</strong><span>Happy Riders</span></div>
            <div><strong>1</strong><span>Location</span></div>
            <div><strong>5+</strong><span>Years Active</span></div>
          </div>
        </div>
        <div className="bike-art">⚡</div>
      </section>

      <section className="search glass fade-in">
        <select value={searchForm.location} onChange={(e) => setSearchForm({ ...searchForm, location: e.target.value })}><option>Bhubaneswar 📍</option></select>
        <input type="datetime-local" value={searchForm.pickup} onChange={(e) => setSearchForm({ ...searchForm, pickup: e.target.value })} />
        <input type="datetime-local" value={searchForm.returnAt} onChange={(e) => setSearchForm({ ...searchForm, returnAt: e.target.value })} />
        <select value={searchForm.category} onChange={(e) => setSearchForm({ ...searchForm, category: e.target.value })}>
          {['All', 'Scooter', 'Sports', 'Cruiser', 'Electric'].map((c) => <option key={c}>{c}</option>)}
        </select>
        <button onClick={() => { setCategory(searchForm.category); loadBikes(searchForm.category); }}>Find Bikes</button>
      </section>

      <section id="bikes" className="fade-in">
        <h2>Our Fleet</h2>
        <div className="tabs">{['All', 'Scooter', 'Sports', 'Cruiser', 'Electric'].map((tab) => <button key={tab} className={category === tab ? 'active' : ''} onClick={() => { setCategory(tab); loadBikes(tab); }}>{tab}</button>)}</div>
        <div className="bike-grid">
          {loading ? [...Array(6)].map((_, idx) => <div key={idx} className="skeleton" />) : filteredBikes.map((bike) => (
            <article className="bike-card glass" key={bike.id}>
              <div className="bike-visual">{bike.name}</div>
              <div className="row"><span className={bike.status === 'Available' ? 'ok' : 'bad'}>{bike.status}</span><span>{bike.category}</span></div>
              <h3>{bike.name}</h3>
              <p>★ {bike.rating}</p>
              <p className="price">₹{bike.pricePerHour}/hr</p>
              <div className="chips"><span>{bike.cc}</span><span>{bike.kmLimit}</span><span>{bike.fuel}</span></div>
              <div className="row"><button className="ghost">View Details</button><button onClick={() => openBooking(bike)}>Book Now</button></div>
            </article>
          ))}
        </div>
      </section>

      <section id="how-it-works" className="fade-in"><h2>How It Works</h2><div className="steps">{['Create Account', 'Choose Bike', 'Pick Up in Bhubaneswar', 'Ride & Return'].map((s, i) => <div key={s}><span>{i + 1}</span><p>{s}</p></div>)}</div></section>
      <section id="about" className="fade-in"><h2>Why Choose Us</h2><div className="feature-grid">{features.map((f) => <div className="glass" key={f}><h3>{f}</h3><p>Reliable and premium service across Bhubaneswar.</p></div>)}</div></section>
      <section className="fade-in"><h2>Testimonials</h2><div className="testimonials">{['Ravi • Patia', 'Smruti • Saheed Nagar', 'Arjun • Kalinga Nagar'].map((t) => <div className="glass" key={t}><p>★★★★★</p><p>Best bike rental app in Bhubaneswar. Fast pickup and smooth booking.</p><strong>{t}</strong></div>)}</div></section>
      <section id="contact" className="fade-in"><h2>Where to Find Us</h2><div className="location glass"><p>Bhubaneswar Hub, Janpath Road, Odisha 751001</p><p>Hours: 7:00 AM - 10:00 PM • +91 9090-909090</p><div className="map">MAP PLACEHOLDER — Bhubaneswar</div><p>More cities coming soon!</p></div></section>
      <section id="faqs" className="fade-in"><h2>FAQs</h2>{faqData.map((item) => <details key={item.q} className="glass"><summary>{item.q}</summary><p>{item.a}</p></details>)}</section>

      {user?.role === 'customer' && <section className="fade-in"><h2>My Bookings</h2><div className="booking-list">{bookings.length === 0 ? <p>No bookings yet.</p> : bookings.map((b) => <div className="glass" key={b.id}><strong>{b.bikeName}</strong><p>{b.pickup} → {b.returnAt}</p><p>Status: {b.status} • ₹{b.total}</p><div className="row"><button className="ghost" onClick={() => extendBooking(b.id)}>Extend</button><button className="danger" onClick={() => cancelBooking(b.id)}>Cancel</button></div></div>)}</div></section>}

      <footer><div>🏍️ RideEasy • Future-ready bike mobility.</div><small>© 2025 RideEasy. All rights reserved. Bhubaneswar, Odisha.</small></footer>

      {activeModal && <div className="modal-overlay" onClick={() => setActiveModal('')}>
        <div className="modal glass" onClick={(e) => e.stopPropagation()}>
          {activeModal === 'login' && <form onSubmit={handleLogin}><h3>Login</h3><input name="email" type="email" required placeholder="Email" /><input name="password" type="password" required placeholder="Password" /><button type="submit">Login</button><button type="button" className="ghost" onClick={() => setActiveModal('register')}>Switch to Register</button></form>}
          {activeModal === 'register' && <form onSubmit={handleRegister}><h3>Register</h3><input name="name" required placeholder="Full Name" /><input name="email" type="email" required placeholder="Email" /><input name="phone" required placeholder="Phone" /><input name="password" type="password" required placeholder="Password" /><input name="confirmPassword" type="password" required placeholder="Confirm Password" /><button type="submit">Create Account</button><button type="button" className="ghost" onClick={() => setActiveModal('login')}>Switch to Login</button></form>}
          {activeModal === 'booking' && selectedBike && (
            <form onSubmit={confirmBooking}>
              <h3>Book {selectedBike.name}</h3>
              <div className="row"><button type="button" className={bookingStep === 1 ? 'active' : 'ghost'} onClick={() => setBookingStep(1)}>1</button><button type="button" className={bookingStep === 2 ? 'active' : 'ghost'} onClick={() => setBookingStep(2)}>2</button><button type="button" className={bookingStep === 3 ? 'active' : 'ghost'} onClick={() => setBookingStep(3)}>3</button></div>
              {bookingStep === 1 && <div><p>{selectedBike.category} • ₹{selectedBike.pricePerHour}/hr</p><p>Location fixed: Bhubaneswar</p><button type="button" onClick={() => setBookingStep(2)}>Next</button></div>}
              {bookingStep === 2 && <div><input type="datetime-local" required value={bookingForm.pickup} onChange={(e) => setBookingForm({ ...bookingForm, pickup: e.target.value })} /><input type="datetime-local" required value={bookingForm.returnAt} onChange={(e) => setBookingForm({ ...bookingForm, returnAt: e.target.value })} /><p>Total: ₹{totalPrice} • Advance: ₹{Math.ceil(totalPrice / 2)}</p><button type="button" onClick={() => setBookingStep(3)}>Next</button></div>}
              {bookingStep === 3 && <div><p className="badge">Demo Mode Payment</p><input required placeholder="Card Number" value={bookingForm.cardNumber} onChange={(e) => setBookingForm({ ...bookingForm, cardNumber: e.target.value.replace(/\D/g, '').slice(0, 16) })} /><div className="row"><input required placeholder="MM/YY" value={bookingForm.expiry} onChange={(e) => setBookingForm({ ...bookingForm, expiry: e.target.value.slice(0, 5) })} /><input required placeholder="CVV" value={bookingForm.cvv} onChange={(e) => setBookingForm({ ...bookingForm, cvv: e.target.value.replace(/\D/g, '').slice(0, 3) })} /></div><button type="submit">Confirm Booking</button></div>}
            </form>
          )}
        </div>
      </div>}

      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}

export default App;
