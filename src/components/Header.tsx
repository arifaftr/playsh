export function Header() {
  return (
    <header className="shrink-0 flex items-center justify-between gap-2 border-b border-crt-dim/70 px-3 py-2 text-xs sm:text-sm uppercase tracking-wider">
      <div className="flex items-center gap-1.5 font-bold crt-glow">
        <span>SIDE_B v0.1</span>
        <span aria-hidden="true" className="crt-cursor">
          █
        </span>
      </div>
      <div className="text-crt-dim flex items-center gap-2 shrink-0">
        <span>[ SIGNAL: OK ]</span>
        <span className="hidden sm:inline">[ 22:41 ]</span>
      </div>
    </header>
  );
}

