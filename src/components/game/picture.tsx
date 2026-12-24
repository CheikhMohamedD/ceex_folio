import NextImage from "next/image";

type PictureProps = {
  src: string;
  alt: string;
  size: number;
  /** Visible dès l'ouverture : à charger tout de suite. */
  eager?: boolean;
};

/** Une image du jeu, déjà allégée en WebP : servie telle quelle, sans optimiseur. */
export function Picture({ src, alt, size, eager = false }: PictureProps) {
  return (
    <NextImage
      src={src}
      alt={alt}
      width={size}
      height={size}
      unoptimized
      draggable={false}
      loading={eager ? "eager" : "lazy"}
    />
  );
}
