import NextImage from "next/image";

/** Une image de dossier, au format 3 × 4, dans public/jeu/projets/. */
export function ProjectPicture({ name, alt }: { name: string; alt: string }) {
  return (
    <NextImage
      src={`/jeu/projets/${name}`}
      alt={alt}
      width={300}
      height={400}
      unoptimized
      draggable={false}
    />
  );
}
