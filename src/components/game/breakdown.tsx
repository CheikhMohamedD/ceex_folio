import { Icon } from "./icon";
import { Scene } from "./scene";

export type BreakdownCopy = {
  speaker: string;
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

/** Une panne : ce qui s'est passé, et deux façons d'en sortir. */
export function Breakdown({ copy, homeHref, onRetry }: BreakdownProps) {
  return (
    <Scene alert who="fog" speaker={copy.speaker} title={copy.title} text={<p>{copy.text}</p>}>
      <button type="button" className="btn or" onClick={onRetry}>
        <Icon name="refresh" />
        {copy.retry}
      </button>
      {/* Une vraie navigation : elle repart d'une page saine. */}
      <a href={homeHref} className="btn">
        <Icon name="compass" />
        {copy.home}
      </a>
    </Scene>
  );
}
