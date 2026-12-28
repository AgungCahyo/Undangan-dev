export default function ShareEditLoading() {
  return (
    <div className="kn-workspace min-h-screen py-8 sm:py-10 px-4 sm:px-6">
      <div className="max-w-3xl w-full mx-auto space-y-5 animate-pulse">
        <div className="ws-card p-6 flex items-center justify-between gap-4">
          <div className="space-y-2.5 flex-1">
            <div className="h-3.5 w-36 rounded-md bg-[var(--ws-soft)]" />
            <div className="h-7 w-2/3 rounded-lg bg-[var(--ws-soft)]" />
            <div className="h-4 w-full max-w-md rounded-md bg-[var(--ws-border-subtle)]" />
          </div>
          <div className="hidden sm:block w-20 h-24 rounded-[12px] bg-[var(--ws-soft)] shrink-0" />
        </div>
        <div className="ws-card p-6 sm:p-7 space-y-5">
          <div className="h-5 w-44 rounded-md bg-[var(--ws-soft)]" />
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="h-11 rounded-[11px] bg-[var(--ws-canvas)]" />
            <div className="h-11 rounded-[11px] bg-[var(--ws-canvas)]" />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="h-11 rounded-[11px] bg-[var(--ws-canvas)]" />
            <div className="h-11 rounded-[11px] bg-[var(--ws-canvas)]" />
          </div>
        </div>
      </div>
    </div>
  );
}
