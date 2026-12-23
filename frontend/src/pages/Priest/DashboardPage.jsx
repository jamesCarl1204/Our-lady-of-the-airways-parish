import { useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { useApi } from '../Staff/data/useApi.js';
import { fmtDate, fmtDateTime, peso } from '../Staff/data/mock.js';
import ReviewModal from './components/ReviewModal.jsx';
import ParishCalendar from './components/ParishCalendar.jsx';
import { typeLabel, titleCase, KIND_LABEL, isOverdue, waitingDays } from './data/priest.js';
import styles from './styles/Priest.module.css';
import RevenueChart from '../../components/RevenueChart/RevenueChart.jsx';
import CountUp from '../../components/CountUp.jsx';

const QUICK = [
  { to: '/priest/approvals', icon: 'fa-solid fa-circle-check', label: 'Approve Requests' },
  { to: '/priest/requests', icon: 'fa-regular fa-calendar-days', label: 'View Bookings' },
  { to: '/priest/reports', icon: 'fa-solid fa-chart-column', label: 'View Reports' },
];

function Trend({ change }) {
  if (change == null) return null;
  const up = change >= 0;
  return <span className={`${styles.trend} ${up ? styles.up : styles.down}`}>{up ? '▲' : '▼'} {Math.abs(change)}% vs last month</span>;
}

export default function PriestDashboardPage() {
  const { user, refreshCount } = useOutletContext();
  const { data, error, loading, reload } = useApi('/api/priest/dashboard');
  const [reviewing, setReviewing] = useState(null); // { item, mode }

  const done = () => { reload(); refreshCount(); };
  const s = data?.stats;
  const stats = [
    { label: 'Pending Approvals', value: s?.pending, icon: 'fa-solid fa-file-signature', to: '/priest/approvals', cta: 'View details' },
    { label: 'Approved Requests', value: s?.approved, icon: 'fa-solid fa-check', to: '/priest/requests?priest=approved', cta: 'View details', change: s?.approvedChange },
    { label: 'Upcoming Bookings', value: s?.upcoming, icon: 'fa-regular fa-calendar-days', to: '#calendar', cta: 'View calendar' },
    { label: 'Revenue This Month', value: s ? peso(s.revenue.current) : null, icon: 'fa-solid fa-peso-sign', to: '/priest/reports', cta: 'View reports', change: s?.revenue.change },
  ];
  const pending = data?.pending || [];
  const schedule = data?.schedule || [];
  const activities = data?.activities || [];

  return (
    <>
      <section className={styles.welcome}>
        <div className={styles.hello}>
          <span className={styles.cross}><i className="fa-solid fa-cross" /></span>
          <div>
            <h1>Welcome, {user?.full_name ? titleCase(user.full_name) : 'Father'}!</h1>
            <p>Parish Priest Dashboard</p>
          </div>
        </div>
        <blockquote className={styles.quote}>“With God, all things are possible.”</blockquote>
      </section>

      {error && <p className={styles.alert}>{error}</p>}

      <div className={styles.board}>
        {/* LEFT: summary cards */}
        <div className={styles.statsCol}>
          {stats.map((st) => (
            <div key={st.label} className={styles.stat}>
              <span className={styles.statIcon}><i className={st.icon} /></span>
              <small>{st.label}</small>
              <b>{loading ? '—' : <CountUp value={st.value ?? 0} />}</b>
              <Trend change={st.change} />
              <Link to={st.to} className={styles.statLink}>{st.cta} <i className="fa-solid fa-arrow-right" /></Link>
            </div>
          ))}
        </div>

        {/* CENTER: revenue, requests, activities */}
        <div className={styles.mainCol}>
          <RevenueChart trend={data?.revenueTrend} change={s?.revenue.change} loading={loading} />

          <section className={styles.panel}>
            <div className={styles.panelHead}>
              <h2><i className="fa-solid fa-bell" /> Requests for Review</h2>
              <Link to="/priest/approvals">View all <i className="fa-solid fa-arrow-right" /></Link>
            </div>
            {loading ? <p className={styles.empty}>Loading...</p> : pending.length === 0 ? (
              <p className={styles.empty}>Nothing is waiting for your approval.</p>
            ) : (
              <div className={styles.tableWrap}>
                <table className={styles.table}>
                  <thead><tr><th>Reference No.</th><th>Request Type</th><th>Requester</th><th>Request Date</th><th>Action</th></tr></thead>
                  <tbody>
                    {pending.map((r) => {
                      const late = isOverdue(r);
                      return (
                        <tr key={`${r.kind}${r.id}`} className={late ? styles.overdueRow : undefined}>
                          <td><b>{r.reference_no}</b></td>
                          <td>{typeLabel(r)}</td>
                          <td>{r.requester}</td>
                          <td>{fmtDate(r.submitted_at)}{late && <b> · {waitingDays(r)} days</b>}</td>
                          <td>
                            <div className={styles.rowActions}>
                              <button type="button" className={styles.review} onClick={() => setReviewing({ item: r, mode: 'view' })}>Review</button>
                              <button type="button" className={styles.approve} onClick={() => setReviewing({ item: r, mode: 'approve' })}>Approve</button>
                              <button type="button" className={styles.reject} onClick={() => setReviewing({ item: r, mode: 'reject' })}>Reject</button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className={styles.panel}>
            <div className={styles.panelHead}>
              <h2><i className="fa-solid fa-clock-rotate-left" /> Recent Activities</h2>
              <Link to="/priest/requests">View all <i className="fa-solid fa-arrow-right" /></Link>
            </div>
            {loading ? <p className={styles.empty}>Loading...</p> : activities.length === 0 ? (
              <p className={styles.empty}>No activity yet.</p>
            ) : (
              <ul className={styles.activity}>
                {activities.map((a) => (
                  <li key={a.id}>
                    <time>{fmtDateTime(a.at)}</time>
                    <span>
                      {a.note} {a.reference_no && <b>({a.reference_no})</b>}
                      <small>{a.role === 'priest' ? titleCase(a.actor) : a.actor}</small>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {/* RIGHT: calendar, schedules, quick actions */}
        <div className={styles.sideCol}>
          <section id="calendar" className={styles.panel}>
            <div className={styles.panelHead}><h2><i className="fa-regular fa-calendar" /> Parish Calendar</h2></div>
            <ParishCalendar />
          </section>

          <section className={styles.panel}>
            <div className={styles.panelHead}><h2><i className="fa-regular fa-clock" /> Upcoming Schedules</h2><span className={styles.legendNote}>Next 7 days</span></div>
            {loading ? <p className={styles.empty}>Loading...</p> : schedule.length === 0 ? (
              <p className={styles.empty}>No baptisms or weddings in the next 7 days.</p>
            ) : (
              <ul className={styles.activity}>
                {schedule.map((e) => (
                  <li key={`${e.kind}${e.id}`}>
                    <time>{fmtDate(e.date)} · {e.time || '—'}</time>
                    <span>
                      <b>{KIND_LABEL[e.kind]}</b> · {e.title}
                      <small>{e.reference_no} · {e.status === 'pending' ? 'Not yet confirmed' : 'Confirmed'}</small>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className={styles.panel}>
            <div className={styles.panelHead}><h2><i className="fa-solid fa-bolt" /> Quick Actions</h2></div>
            <div className={styles.quick}>
              {QUICK.map((q) => <Link key={q.label} to={q.to} className={styles.quickTile}><i className={q.icon} /> {q.label}</Link>)}
            </div>
          </section>
        </div>
      </div>

      {reviewing && <ReviewModal key={`${reviewing.item.kind}${reviewing.item.id}`} item={reviewing.item} initialMode={reviewing.mode}
        onClose={() => setReviewing(null)} onDone={done} />}
    </>
  );
}