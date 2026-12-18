import { ACTIVITIES, LANDFORMS, TOUR } from '../data/curriculum';

interface TourCardProps {
  stepIndex: number;
  onStepChange: (index: number) => void;
  onFinishToQuiz: () => void;
  onSpeak: (text: string) => void;
}

export function TourCard({ stepIndex, onStepChange, onFinishToQuiz, onSpeak }: TourCardProps) {
  const s = TOUR[stepIndex];
  const a = s.id ? ACTIVITIES.find((x) => x.id === s.id) : undefined;
  const l = s.id && !a ? LANDFORMS.find((x) => x.id === s.id) : undefined;
  const it = a || l;
  const pct = ((stepIndex + 1) / TOUR.length) * 100;

  return (
    <section
      id="card"
      aria-live="polite"
      className="box fixed bottom-[calc(88px+var(--safe-b))] left-1/2 z-4 max-h-[52vh] w-[min(620px,calc(100%-20px))] -translate-x-1/2 overflow-y-auto p-4 text-[#303841]"
    >
      <div className="flex justify-between text-xs font-extrabold text-[#56626e]">
        <span>🎓 Belajar Terpandu {s.bab ? `• ${s.bab}` : ''}</span>
        <span>
          {stepIndex + 1} / {TOUR.length}
        </span>
      </div>
      <div className="my-1.5 h-[7px] overflow-hidden rounded-full bg-[#303841]/15">
        <i className="block h-full bg-[#ff5722] transition-all duration-300" style={{ width: `${pct}%` }} />
      </div>
      <h2 className="my-1 text-[17px] leading-snug font-extrabold">{s.judul}</h2>
      <p className="mb-2 text-[14.5px] leading-relaxed">{s.teks}</p>
      {it && (
        <div className="space-y-1.5 rounded-xl bg-[#f7f3eb] p-2.5 text-[13.5px]">
          <p>
            <b>
              {it.ikon} {it.nama}:
            </b>{' '}
            {it.info}
          </p>
          <p>
            <b>Mengapa di sini?</b> {it.hubungan}
          </p>
        </div>
      )}
      <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
        <button
          type="button"
          onClick={() => onSpeak(`${s.judul}. ${s.teks} ${it ? `${it.info} ${it.hubungan}` : ''}`)}
          className="btn ghost"
          aria-label="Bacakan materi"
        >
          🔊
        </button>
        <button
          type="button"
          disabled={stepIndex === 0}
          onClick={() => onStepChange(stepIndex - 1)}
          className="btn ghost"
        >
          ◀ Kembali
        </button>
        <button
          type="button"
          onClick={() => (stepIndex === TOUR.length - 1 ? onFinishToQuiz() : onStepChange(stepIndex + 1))}
          className="btn"
        >
          {stepIndex === TOUR.length - 1 ? '🏆 Coba Kuis' : 'Lanjut ▶'}
        </button>
      </div>
    </section>
  );
}
