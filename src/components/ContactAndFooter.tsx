import { type FormEvent, useState } from 'react';
import { ArrowUp, Check, Send } from 'lucide-react';
import { PROFILE } from '../data/landingContent';

const TOPICS = [
  'Pengembangan Media Ajar',
  'Lokakarya Guru & Sekolah',
  'Eksperimen Web Interaktif',
  'Undangan Diskusi / Sapaan',
] as const;

export function ContactAndFooter() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState<string>(TOPICS[0]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = (ev: FormEvent) => {
    ev.preventDefault();
    if (!name.trim()) {
      setError('Tuliskan nama panggilan atau nama lengkap Anda.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Masukkan alamat email yang valid agar bisa dibalas.');
      return;
    }
    if (message.trim().length < 10) {
      setError('Tuliskan pesan singkat minimal 10 karakter.');
      return;
    }
    setError('');
    setSent(true);
  };

  return (
    <>
      <section
        id="kontak"
        className="border-t border-[var(--line)] bg-[var(--surface)]/75"
      >
        <div className="mx-auto grid w-full max-w-[1440px] grid-cols-1 gap-12 px-5 py-16 sm:px-8 sm:py-24 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="mb-2 text-xs font-semibold tracking-wide text-[var(--accent-ink)]">
              Kolaborasi &amp; Kontak
            </p>
            <h2 className="text-balance font-display text-3xl font-extrabold tracking-tight text-[var(--ink)] sm:text-4xl">
              Mari rancang pengalaman belajar yang menyenangkan bersama
            </h2>
            <p className="mt-4 text-[15px] leading-relaxed text-[var(--mute)]">
              Terbuka untuk kolaborasi pembuatan media ajar digital, pengisian sesi berbagi di
              komunitas guru, maupun sekadar bertukar ide seputar desain interaksi web.
            </p>

            <div className="mt-8 space-y-3 border-t border-[var(--line)] pt-6 text-sm">
              <div className="flex items-center justify-between gap-4">
                <span className="text-[var(--mute)]">Surel langsung</span>
                <a
                  href={`mailto:${PROFILE.email}`}
                  className="font-mono-num font-medium text-[var(--ink)] underline decoration-[var(--line)] underline-offset-4 hover:decoration-[var(--ink)]"
                >
                  {PROFILE.email}
                </a>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-[var(--mute)]">Domisili kerja</span>
                <span className="font-medium text-[var(--ink)]">
                  {PROFILE.location} · Daring &amp; Tatap Muka
                </span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            {sent ? (
              <div className="rounded-2xl border border-[var(--line)] bg-[var(--field)] p-8">
                <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-full bg-[var(--disc)] text-[#303841]">
                  <Check className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="font-display text-2xl font-bold tracking-tight text-[var(--ink)]">
                  Pesan Anda sudah dicatat, {name.trim()}
                </h3>
                <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-[var(--mute)]">
                  Terima kasih sudah menyapa soal{' '}
                  <strong className="font-semibold text-[var(--ink)]">{topic}</strong>. Ringkasan
                  pesan untuk <span className="font-mono-num">{email.trim()}</span> siap ditindaklanjuti.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSent(false);
                    setName('');
                    setEmail('');
                    setMessage('');
                  }}
                  className="mt-6 inline-flex h-11 shrink-0 cursor-pointer items-center whitespace-nowrap rounded-full border border-[var(--line)] bg-[var(--surface)] px-5 text-xs font-semibold text-[var(--ink)] transition-colors hover:border-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--disc)]"
                >
                  Kirim Pesan Lain
                </button>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit}
                noValidate
                className="rounded-2xl border border-[var(--line)] bg-[var(--field)] p-6 sm:p-8"
              >
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="contact-name"
                      className="mb-2 block text-xs font-semibold text-[var(--ink)]"
                    >
                      Nama Lengkap
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        if (error) setError('');
                      }}
                      placeholder="Contoh: Rina Kartika"
                      className="h-11 w-full rounded-xl border border-[var(--line)] bg-[var(--page)] px-4 text-sm text-[var(--ink)] outline-none transition-colors focus:border-[var(--ink)]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="contact-email"
                      className="mb-2 block text-xs font-semibold text-[var(--ink)]"
                    >
                      Alamat Email
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (error) setError('');
                      }}
                      placeholder="nama@sekolah.sch.id"
                      className="h-11 w-full rounded-xl border border-[var(--line)] bg-[var(--page)] px-4 text-sm text-[var(--ink)] outline-none transition-colors focus:border-[var(--ink)]"
                    />
                  </div>
                </div>

                <div className="mt-5">
                  <label
                    htmlFor="contact-topic"
                    className="mb-2 block text-xs font-semibold text-[var(--ink)]"
                  >
                    Topik Diskusi
                  </label>
                  <select
                    id="contact-topic"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    className="h-11 w-full rounded-xl border border-[var(--line)] bg-[var(--page)] px-4 text-sm text-[var(--ink)] outline-none transition-colors focus:border-[var(--ink)]"
                  >
                    {TOPICS.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="mt-5">
                  <label
                    htmlFor="contact-msg"
                    className="mb-2 block text-xs font-semibold text-[var(--ink)]"
                  >
                    Pesan Singkat
                  </label>
                  <textarea
                    id="contact-msg"
                    rows={4}
                    value={message}
                    onChange={(e) => {
                      setMessage(e.target.value);
                      if (error) setError('');
                    }}
                    placeholder="Ceritakan materi kelas, target audiens, atau ide eksperimen yang ingin dibuat..."
                    className="w-full rounded-xl border border-[var(--line)] bg-[var(--page)] p-4 text-sm leading-relaxed text-[var(--ink)] outline-none transition-colors focus:border-[var(--ink)]"
                  />
                </div>

                {error && (
                  <p className="mt-3 text-xs font-medium text-rose-600 dark:text-rose-400">
                    {error}
                  </p>
                )}

                <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
                  <span className="text-xs text-[var(--mute)]">
                    Balasan biasanya dikirim dalam 1–2 hari kerja.
                  </span>
                  <button
                    type="submit"
                    className="inline-flex h-11 shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-full bg-[var(--accent)] px-6 text-xs font-semibold tracking-wide text-white transition-transform duration-150 hover:brightness-95 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
                  >
                    <span>Kirim Pesan</span>
                    <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </section>

      <footer className="border-t border-[var(--line)] bg-[var(--page)]">
        <div className="mx-auto flex w-full max-w-[1440px] flex-col items-start justify-between gap-4 px-5 py-7 text-xs text-[var(--mute)] sm:flex-row sm:items-center sm:px-8">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="font-display font-bold text-[var(--ink)]">{PROFILE.fullName}</span>
            <span aria-hidden="true">·</span>
            <span>{PROFILE.role}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-num">2026</span>
          </div>

          <div className="flex items-center gap-6">
            <a href="#karya" className="hover:text-[var(--ink)]">
              Karya
            </a>
            <a href="#tentang" className="hover:text-[var(--ink)]">
              Tentang
            </a>
            <a href="#catatan" className="hover:text-[var(--ink)]">
              Catatan
            </a>
            <a
              href="#hero"
              className="inline-flex items-center gap-1 font-semibold text-[var(--ink)] hover:underline"
            >
              <span>Ke Atas</span>
              <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>
      </footer>
    </>
  );
}
