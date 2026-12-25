import { useId, type ComponentProps } from "react";
import { Icon } from "./icon";

type Common = {
  label: string;
  /** Le libellé reste lu par un lecteur d'écran, sans s'afficher. */
  hideLabel?: boolean;
  /** Mention « Facultatif », en face du libellé. */
  optional?: string;
  hint?: string;
};
type InputFieldProps = Common & { multiline?: false } & Omit<ComponentProps<"input">, "className">;
type TextareaFieldProps = Common & { multiline: true } & Omit<
    ComponentProps<"textarea">,
    "className"
  >;

/** Un champ de formulaire de La Boussole : étiquette mono, cadre bleu nuit, halo d'or. */
export function Field({
  label,
  hideLabel,
  optional,
  hint,
  multiline,
  ...props
}: InputFieldProps | TextareaFieldProps) {
  const id = useId();
  const hintId = `${id}-aide`;
  const a11y = { id, "aria-describedby": hint ? hintId : undefined };
  return (
    <div className="hc">
      <div className={hideLabel ? "sr-only" : "hc-l"}>
        <label htmlFor={id}>{label}</label>
        {optional ? <small className="hc-o">{optional}</small> : null}
      </div>
      {multiline ? (
        <textarea {...(props as ComponentProps<"textarea">)} {...a11y} />
      ) : (
        <input autoComplete="off" {...(props as ComponentProps<"input">)} {...a11y} />
      )}
      {hint ? (
        <p id={hintId} className="hc-a">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

type SelectFieldProps = Omit<ComponentProps<"select">, "id" | "className"> & {
  label: string;
  options: ReadonlyArray<{ value: string | number; label: string }>;
};

/**
 * Le libellé est relié par htmlFor et n'enveloppe pas la liste : sinon le texte des options
 * entrerait dans son nom.
 */
export function SelectField({ label, options, ...props }: SelectFieldProps) {
  const id = useId();
  return (
    <div className="hc">
      <div className="hc-l">
        <label htmlFor={id}>{label}</label>
      </div>
      <span className="menu-d">
        <select id={id} {...props}>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <Icon name="chevron-down" />
      </span>
    </div>
  );
}

type ChoiceFieldProps = {
  label: string;
  name: string;
  defaultValue: string | number;
  options: ReadonlyArray<{ value: string | number; label: string }>;
};

/** Deux à quatre choix courts, côte à côte : le bouton à crans de La Boussole. */
export function ChoiceField({ label, name, defaultValue, options }: ChoiceFieldProps) {
  const id = useId();
  return (
    <div className="hc">
      <span id={id}>{label}</span>
      <div
        className="seg"
        role="radiogroup"
        aria-labelledby={id}
        style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
      >
        {options.map((option) => (
          <label key={option.value}>
            <input
              type="radio"
              name={name}
              value={option.value}
              defaultChecked={option.value === defaultValue}
            />
            <span>{option.label}</span>
          </label>
        ))}
      </div>
    </div>
  );
}
