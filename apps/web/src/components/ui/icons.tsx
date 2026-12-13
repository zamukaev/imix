/**
 * The header's line icons. Drawn for iMIX on a 24px grid with a 1.5 stroke, so
 * they sit at the weight of the nav's small type rather than reading as a
 * borrowed icon set. Always decorative: the control around one carries the
 * accessible name.
 */

type IconProps = {
  className?: string;
};

const STROKE_PROPS = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.5,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

export function BagIcon({ className = 'size-5' }: IconProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={className} {...STROKE_PROPS}>
      <path d="M5.5 8.5h13l-.8 10.6a2 2 0 0 1-2 1.9H8.3a2 2 0 0 1-2-1.9z" />
      <path d="M9 10V7a3 3 0 0 1 6 0v3" />
    </svg>
  );
}

export function PersonIcon({ className = 'size-5' }: IconProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={className} {...STROKE_PROPS}>
      <circle cx="12" cy="8.5" r="3.5" />
      <path d="M5 20c.9-3.4 3.7-5.5 7-5.5s6.1 2.1 7 5.5" />
    </svg>
  );
}

export function GlobeIcon({ className = 'size-5' }: IconProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={className} {...STROKE_PROPS}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M3.5 12h17" />
      <path d="M12 3.5c2.3 2.4 3.4 5.2 3.4 8.5s-1.1 6.1-3.4 8.5c-2.3-2.4-3.4-5.2-3.4-8.5s1.1-6.1 3.4-8.5z" />
    </svg>
  );
}

/**
 * Shared by every icon control in the header: a 36px hit area around a 20px
 * glyph, pulled back by its own padding so the icons line up with the content
 * column, and a focus ring for the keyboard.
 */
export const ICON_CONTROL_CLASS =
  'text-ink-muted hover:text-ink relative -m-2 inline-flex items-center justify-center rounded-full p-2 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-(--surface-ink)/20';
