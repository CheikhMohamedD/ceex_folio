import type { MDXComponents } from "mdx/types";
import type { ComponentProps } from "react";

/** Dans un article, un titre devient l'onglet de carton de son dossier (classe .lire, jeu-pages.css). */
const components: MDXComponents = {
  h2: ({ children, ...props }: ComponentProps<"h2">) => (
    <div className="lire-o">
      <h2 className="gr-o" {...props}>
        {children}
      </h2>
    </div>
  ),
};

export function useMDXComponents(): MDXComponents {
  return components;
}
