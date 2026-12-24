"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "./icon";
import { currentPost, POSTS, type PostKey } from "./nav";

type HudNavProps = {
  label: string;
  names: Record<PostKey, string>;
  /** Ce qui attend, par poste. */
  badges?: Partial<Record<PostKey, number>>;
};

/** Les cinq postes : en haut sur ordinateur, sous le pouce au téléphone. Touches 1 à 5. */
export function HudNav({ label, names, badges = {} }: HudNavProps) {
  const current = currentPost(usePathname());
  return (
    <nav className="menu-nav" aria-label={label}>
      <div className="vues">
        {POSTS.map((post, index) => (
          <Link
            key={post.key}
            href={post.href}
            data-post={index + 1}
            data-sound="page"
            aria-current={post.key === current ? "page" : undefined}
          >
            <kbd aria-hidden="true">{index + 1}</kbd>
            <Icon name={post.icon} />
            {names[post.key]}
            {badges[post.key] ? <b>{badges[post.key]}</b> : null}
            {post.key === current ? <i className="trait" aria-hidden="true" /> : null}
          </Link>
        ))}
      </div>
    </nav>
  );
}
