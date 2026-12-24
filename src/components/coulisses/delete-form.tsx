/** Bouton texte des Coulisses : 44 px de haut, police d'affichage. */
export const LINK_BUTTON =
  "inline-flex min-h-11 cursor-pointer items-center gap-2 text-[0.9375rem] font-semibold";

type DeleteFormProps = {
  id: string;
  label: string;
  confirm: string;
  hint?: string;
  action: (formData: FormData) => Promise<void>;
};

/** Un bouton de suppression qui demande confirmation, même sans JavaScript. */
export function DeleteForm({ id, label, confirm, hint, action }: DeleteFormProps) {
  return (
    <details className="group">
      <summary className={`${LINK_BUTTON} text-ink-soft hover:text-error`}>{label}</summary>
      <form action={action} className="flex flex-col items-start gap-2 pt-2">
        <input type="hidden" name="id" value={id} />
        {hint ? <p className="text-sm text-ink-soft">{hint}</p> : null}
        <button
          type="submit"
          className="btn bg-error text-on-fill hover:bg-error hover:brightness-110"
        >
          {confirm}
        </button>
      </form>
    </details>
  );
}
