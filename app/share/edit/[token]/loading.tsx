export default function ShareEditLoading() {
  return (
    <div className="min-h-screen bg-[var(--bg-primary)] py-10 px-4 sm:px-6">
      <div className="max-w-3xl w-full mx-auto space-y-6 animate-pulse">
        <div className="border-b border-[var(--border-subtle)] pb-6 space-y-3">
          <div className="h-3 w-36 bg-[var(--muted)]" />
          <div className="h-9 w-2/3 bg-[var(--muted)]" />
          <div className="h-4 w-full max-w-lg bg-[var(--bg-secondary)]" />
        </div>
        <div className="border border-[var(--border)] bg-[var(--bg-elevated)] p-6 sm:p-8 space-y-6">
          <div className="h-6 w-48 bg-[var(--muted)]" />
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="h-11 bg-[var(--bg-secondary)]" />
            <div className="h-11 bg-[var(--bg-secondary)]" />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="h-11 bg-[var(--bg-secondary)]" />
            <div className="h-11 bg-[var(--bg-secondary)]" />
          </div>
        </div>
      </div>
    </div>
  );
}
