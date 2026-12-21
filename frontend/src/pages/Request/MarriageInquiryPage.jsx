import styles from './MarriageInquiryPage.module.css';
import banner from '../../assets/marriage-inquiry-banner.jpg';

const STEPS = [
  { t: 'Initial Inquiry', d: 'Visit the OLAP Parish Office to inquire about available wedding schedules, requirements, and procedures.' },
  { t: 'Document Assessment', d: "Parish Staff will explain and assess the necessary documents based on the couple's circumstances." },
  { t: 'Schedule and Arrangements', d: 'Wedding schedules and other arrangements will be discussed and confirmed directly with the Parish Office.' },
  { t: 'Further Instructions', d: 'Staff will provide the next steps and additional requirements, if applicable.' },
];

export default function MarriageInquiry() {
  return (
    <main className={styles.page}>
      <img className={styles.banner} src={banner} alt="Couple at the altar of Our Lady of the Airways Parish" />

      <section className={styles.wrap}>
        <h1>Church Wedding / Marriage Inquiry</h1>
        <p className={styles.lead}><strong>Planning to get married at Our Lady of the Airways Parish?</strong></p>
        <p>We invite couples to personally visit the Parish Office for inquiries, document assessment, and wedding arrangements.</p>

        <h2>Personal Appearance Required</h2>
        <ol className={styles.steps}>
          {STEPS.map((s, i) => (
            <li key={s.t}>
              <b>{i + 1}</b>
              <div>
                <h3>{s.t}</h3>
                <p>{s.d}</p>
              </div>
            </li>
          ))}
        </ol>

        <aside className={styles.notice} role="note">
          <h2>Important Reminder</h2>
          <p>Online marriage booking is not available. Both parties must coordinate personally with the Parish Office because marriage requirements and documentation need proper assessment.</p>
        </aside>

        <h2>Visit the Parish Office</h2>
        <div className={styles.office}>
          <h3>Our Lady of the Airways Parish</h3>
          <dl>
            <div><dt>Address</dt><dd>Chapel Rd. cor. Aquino Ave., NAIA, Pasay City, Metro Manila</dd></div>
            <div><dt>Office Hours</dt><dd>Tuesday – Sunday<br />8:00 AM – 5:00 PM</dd></div>
            <div><dt>Telephone</dt><dd><a href="tel:+63288514371">(02) 8851-4371</a></dd></div>
            <div>
              <dt>Mobile Numbers</dt>
              <dd>
                <a href="tel:+639563647788">0956-3647788</a><br />
                <a href="tel:+639194639797">0919-4639797</a>
              </dd>
            </div>
          </dl>
          <p className={styles.walkin}><b>Walk-in Inquiries:</b> Walk-in inquiries are welcome during Parish Office hours. No prior appointment is required for initial inquiries.</p>
        </div>
      </section>
    </main>
  );
}