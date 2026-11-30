interface NavItem {
  key: string;
  label: string;
}

const NAV_ITEMS: NavItem[] = [
  { key: '1', label: 'HOME' },
  { key: '2', label: 'SEARCH' },
  { key: '3', label: 'MOOD' },
  { key: '4', label: 'LIBRARY' },
];

interface MenuProps {
  activeItem?: string;
  onFocusSearch?: () => void;
  onFocusMood?: () => void;
}

export function Menu({
  activeItem = 'HOME',
  onFocusSearch,
  onFocusMood,
}: MenuProps) {
  const handleSelect = (label: string) => {
    if (label === 'SEARCH') {
      onFocusSearch?.();
    } else if (label === 'MOOD') {
      onFocusMood?.();
    }
  };

  return (
    <nav
      aria-label="Primary"
      className="shrink-0 flex flex-row md:flex-col md:justify-between border-b md:border-b-0 md:border-r border-crt-dim/70 md:w-52 px-2 py-1.5 md:p-3 gap-1 overflow-x-auto"
    >
      <ul className="flex flex-row md:flex-col gap-1 md:gap-1.5 w-full">
        {NAV_ITEMS.map((item) => {
          const isActive = item.label === activeItem;
          return (
            <li key={item.key} className="shrink-0">
              <button
                type="button"
                onClick={() => handleSelect(item.label)}
                aria-current={isActive ? 'page' : undefined}
                className={`w-full text-left px-2 py-1 text-xs sm:text-sm uppercase tracking-wider transition-colors cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'text-crt-amber crt-glow-amber hover:bg-crt-green hover:text-crt-bg hover:shadow-none'
                    : 'text-crt-green crt-glow hover:bg-crt-green hover:text-crt-bg'
                }`}
              >
                <span className="inline-block w-3">{isActive ? '>' : ' '}</span>
                [{item.key}] {item.label}
              </button>
            </li>
          );
        })}
      </ul>

      <div className="hidden md:flex flex-col gap-1 border-t border-crt-dim/40 pt-3 text-[11px] uppercase tracking-wider text-crt-dim">
        <div>SYNC_LYRICS: [STANDBY]</div>
        <div>A-B_LOOP: [--:--]</div>
        <div>TEMPO: [1.00X]</div>
      </div>
    </nav>
  );
}
