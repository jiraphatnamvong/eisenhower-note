/** Four plates in matrix order — the product's shape as its mark. */
export function BrandMark() {
  return (
    <svg
      viewBox="0 0 20 20"
      className="size-6 shrink-0"
      aria-hidden
      focusable="false"
    >
      <rect x="0" y="0" width="9" height="9" rx="1" fill="var(--q1)" />
      <rect x="11" y="0" width="9" height="9" rx="1" fill="var(--q2)" />
      <rect x="0" y="11" width="9" height="9" rx="1" fill="var(--q3)" />
      <rect x="11" y="11" width="9" height="9" rx="1" fill="var(--q4)" />
    </svg>
  );
}
