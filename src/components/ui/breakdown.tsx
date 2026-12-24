import { RotateCcw } from "lucide-react";
import { buttonClasses } from "./button-classes";
import { Masthead } from "./masthead";
import { Stamp } from "./stamp";

export type BreakdownCopy = {
  masthead: string;
  stamp: string;
  title: string;
  text: string;
  retry: string;
  home: string;
};

type BreakdownProps = {
  copy: BreakdownCopy;
  homeHref: string;
  /** Rejoue ce qui a échoué, sans recharger tout le site. */
  onRetry: () => void;
};

/** Une panne : ce qui s'est passé, ce qui n'est pas perdu, et deux façons d'en sortir. */
export function Breakdown({ copy, homeHref, onRetry }: BreakdownProps) {
  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-10 px-4 pt-8 pb-24 sm:px-6 lg:px-20 lg:pt-12">
      <Masthead start={copy.masthead} />
      <div role="alert" className="flex flex-col items-start gap-6">
        <Stamp tone="error">{copy.stamp}</Stamp>
        <h1 className="max-w-[20ch] font-display text-section">{copy.title}</h1>
        <p className="max-w-[60ch] text-body text-ink-soft">{copy.text}</p>
        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={onRetry} className={buttonClasses()}>
            <RotateCcw size={20} strokeWidth={1.5} absoluteStrokeWidth aria-hidden />
            {copy.retry}
          </button>
          {/* Une vraie navigation : elle repart d'une page saine. */}
          <a href={homeHref} className={buttonClasses("secondary")}>
            {copy.home}
          </a>
        </div>
      </div>
    </div>
  );
}
