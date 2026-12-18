import type { QuizQuestion } from '../types';

export interface QuizRunState {
  list: QuizQuestion[];
  orders: number[][];
  i: number;
  score: number;
  pickedOption: number | null;
}

interface QuizCardProps {
  quiz: QuizRunState;
  onAnswer: (optIndex: number) => void;
  onNext: () => void;
  onRestart: () => void;
  onBackToExplore: () => void;
}

export function QuizCard({ quiz, onAnswer, onNext, onRestart, onBackToExplore }: QuizCardProps) {
  const done = quiz.i >= quiz.list.length;

  if (done) {
    const n = quiz.score;
    const stars = n >= 7 ? 3 : n >= 5 ? 2 : 1;
    const feedback =
      stars === 3
        ? 'Luar biasa! Kamu sudah paham hubungan bentang alam dan rantai ekonomi warga.'
        : stars === 2
          ? 'Bagus! Jelajahi lagi bagian yang belum yakin.'
          : 'Tidak apa-apa. Ayo jelajahi peta dan buku materi lagi, lalu coba sekali lagi.';

    return (
      <section
        id="card"
        aria-live="polite"
        className="box fixed bottom-[calc(88px+var(--safe-b))] left-1/2 z-4 max-h-[52vh] w-[min(620px,calc(100%-20px))] -translate-x-1/2 overflow-y-auto p-4 text-[#303841]"
      >
        <div className="text-center text-4xl tracking-[6px]">
          {'⭐'.repeat(stars)}
          {'☆'.repeat(3 - stars)}
        </div>
        <h2 className="my-2 text-center text-lg font-extrabold">
          Skor kamu: {n} dari {quiz.list.length}
        </h2>
        <p className="mb-3 text-center text-[14.5px] leading-relaxed">{feedback}</p>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <button type="button" onClick={onBackToExplore} className="btn ghost">
            🧭 Jelajah
          </button>
          <button type="button" onClick={onRestart} className="btn">
            🔁 Ulangi kuis
          </button>
        </div>
      </section>
    );
  }

  const q = quiz.list[quiz.i];
  const order = quiz.orders[quiz.i];
  const answered = quiz.pickedOption !== null;
  const ok = quiz.pickedOption === q.benar;

  return (
    <section
      id="card"
      aria-live="polite"
      className="box fixed bottom-[calc(88px+var(--safe-b))] left-1/2 z-4 max-h-[52vh] w-[min(620px,calc(100%-20px))] -translate-x-1/2 overflow-y-auto p-4 text-[#303841]"
    >
      <div className="flex justify-between text-xs font-extrabold text-[#56626e]">
        <span>🏆 Kuis • lihat tanda oranye di peta</span>
        <span>
          Soal {quiz.i + 1}/{quiz.list.length} • Benar {quiz.score}
        </span>
      </div>
      <h2 className="my-1.5 text-[17px] leading-snug font-extrabold">{q.t}</h2>
      <div className="mt-2 flex flex-col gap-2">
        {order.map((optIdx) => {
          const isCorrectOpt = optIdx === q.benar;
          const isPickedWrong = answered && quiz.pickedOption === optIdx && !ok;
          let cls = 'border-2 border-[#303841]/15 bg-[#f7f3eb] text-left rounded-[14px] px-3.5 py-2.5 font-bold text-[14px] min-h-[44px]';
          let prefix = '';
          if (answered && isCorrectOpt) {
            cls = 'border-2 border-[#2c5e61] bg-[#76abae]/30 text-left rounded-[14px] px-3.5 py-2.5 font-bold text-[14px] min-h-[44px]';
            prefix = '✅ ';
          } else if (isPickedWrong) {
            cls = 'border-2 border-[#ff5722] bg-[#ff5722]/15 text-left rounded-[14px] px-3.5 py-2.5 font-bold text-[14px] min-h-[44px]';
            prefix = '❌ ';
          }
          return (
            <button key={optIdx} type="button" disabled={answered} onClick={() => onAnswer(optIdx)} className={cls}>
              {prefix}
              {q.pilihan[optIdx]}
            </button>
          );
        })}
      </div>

      {answered && (
        <div className="mt-3">
          <p className="text-[14px] leading-relaxed">
            <b>{ok ? 'Benar!' : 'Belum tepat.'}</b> {q.alasan}
          </p>
          <div className="mt-2.5 flex justify-end">
            <button type="button" onClick={onNext} className="btn">
              {quiz.i === quiz.list.length - 1 ? 'Lihat skor' : 'Soal berikutnya ▶'}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
