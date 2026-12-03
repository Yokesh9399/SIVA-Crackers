/**
 * Full-height spinner shown while a page (or its data) is loading. It fills the screen so the footer stays below
 * the fold and does not jump when the content arrives (Phase 7: layout shift).
 */
export default function PageLoader() {
  return (
    <div className="flex min-h-screen items-center justify-center" role="status" aria-label="Loading">
      <span className="size-10 animate-spin rounded-full border-4 border-gold-400 border-t-transparent" />
    </div>
  );
}
