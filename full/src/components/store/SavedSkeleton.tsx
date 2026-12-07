/** Grey placeholders in the shape of the saved page while it loads. */
export function SavedSkeleton() {
  return (
    <div className="grid gap-6" aria-hidden="true">
      {[0, 1].map((k) => (
        <div key={k} className="wc-panel grid gap-4">
          <div className="wc-skel h-7 w-48" />
          <div className="wc-grid">{[0, 1, 2].map((i) => <div key={i} className="wc-skel aspect-[3/4]" />)}</div>
        </div>
      ))}
    </div>
  );
}
