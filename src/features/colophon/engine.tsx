import { getTranslations } from "next-intl/server";
import packageJson from "../../../package.json";

const { dependencies: deps, devDependencies: devDeps } = packageJson;

/** Versions lues dans package.json à la construction : la page ne peut pas mentir. */
const ENGINE = [
  {
    key: "screen",
    tools: [
      { key: "next", name: "Next.js", version: deps.next },
      { key: "react", name: "React", version: deps.react },
      { key: "gsap", name: "GSAP", version: deps.gsap },
      { key: "three", name: "Three.js", version: deps.three },
      { key: "tailwind", name: "Tailwind CSS", version: devDeps.tailwindcss },
      { key: "tabler", name: "Tabler Icons", version: devDeps["@tabler/icons-webfont"] },
      { key: "fonts", name: "Fontsource", version: deps["@fontsource-variable/archivo"] },
      { key: "intl", name: "next-intl", version: deps["next-intl"] },
    ],
  },
  {
    key: "backstage",
    tools: [
      { key: "prisma", name: "Prisma", version: deps["@prisma/client"] },
      { key: "auth", name: "Better Auth", version: deps["better-auth"] },
      { key: "zod", name: "Zod", version: deps.zod },
      { key: "jspdf", name: "jsPDF", version: deps.jspdf },
    ],
  },
  {
    key: "proof",
    tools: [
      { key: "typescript", name: "TypeScript", version: devDeps.typescript },
      { key: "eslint", name: "ESLint", version: devDeps.eslint },
      { key: "vitest", name: "Vitest", version: devDeps.vitest },
      { key: "playwright", name: "Playwright", version: devDeps["@playwright/test"] },
      { key: "axe", name: "axe-core", version: devDeps["@axe-core/playwright"] },
    ],
  },
] as const;

/** L'équipement du site : chaque outil, sa version et ce qu'il fait ici. */
export async function Engine() {
  const t = await getTranslations("colophon.engine");

  return (
    <>
      {ENGINE.map((group) => (
        <div key={group.key}>
          <h3>{t(`groups.${group.key}`)}</h3>
          <ul className="moteur">
            {group.tools.map((tool) => (
              <li key={tool.key}>
                <b>{tool.name}</b>
                <code>{tool.version}</code>
                <span>{t(`roles.${tool.key}`)}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
      <p className="int-n">{t("note")}</p>
    </>
  );
}
