import { PRESS_MENTIONS } from '../data/landingContent';

export function PressStrip() {
  return (
    <div className="border-y border-[var(--line)]">
      <div className="mx-auto flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-x-8 gap-y-4 px-5 py-5 text-[var(--mute)] sm:px-8">
        <span className="shrink-0 text-[11px] font-semibold tracking-[0.1em] uppercase">
          Pernah dibahas di
        </span>
        {PRESS_MENTIONS.map((item) => (
          <span
            key={item.name}
            className={`text-base leading-none text-[var(--ink)]/75 sm:text-xl ${item.styleClass}`}
          >
            {item.name}
          </span>
        ))}
      </div>
    </div>
  );
}
