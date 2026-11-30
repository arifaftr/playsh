interface CrtOverlayProps {
  enabled?: boolean;
}

export function CrtOverlay({ enabled = true }: CrtOverlayProps) {
  if (!enabled) {
    return null;
  }

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50 crt-flicker"
    >
      <div className="absolute inset-0 crt-scanlines" />
      <div className="absolute inset-0 crt-vignette" />
    </div>
  );
}

