import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  ChevronLeft,
  ChevronRight,
  Stethoscope,
  FlaskConical,
  Scissors,
  BedDouble,
  AlertTriangle,
  X,
} from 'lucide-react';
import { useClinicalStore } from '../store/useClinicalStore';
import { TODAY } from '../data/seedData';
import { StatusBadge } from '../components/ui/StatusBadge';
import { ConsultationModal } from '../components/ConsultationModal';

const MONTHS = [
  { name: 'November 2026', days: 30, startOffset: 0 },
  { name: 'December 2026', days: 31, startOffset: 2 },
  { name: 'January 2027', days: 31, startOffset: 5 },
];

type RingColor = '#06B6D4' | '#EF4444' | '#F59E0B' | '#22C55E';

const DateRingBadge: React.FC<{
  day: number;
  muted: boolean;
  isToday?: boolean;
  rings?: RingColor[];
  onClick: () => void;
}> = ({ day, muted, isToday, rings = [], onClick }) => {
  const size = 40;
  const center = size / 2;
  const radius = 17.5;
  const circumference = 2 * Math.PI * radius;

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={muted}
      className={`relative w-10 h-10 rounded-full flex items-center justify-center text-[13px] font-medium transition-all ${
        muted
          ? 'text-[#CBD5E1] cursor-default'
          : isToday
            ? 'bg-[#E0F2FE] text-[#0891B2] font-bold hover:scale-110 hover:shadow-sm cursor-pointer'
            : 'text-[#172033] hover:bg-[#E0F2FE]/60 hover:scale-110 cursor-pointer'
      }`}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="absolute inset-0 -rotate-90 pointer-events-none" aria-hidden="true">
        {rings.length === 0 ? (
          <circle cx={center} cy={center} r={radius} fill="none" stroke={muted ? '#F1F5F9' : '#E2E8F0'} strokeWidth="1.5" />
        ) : (
          rings.map((color, idx) => {
            const count = rings.length;
            const gap = count > 1 ? 4 : 0;
            const segmentLen = circumference / count - gap;
            const offset = -(idx * (circumference / count));
            return (
              <circle
                key={idx}
                cx={center}
                cy={center}
                r={radius}
                fill="none"
                stroke={color}
                strokeWidth="2"
                strokeLinecap="round"
                strokeDasharray={`${segmentLen} ${circumference - segmentLen}`}
                strokeDashoffset={offset}
              />
            );
          })
        )}
      </svg>
      <span className="relative z-10">{day}</span>
    </button>
  );
};

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const currentDoctor = useClinicalStore((s) => s.currentDoctor);
  const patients = useClinicalStore((s) => s.patients);
  const doctors = useClinicalStore((s) => s.doctors);
  const appointments = useClinicalStore((s) => s.appointments);
  const surgeries = useClinicalStore((s) => s.surgeries);
  const inpatients = useClinicalStore((s) => s.inpatients);
  const labOrders = useClinicalStore((s) => s.labOrders);
  const imagingOrders = useClinicalStore((s) => s.imagingOrders);
  const alerts = useClinicalStore((s) => s.alerts);
  const setSelectedPatientId = useClinicalStore((s) => s.setSelectedPatientId);
  const acknowledgeAlert = useClinicalStore((s) => s.acknowledgeAlert);
  const pushToast = useClinicalStore((s) => s.pushToast);

  const [now, setNow] = useState(new Date());
  const [monthIdx, setMonthIdx] = useState(1);
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [consultOpen, setConsultOpen] = useState(false);
  const [consultTarget, setConsultTarget] = useState<{ patientId?: string; appointmentId?: string }>({});

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  const todaysAppointments = appointments
    .filter((a) => a.date === TODAY && a.status !== 'Cancelled')
    .sort((a, b) => a.time.localeCompare(b.time));

  const currentApt = todaysAppointments.find((a) => a.status === 'In Progress');
  const waitingApts = todaysAppointments.filter((a) => a.status === 'Arrived' || a.status === 'Scheduled');
  const nextApt = waitingApts[0];

  const currentPatient = patients.find((p) => p.id === currentApt?.patientId);
  const nextPatient = patients.find((p) => p.id === nextApt?.patientId);

  const todaysSurgeries = surgeries
    .filter((s) => s.scheduledDate === TODAY && s.status !== 'Cancelled')
    .sort((a, b) => a.scheduledTime.localeCompare(b.scheduledTime));

  const inpatientsToReview = inpatients.filter(
    (i) => i.status === 'Requires Review' || i.status === 'Admitted' || i.status === 'Post-Op'
  ).length;

  const pendingReports =
    labOrders.filter((l) => l.reportStatus === 'Pending' || l.reportStatus === 'In Progress' || l.reportStatus === 'Ready').length +
    imagingOrders.filter((i) => i.status === 'Requested' || i.status === 'Scheduled' || i.status === 'Completed').length;

  const activeAlerts = alerts.filter((a) => !a.acknowledged);

  const hour = now.getHours();
  const greeting = hour < 12 ? 'Good Morning' : hour < 17 ? 'Good Afternoon' : 'Good Evening';

  const openPatientEMR = (patientId: string) => {
    setSelectedPatientId(patientId);
    navigate(`/patient-records/${patientId}`);
  };

  const activeMonth = MONTHS[monthIdx];
  const calendarDays: Array<{ day: number; muted: boolean; rings: RingColor[]; isToday?: boolean }> = [
    ...Array.from({ length: activeMonth.startOffset }, (_, i) => ({
      day: 30 - activeMonth.startOffset + i + 1,
      muted: true,
      rings: [] as RingColor[],
    })),
    ...Array.from({ length: activeMonth.days }, (_, i) => {
      const d = i + 1;
      const rings: RingColor[] = [];
      if (monthIdx === 1) {
        if ([2, 5, 8, 9, 12, 16, 23, 30].includes(d)) rings.push('#22C55E');
        if ([4, 7, 11, 14, 21, 22, 24, 29].includes(d)) rings.push('#06B6D4');
        if ([10, 14, 19, 25].includes(d)) rings.push('#F59E0B');
        if ([17, 20, 23, 26].includes(d)) rings.push('#EF4444');
      }
      return { day: d, muted: false, rings, isToday: monthIdx === 1 && d === 22 };
    }),
  ];

  const miniStats = [
    { label: "Today's Appointments", value: todaysAppointments.length, bar: 'bg-[#0891B2]', onClick: () => navigate('/appointments') },
    { label: 'Scheduled Surgeries', value: todaysSurgeries.length, bar: 'bg-[#10B981]', onClick: () => navigate('/surgeries') },
    { label: 'Inpatients to Review', value: inpatientsToReview, bar: 'bg-[#38BDF8]', onClick: () => navigate('/ipd-rounds') },
    { label: 'Pending Reports', value: pendingReports, bar: 'bg-[#14B8A6]', onClick: () => navigate('/lab-tests') },
    {
      label: 'Clinical Alerts',
      value: activeAlerts.length,
      bar: 'bg-[#0284C7]',
      onClick: () => {
        if (activeAlerts[0]) {
          setSelectedPatientId(activeAlerts[0].patientId);
          navigate(activeAlerts[0].targetRoute);
        } else {
          pushToast('info', 'All clinical alerts have been reviewed.');
        }
      },
    },
  ];

  const dayStats = selectedDay
    ? [
        { key: 'Consultation', count: selectedDay === 22 ? todaysAppointments.length : 12, color: '#06B6D4', completed: 9, pending: 3 },
        { key: 'Surgery', count: selectedDay === 22 ? todaysSurgeries.length : 2, color: '#EF4444', completed: 1, pending: 1 },
        { key: 'Ward Round', count: selectedDay === 22 ? inpatientsToReview : 5, color: '#F59E0B', completed: 3, pending: 2 },
        { key: 'Follow-up', count: 4, color: '#22C55E', completed: 2, pending: 2 },
      ]
    : [];

  return (
    <div className="space-y-5 pb-20">
      {/* Doctor Greeting & Patient Status Row */}
      <section className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="shrink-0">
          <p className="text-[13px] font-medium">
            <span className="text-[#0891B2]">Tuesday, Dec 22, 2026</span>
            <span className="text-[#64748B] ml-2">
              {now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>
          </p>
          <h1 className="text-[22px] font-bold text-[#172033] mt-0.5 tracking-tight">
            {greeting}, {currentDoctor.name}
          </h1>
        </div>

        {/* Center Floating Status Pill with Light-Blue Blur */}
        <div className="glass-card rounded-2xl px-5 py-2.5 flex flex-wrap items-center gap-4 sm:gap-7 min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-[12.5px] font-medium text-[#0891B2] shrink-0">Current patient :</span>
            {currentPatient ? (
              <button
                type="button"
                onClick={() => openPatientEMR(currentPatient.id)}
                className="text-left cursor-pointer hover:text-[#0891B2] transition-colors min-w-0"
              >
                <p className="text-[13.5px] font-bold text-[#172033] leading-tight truncate hover:underline">{currentPatient.name}</p>
                <p className="text-[11px] text-[#64748B] truncate max-w-[160px]">{currentApt?.reason}</p>
              </button>
            ) : (
              <span className="text-[13px] text-[#64748B]">None</span>
            )}
          </div>

          <div className="hidden sm:block h-8 w-px bg-[#BAE6FD]" />

          <div className="flex items-center gap-2 min-w-0">
            <span className="text-[12.5px] font-medium text-[#D6499A] shrink-0">Next patient :</span>
            {nextPatient ? (
              <button
                type="button"
                onClick={() => openPatientEMR(nextPatient.id)}
                className="text-left cursor-pointer hover:text-[#0891B2] transition-colors min-w-0"
              >
                <p className="text-[13.5px] font-bold text-[#172033] leading-tight truncate hover:underline">{nextPatient.name}</p>
                <p className="text-[11px] text-[#64748B] truncate max-w-[160px]">{nextApt?.reason}</p>
              </button>
            ) : (
              <span className="text-[13px] text-[#64748B]">Queue Clear</span>
            )}
          </div>

          <div className="hidden sm:block h-8 w-px bg-[#BAE6FD]" />

          <div className="flex items-center gap-2 shrink-0">
            <span className="text-[12.5px] font-medium text-[#64748B]">Waiting Patients :</span>
            <span className="text-[16px] font-bold text-[#EF4444]">{waitingApts.length}</span>
          </div>
        </div>

        {/* Right Doctor Badge */}
        <button
          type="button"
          onClick={() => navigate('/reports')}
          className="glass-card glass-card-hover rounded-2xl px-4 py-2.5 flex items-center gap-3 self-start xl:self-auto shrink-0 cursor-pointer text-left"
        >
          <div className="w-9 h-9 rounded-xl bg-[#E0F2FE] text-[#0891B2] flex items-center justify-center shrink-0">
            <Activity className="w-4.5 h-4.5" />
          </div>
          <div className="leading-tight">
            <p className="text-[13.5px] font-bold text-[#172033]">{currentDoctor.name}</p>
            <p className="text-[11.5px] text-[#64748B]">{currentDoctor.department}</p>
          </div>
        </button>
      </section>

      {/* Main Row: ~58% Today's Appointments (7 cols) + ~42% Calendar (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Today's Appointments */}
        <section className="lg:col-span-7 glass-card rounded-[22px] p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-[18px] font-bold text-[#172033] mb-4">Today&apos;s Appointments</h2>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {miniStats.map((st) => (
                <button
                  key={st.label}
                  type="button"
                  onClick={st.onClick}
                  className="text-left px-3 py-2.5 rounded-xl border border-[#E0F2FE] bg-white/90 shadow-[0_2px_10px_rgba(14,165,233,0.05)] hover:bg-[#E0F2FE]/60 hover:border-[#7DD3FC] hover:-translate-y-0.5 transition-all cursor-pointer min-w-0"
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-[11px] font-medium text-[#64748B] truncate">{st.label}</span>
                    <span className="text-[14px] font-bold text-[#172033] shrink-0">{st.value}</span>
                  </div>
                  <div className="w-full h-1 rounded-full bg-[#F1F5F9] mt-2 overflow-hidden">
                    <div className={`h-full w-3/4 rounded-full ${st.bar}`} />
                  </div>
                </button>
              ))}
            </div>

            <div className="flex justify-end mt-2.5 mb-3">
              <button
                type="button"
                onClick={() => navigate('/appointments')}
                className="text-[12.5px] font-medium text-[#64748B] hover:text-[#0891B2] hover:underline cursor-pointer transition-colors"
              >
                View all &rsaquo;
              </button>
            </div>
          </div>

          {/* 5 Patient Cards in a Horizontal Row - Entire Card Clickable to Patient EMR */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3.5">
            {todaysAppointments.slice(0, 5).map((apt) => {
              const p = patients.find((pat) => pat.id === apt.patientId);
              if (!p) return null;

              const priorityLabel =
                apt.priority === 'Emergency' || apt.priority === 'Urgent'
                  ? 'High'
                  : apt.visitType === 'Follow-up'
                    ? 'Low'
                    : 'Medium';
              const priorityColor =
                priorityLabel === 'High'
                  ? 'bg-[#EF4444] text-white'
                  : priorityLabel === 'Medium'
                    ? 'bg-[#F59E0B] text-white'
                    : 'bg-[#22C55E] text-white';

              return (
                <div key={apt.id} className="flex flex-col items-center">
                  <span className={`px-3 py-0.5 rounded-full text-[11px] font-semibold mb-2 ${priorityColor}`}>
                    {priorityLabel}
                  </span>

                  <button
                    type="button"
                    onClick={() => openPatientEMR(p.id)}
                    className="w-full rounded-2xl border border-[#E0F2FE] bg-white p-3.5 min-h-[196px] text-center transition-all cursor-pointer flex flex-col items-center justify-center group hover:bg-[#E0F2FE]/90 hover:border-[#7DD3FC] hover:shadow-[0_6px_20px_rgba(14,165,233,0.14)] hover:-translate-y-0.5"
                  >
                    <img
                      src={p.avatar}
                      alt={p.name}
                      className="w-14 h-14 rounded-full object-cover border-2 border-white shadow-xs mb-3 group-hover:scale-105 transition-transform"
                    />

                    <p className="text-[13.5px] font-bold text-[#172033] truncate w-full">{p.name}</p>
                    <p
                      className="text-[11.5px] text-[#64748B] group-hover:text-[#0284C7] group-hover:font-medium truncate w-full mt-0.5 transition-colors"
                      title={apt.reason}
                    >
                      {apt.reason}
                    </p>

                    <p className="text-[11px] text-[#64748B] mt-3">
                      Age : {p.age}/{p.gender}
                    </p>
                    <p className="text-[11px] text-[#94A3B8] mt-0.5">{p.uhid}</p>
                  </button>

                  <span className="text-[11.5px] font-medium text-[#64748B] mt-2">
                    {apt.status === 'In Progress' ? 'Ongoing' : apt.time}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        {/* Interactive Calendar Section (~42% width) */}
        <section className="lg:col-span-5 glass-card rounded-[22px] p-6 flex flex-col justify-between relative">
          <div>
            <div className="flex items-center justify-between mb-5">
              <button
                type="button"
                onClick={() => {
                  setMonthIdx((i) => Math.max(0, i - 1));
                  setSelectedDay(null);
                  setSelectedCategory(null);
                }}
                disabled={monthIdx === 0}
                className="p-2 rounded-full bg-[#F0F9FF] hover:bg-[#BAE6FD] text-[#0891B2] disabled:opacity-40 cursor-pointer transition-all"
                aria-label="Previous month"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <h2 className="text-[17px] font-bold text-[#172033]">{activeMonth.name}</h2>
              <button
                type="button"
                onClick={() => {
                  setMonthIdx((i) => Math.min(MONTHS.length - 1, i + 1));
                  setSelectedDay(null);
                  setSelectedCategory(null);
                }}
                disabled={monthIdx === MONTHS.length - 1}
                className="p-2 rounded-full bg-[#F0F9FF] hover:bg-[#BAE6FD] text-[#0891B2] disabled:opacity-40 cursor-pointer transition-all"
                aria-label="Next month"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-7 text-center text-[12px] font-semibold text-[#64748B] mb-3">
              {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
                <span key={i}>{d}</span>
              ))}
            </div>

            {selectedDay ? (
              /* Date Details Panel matching Image 2 of Cardiology screenshots */
              <div className="rounded-2xl border border-[#BAE6FD] bg-[#F0F9FF]/60 backdrop-blur-md p-4 space-y-3 relative">
                <div className="flex items-center justify-between">
                  <h3 className="text-[15px] font-bold text-[#172033]">
                    {selectedDay} {activeMonth.name}
                  </h3>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedDay(null);
                      setSelectedCategory(null);
                    }}
                    className="w-7 h-7 rounded-full bg-[#172033] text-white flex items-center justify-center hover:bg-[#0891B2] transition-colors cursor-pointer"
                    aria-label="Close day details"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    {dayStats.map((st) => (
                      <button
                        key={st.key}
                        type="button"
                        onClick={() => setSelectedCategory(st.key)}
                        className={`w-full text-left px-3 py-1.5 rounded-xl text-[12.5px] font-medium flex items-center gap-2 transition-all cursor-pointer ${
                          selectedCategory === st.key
                            ? 'bg-white border border-[#7DD3FC] shadow-xs'
                            : 'hover:bg-white/70'
                        }`}
                      >
                        <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: st.color }} />
                        <span>{st.key} : {String(st.count).padStart(2, '0')}</span>
                      </button>
                    ))}
                  </div>
                  <div className="flex flex-col justify-between text-[12.5px] pl-2 border-l border-[#BAE6FD]">
                    <div className="space-y-1 text-[#475569]">
                      <p>Completed Patients : <strong className="text-[#172033]">13</strong></p>
                      <p>Pending Patients : <strong className="text-[#172033]">04</strong></p>
                    </div>
                    <p className="text-[13.5px] font-bold text-[#172033]">Total Patients : 17</p>
                  </div>
                </div>

                {selectedCategory && (
                  <div className="p-3 rounded-xl bg-white/95 border border-[#BAE6FD] shadow-sm text-[12px] space-y-1">
                    <div className="flex items-center justify-between font-bold text-[#172033]">
                      <span>{selectedDay} {activeMonth.name} • {selectedCategory} Details</span>
                      <button type="button" onClick={() => setSelectedCategory(null)} className="text-[#64748B] hover:text-[#172033] cursor-pointer">
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className="text-[#475569]">
                      Completed: {dayStats.find((s) => s.key === selectedCategory)?.completed} • Pending: {dayStats.find((s) => s.key === selectedCategory)?.pending}
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-7 gap-y-2.5 text-center place-items-center">
                {calendarDays.map((item, idx) => (
                  <DateRingBadge
                    key={idx}
                    day={item.day}
                    muted={item.muted}
                    isToday={item.isToday}
                    rings={item.rings}
                    onClick={() => {
                      if (!item.muted) setSelectedDay(item.day);
                    }}
                  />
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 mt-4 border-t border-[#E0F2FE] text-[12px] text-[#475569]">
            <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#06B6D4]" /> Consultation</span>
            <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#EF4444]" /> Surgery</span>
            <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#F59E0B]" /> Ward Round</span>
            <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#22C55E]" /> Follow-up</span>
          </div>
        </section>
      </div>

      {/* Bottom Row: Today's Surgery Schedule + Quick Actions (7 cols) & Clinical Alerts (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <section className="lg:col-span-7 glass-card rounded-[22px] p-5 flex flex-col justify-between space-y-3">
          <div>
            <div className="flex items-center justify-between mb-3">
              <div>
                <h2 className="text-[17px] font-bold text-[#172033]">Today&apos;s Surgery Schedule</h2>
                <p className="text-[12.5px] text-[#64748B]">Operating Theatre allocation &amp; clinical status</p>
              </div>
              <button
                type="button"
                onClick={() => navigate('/surgeries')}
                className="px-3 py-1.5 rounded-xl bg-[#E0F2FE] hover:bg-[#BAE6FD] text-[#0369A1] text-[12.5px] font-semibold transition-all cursor-pointer"
              >
                Open OT Module &rsaquo;
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-[13px]">
                <thead>
                  <tr className="border-b border-[#E0F2FE] text-[12px] font-semibold text-[#64748B]">
                    <th className="py-2.5 pr-3">Time / OT</th>
                    <th className="py-2.5 pr-3">Patient</th>
                    <th className="py-2.5 pr-3">Procedure</th>
                    <th className="py-2.5 pr-3">Surgeon</th>
                    <th className="py-2.5 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9]">
                  {todaysSurgeries.map((surg) => {
                    const p = patients.find((pat) => pat.id === surg.patientId);
                    const surgeon = doctors.find((d) => d.id === surg.surgeonId);
                    return (
                      <tr
                        key={surg.id}
                        onClick={() => navigate('/surgeries')}
                        className="hover:bg-[#E0F2FE]/40 cursor-pointer transition-colors"
                      >
                        <td className="py-3 pr-3 whitespace-nowrap">
                          <span className="font-semibold text-[#172033]">{surg.scheduledTime}</span>
                          <span className="ml-2 px-2 py-0.5 rounded-lg bg-[#E0F2FE] text-[#0369A1] text-[11px] font-semibold">
                            {surg.operatingTheatre}
                          </span>
                        </td>
                        <td className="py-3 pr-3 font-medium text-[#172033]">{p?.name}</td>
                        <td className="py-3 pr-3 text-[#475569]">{surg.procedureName}</td>
                        <td className="py-3 pr-3 text-[#64748B]">{surgeon?.name}</td>
                        <td className="py-3 text-right">
                          <StatusBadge status={surg.status} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="pt-3 border-t border-[#E0F2FE] flex flex-wrap items-center justify-between gap-2.5">
            <span className="text-[12.5px] font-semibold text-[#64748B]">Quick Actions:</span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 flex-1">
              <button
                type="button"
                onClick={() => {
                  setConsultTarget({
                    patientId: currentPatient?.id || nextPatient?.id,
                    appointmentId: currentApt?.id || nextApt?.id,
                  });
                  setConsultOpen(true);
                }}
                className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-[#E0F2FE] hover:bg-[#BAE6FD] hover:shadow-sm hover:-translate-y-0.5 text-[#0369A1] text-[12.5px] font-semibold cursor-pointer transition-all"
              >
                <Stethoscope className="w-4 h-4" /> Start Consult
              </button>
              <button
                type="button"
                onClick={() => navigate('/lab-tests')}
                className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-[#DCFCE7] hover:bg-[#BBF7D0] hover:shadow-sm hover:-translate-y-0.5 text-[#15803D] text-[12.5px] font-semibold cursor-pointer transition-all"
              >
                <FlaskConical className="w-4 h-4" /> Order Test
              </button>
              <button
                type="button"
                onClick={() => navigate('/surgeries')}
                className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-[#E0F2FE] hover:bg-[#BAE6FD] hover:shadow-sm hover:-translate-y-0.5 text-[#0369A1] text-[12.5px] font-semibold cursor-pointer transition-all"
              >
                <Scissors className="w-4 h-4" /> Schedule OT
              </button>
              <button
                type="button"
                onClick={() => navigate('/ipd-rounds')}
                className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-[#DCFCE7] hover:bg-[#BBF7D0] hover:shadow-sm hover:-translate-y-0.5 text-[#15803D] text-[12.5px] font-semibold cursor-pointer transition-all"
              >
                <BedDouble className="w-4 h-4" /> Ward Rounds
              </button>
            </div>
          </div>
        </section>

        {/* Actionable Clinical Alerts */}
        <section className="lg:col-span-5 glass-card rounded-[22px] p-5 flex flex-col">
          <div className="flex items-center justify-between mb-2.5">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4.5 h-4.5 text-[#EF4444]" />
              <h2 className="text-[16.5px] font-bold text-[#172033]">Clinical Alerts</h2>
            </div>
            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#FEE2E2] text-[#B91C1C]">
              {activeAlerts.length} Actionable
            </span>
          </div>

          {activeAlerts.length === 0 ? (
            <p className="text-[13px] text-[#64748B] py-6 text-center">All clinical alerts have been reviewed.</p>
          ) : (
            <div className="space-y-2 flex-1">
              {activeAlerts.slice(0, 4).map((alert) => (
                <button
                  key={alert.id}
                  type="button"
                  onClick={() => {
                    acknowledgeAlert(alert.id);
                    setSelectedPatientId(alert.patientId);
                    navigate(alert.targetRoute);
                  }}
                  className={`w-full text-left px-3 py-2.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-2.5 hover:-translate-y-0.5 hover:shadow-sm ${
                    alert.severity === 'high'
                      ? 'bg-[#FEF2F2]/90 border-[#FECACA] hover:bg-[#FEE2E2]'
                      : 'bg-[#FFFBEB]/90 border-[#FDE68A] hover:bg-[#FEF3C7]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className={`text-[10px] font-semibold uppercase tracking-wide shrink-0 ${alert.severity === 'high' ? 'text-[#B91C1C]' : 'text-[#B45309]'}`}>
                        {alert.category}
                      </span>
                      <span className="text-[12.5px] font-bold text-[#172033] truncate">{alert.title}</span>
                    </div>
                    <p className="text-[11.5px] text-[#475569] truncate mt-0.5">{alert.description}</p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#64748B] shrink-0" />
                </button>
              ))}
            </div>
          )}
        </section>
      </div>

      <ConsultationModal
        open={consultOpen}
        onClose={() => setConsultOpen(false)}
        patientId={consultTarget.patientId}
        appointmentId={consultTarget.appointmentId}
      />
    </div>
  );
};
