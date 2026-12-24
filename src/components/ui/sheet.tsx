import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

type SheetProps = ComponentProps<"div"> & {
  as?: "div" | "section" | "article" | "aside";
};

/** Panneau : la surface de base du jeu, deux coins coupés en biais. */
export function Sheet({ as: Tag = "div", className, ...props }: SheetProps) {
  return <Tag className={cn("bg-sheet cut", className)} {...props} />;
}
