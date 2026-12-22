import React, { useState, useRef, useEffect } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutGrid,
  CalendarDays,
  FlaskConical,
  ScanLine,
  Scissors,
  BedDouble,
  CalendarCheck,
  Bell,
  Search,
  LogOut,
  Menu,
  X,
  Stethoscope,
} from 'lucide-react';
import { BloomLifeLogo } from './BloomLifeLogo';
import { useClinicalStore } from '../store/useClinicalStore';
import { ToastContainer } from './ui/ToastContainer';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutGrid },
  { to: '/appointments', label: 'Appointments', icon: CalendarDays },
  { to: '/lab-tests', label: 'Lab Tests', icon: FlaskConical },
  { to: '/imaging', label: 'Imaging', icon: ScanLine },
  { to: '/surgeries', label: 'Surgeries', icon: Scissors },
  { to: '/ipd-rounds', label: 'IPD Rounds', icon: BedDouble },
  { to: '/follow-ups', label: 'Follow-ups', icon: CalendarCheck },
];

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const currentDoctor = useClinicalStore((s) => s.currentDoctor);
  const patients = useClinicalStore((s) => s.patients);
  const setSelectedPatientId = useClinicalStore((s) => s.setSelectedPatientId);
  const notifications = useClinicalStore((s) => s.notifications);
  const markNotificationRead = useClinicalStore((s) => s.markNotificationRead);
  const markAllNotificationsRead = useClinicalStore((s) => s.markAllNotificationsRead);
  const isLoggedOut = useClinicalStore((s) => s.isLoggedOut);
  const setLoggedOut = useClinicalStore((s) => s.setLoggedOut);

  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [scrolledDown, setScrolledDown] = useState(false);

  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);

  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    const onScroll = () => {
      setScrolledDown(window.scrollY > 80);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) setProfileOpen(false);
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) setSearchOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const searchResults = searchQuery.trim()
    ? patients.filter(
        (p) =>
          p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          p.uhid.toLowerCase().includes(searchQuery.toLowerCase()) ||
          p.mobile.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : [];

  if (isLoggedOut) {
    return (
      <div className="min-h-screen bg-[#F4F8FB] flex items-center justify-center p-4">
        <div className="max-w-md w-full glass-card rounded-3xl p-8 text-center">
          <div className="flex justify-center mb-4">
            <BloomLifeLogo />
          </div>
          <h1 className="text-lg font-semibold text-[#172033]">Session Signed Out</h1>
          <p className="text-[13px] text-[#64748B] mt-1.5 mb-6">
            You have safely signed out of the General Medicine &amp; Surgeries Doctor Portal.
          </p>
          <button
            type="button"
            onClick={() => setLoggedOut(false)}
            className="w-full py-2.5 px-4 rounded-xl bg-[#0891B2] text-white text-[13.5px] font-medium hover:bg-[#0E7490] hover:shadow-md transition-all cursor-pointer"
          >
            Sign Back In as {currentDoctor.name}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F4F8FB] text-[#172033] flex flex-col">
      {/* Top Bar on top only - Floating Pill Nav */}
      <header className="relative z-40 px-5 sm:px-8 pt-4 pb-2 bg-[#F4F8FB] no-print">
        <div className="w-full mx-auto flex items-center justify-between gap-3">
          <NavLink to="/" className="shrink-0 hover:opacity-90 transition-opacity">
            <BloomLifeLogo />
          </NavLink>

          {/* Center: Floating Pill Nav (appears on top at top, appears at bottom when scrolled down without sliding) */}
          <nav
            className={`hidden xl:flex items-center gap-0.5 bg-white/95 backdrop-blur-md border rounded-full px-2 py-1.5 min-w-0 ${
              scrolledDown
                ? 'fixed bottom-4 left-1/2 -translate-x-1/2 z-50 shadow-[0_12px_36px_rgba(8,145,178,0.22)] border-[#BAE6FD]'
                : 'relative shadow-[0_6px_24px_rgba(14,165,233,0.12)] border-[#E0F2FE]'
            }`}
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = item.to === '/' ? location.pathname === '/' : location.pathname.startsWith(item.to);
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[13px] font-medium transition-all whitespace-nowrap ${
                    isActive
                      ? 'bg-[#E0F2FE] text-[#0891B2] shadow-[inset_0_0_0_1px_#BAE6FD]'
                      : 'text-[#475569] hover:bg-[#E0F2FE]/60 hover:text-[#0891B2]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>

          {/* Right: Search + Bell + Avatar + Logout */}
          <div className="flex items-center gap-2">
            <div className="relative" ref={searchRef}>
              <button
                type="button"
                onClick={() => setSearchOpen((v) => !v)}
                className="p-2 rounded-full bg-white/90 backdrop-blur-md border border-[#E0F2FE] text-[#475569] hover:bg-[#E0F2FE] hover:text-[#0891B2] hover:shadow-sm transition-all cursor-pointer"
                title="Search Patient"
                aria-label="Global Patient Search"
              >
                <Search className="w-4 h-4" />
              </button>

              {searchOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white/95 backdrop-blur-md rounded-2xl border border-[#BAE6FD]/70 shadow-[0_12px_32px_rgba(14,165,233,0.15)] p-3 z-50">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      autoFocus
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search name, UHID, mobile..."
                      className="w-full pl-8 pr-3 py-1.5 text-[12.5px] rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:border-[#0891B2]"
                    />
                  </div>
                  {searchQuery.trim() && (
                    <div className="mt-2 max-h-60 overflow-y-auto divide-y divide-[#F1F5F9]">
                      {searchResults.length === 0 ? (
                        <p className="py-3 text-center text-[12px] text-[#64748B]">No matching patients.</p>
                      ) : (
                        searchResults.map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => {
                              setSelectedPatientId(p.id);
                              setSearchQuery('');
                              setSearchOpen(false);
                              navigate(`/patient-records/${p.id}`);
                            }}
                            className="w-full text-left py-2 px-2 hover:bg-[#E0F2FE]/50 rounded-lg flex items-center justify-between cursor-pointer transition-colors"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <img src={p.avatar} alt={p.name} className="w-7 h-7 rounded-full object-cover shrink-0" />
                              <div className="min-w-0">
                                <p className="text-[12.5px] font-semibold text-[#172033] truncate">{p.name}</p>
                                <p className="text-[11px] text-[#64748B]">{p.uhid}</p>
                              </div>
                            </div>
                            <span className="text-[10.5px] px-2 py-0.5 rounded-full bg-[#E0F2FE] text-[#0891B2] font-medium">
                              {p.status}
                            </span>
                          </button>
                        ))
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                className="relative p-2 rounded-full bg-white/90 backdrop-blur-md border border-[#E0F2FE] text-[#475569] hover:bg-[#E0F2FE] hover:text-[#0891B2] hover:shadow-sm transition-all cursor-pointer"
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#EF4444]" />}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white/95 backdrop-blur-md rounded-2xl border border-[#BAE6FD]/70 shadow-[0_12px_32px_rgba(14,165,233,0.15)] overflow-hidden z-50">
                  <div className="flex items-center justify-between px-4 py-2.5 border-b border-[#E5E7EB] bg-[#F0F9FF]">
                    <span className="text-[13px] font-semibold text-[#172033]">Notifications ({unreadCount})</span>
                    <button type="button" onClick={markAllNotificationsRead} className="text-[11.5px] font-medium text-[#0891B2] hover:underline cursor-pointer">
                      Mark all read
                    </button>
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-[#F1F5F9]">
                    {notifications.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => {
                          markNotificationRead(n.id);
                          if (n.patientId) setSelectedPatientId(n.patientId);
                          if (n.route) navigate(n.route);
                          setNotifOpen(false);
                        }}
                        className={`w-full text-left px-4 py-2.5 hover:bg-[#E0F2FE]/50 transition-colors cursor-pointer ${n.read ? 'opacity-70' : 'bg-[#F0F9FF]/50'}`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[12.5px] font-medium text-[#172033]">{n.title}</span>
                          <span className="text-[10.5px] text-[#64748B]">{n.time}</span>
                        </div>
                        <p className="text-[11.5px] text-[#64748B] mt-0.5">{n.message}</p>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="relative" ref={profileRef}>
              <button
                type="button"
                onClick={() => setProfileOpen((v) => !v)}
                className="w-9 h-9 rounded-full overflow-hidden border-2 border-white shadow-xs hover:ring-2 hover:ring-[#38BDF8] transition-all cursor-pointer"
                title={currentDoctor.name}
              >
                <img src="/avatars/doctor.jpg" alt={currentDoctor.name} className="w-full h-full object-cover" />
              </button>
              {profileOpen && (
                <div className="absolute right-0 mt-2 w-64 bg-white/95 backdrop-blur-md rounded-2xl border border-[#BAE6FD]/70 shadow-[0_12px_32px_rgba(14,165,233,0.15)] p-3.5 z-50">
                  <div className="flex items-center gap-2.5 pb-3 border-b border-[#E5E7EB]">
                    <img src="/avatars/doctor.jpg" alt={currentDoctor.name} className="w-10 h-10 rounded-full object-cover" />
                    <div className="min-w-0">
                      <p className="text-[13px] font-semibold text-[#172033] truncate">{currentDoctor.name}</p>
                      <p className="text-[11px] text-[#64748B] truncate">{currentDoctor.qualification}</p>
                    </div>
                  </div>
                  <div className="pt-2.5 space-y-1 text-[12px] text-[#64748B]">
                    <p className="flex items-center gap-1.5">
                      <Stethoscope className="w-3.5 h-3.5 text-[#0891B2]" />
                      <span>{currentDoctor.department}</span>
                    </p>
                    <p>Reg. No: {currentDoctor.regNumber}</p>
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setLoggedOut(true)}
              className="p-2 rounded-full bg-white/90 backdrop-blur-md border border-[#E0F2FE] text-[#475569] hover:bg-[#FEE2E2] hover:text-[#B91C1C] hover:border-[#FECACA] transition-all cursor-pointer"
              title="Logout"
              aria-label="Logout"
            >
              <LogOut className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="xl:hidden p-2 rounded-full bg-white/90 border border-[#E0F2FE] text-[#475569] hover:bg-[#E0F2FE] cursor-pointer"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="xl:hidden mt-2 glass-card rounded-2xl p-3">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/'}
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-2 px-3 py-2 rounded-xl text-[12.5px] font-medium transition-colors ${
                        isActive ? 'bg-[#E0F2FE] text-[#0891B2]' : 'text-[#475569] hover:bg-[#E0F2FE]/50'
                      }`
                    }
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </NavLink>
                );
              })}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1 w-full mx-auto px-5 sm:px-8 py-4 overflow-x-hidden">{children}</main>
      <ToastContainer />
    </div>
  );
};
