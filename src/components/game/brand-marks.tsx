/** Lucide n'a plus d'icônes de marques : deux repères simples, au trait, pour les liens. */
export function GithubMark() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <circle cx="6" cy="5" r="2.5" />
      <circle cx="6" cy="19" r="2.5" />
      <circle cx="18" cy="7" r="2.5" />
      <path d="M6 7.5v9M18 9.5c0 4-6 3-10.5 7.5" strokeLinecap="round" />
    </svg>
  );
}

export function LinkedinMark() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <rect x="3" y="3" width="18" height="18" />
      <path d="M8 10.5V17M8 7v.2M12 17v-6.500M12 13.500c0-4 5-4 5 0V17" strokeLinecap="round" />
    </svg>
  );
}
