'use client';

import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { FIELD_CLASS } from '@/components/ui/form-field';

export type SelectOption = {
  value: string;
  label: string;
  /** A `#rrggbb` finish, drawn as a dot beside the label. */
  swatch?: string;
  /** Heading this option sits under. Options of one group must be adjacent. */
  group?: string;
};

type SelectSize = 'field' | 'compact' | 'bare';

type SelectProps = {
  value: string;
  options: readonly SelectOption[];
  onChange: (value: string) => void;
  disabled?: boolean;
  /**
   * `field` is a full-width form control; `compact` is the small inline one a
   * quantity picker wants, sized by its content; `bare` has no box at all, for
   * a control that sits among the header's icons and opens to the left.
   */
  size?: SelectSize;
  /**
   * What the closed control shows in place of the selected option's label —
   * for a trigger too small for the label the list needs. The control's
   * accessible name then has to come from `aria-label`.
   */
  display?: ReactNode;
  // The rest is what `Field` hands its control, plus a label for a select that
  // stands alone without one.
  id?: string;
  name?: string;
  'aria-invalid'?: boolean;
  'aria-describedby'?: string | undefined;
  'aria-label'?: string;
};

const TRIGGER_CLASS: Record<SelectSize, string> = {
  field: `${FIELD_CLASS} flex items-center gap-2 text-left`,
  compact:
    'border-line focus-visible:border-ink focus-visible:ring-ink/15 flex items-center gap-1.5 rounded-lg border bg-transparent py-1 pr-1.5 pl-2.5 text-left text-sm outline-none transition-colors focus-visible:ring-4',
  bare: 'text-ink-muted hover:text-ink -my-2 flex items-center gap-1 rounded-full py-2 pr-1 pl-2 text-sm font-medium whitespace-nowrap outline-none transition-colors focus-visible:ring-2 focus-visible:ring-(--surface-ink)/20',
};

const LIST_POSITION: Record<SelectSize, string> = {
  field: 'inset-x-0',
  compact: 'left-0 min-w-full',
  bare: 'right-0 min-w-max',
};

/** Index of no option — the list is closed or nothing is highlighted. */
const NONE = -1;

/** How long a typed prefix keeps growing before a new search starts. */
const TYPEAHEAD_RESET_MS = 500;

/**
 * A select that looks like the shop rather than like the operating system.
 *
 * The native `<select>` opens a menu each browser and platform draws its own
 * way, and it cannot show a colour swatch beside a finish. This is the WAI-ARIA
 * "select-only combobox": a button carrying `role="combobox"` that owns a
 * listbox, with the keyboard model a native select has — arrows, Home/End,
 * Enter/Space, Escape and type-ahead — so nothing is lost by replacing it.
 *
 * It takes `Field`'s render props as they are, so the label, the hint and the
 * error stay wired the same way as every other control. Given a `name`, it
 * also carries a hidden input, so an uncontrolled form reading `FormData`
 * receives the value exactly as it would from a native select.
 */
export function Select({
  id,
  name,
  value,
  options,
  onChange,
  disabled = false,
  size = 'field',
  display,
  'aria-invalid': invalid,
  'aria-describedby': describedBy,
  'aria-label': ariaLabel,
}: SelectProps) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(NONE);
  const rootRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const typeahead = useRef({ text: '', at: 0 });
  const listId = useId();
  const fallbackId = useId();
  const triggerId = id ?? fallbackId;

  const selectedIndex = options.findIndex((option) => option.value === value);
  const selected = options[selectedIndex];
  const optionId = (index: number) => `${listId}-option-${index}`;

  // Closes on a click anywhere else, the way a native menu does.
  useEffect(() => {
    if (!open) {
      return undefined;
    }

    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    document.addEventListener('pointerdown', onPointerDown);

    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open]);

  // Keeps the highlighted option in view while the arrows walk a long list.
  useEffect(() => {
    if (open && active !== NONE) {
      listRef.current
        ?.querySelector(`#${CSS.escape(optionId(active))}`)
        ?.scrollIntoView({ block: 'nearest' });
    }
    // `optionId` is derived from `listId`, which never changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, active]);

  const openAt = (index: number) => {
    setActive(index);
    setOpen(true);
  };

  const choose = (index: number) => {
    const option = options[index];

    if (option) {
      onChange(option.value);
    }

    setOpen(false);
  };

  const findByPrefix = (key: string): number => {
    const now = Date.now();
    const text =
      now - typeahead.current.at > TYPEAHEAD_RESET_MS
        ? key
        : typeahead.current.text + key;

    typeahead.current = { text, at: now };

    const needle = text.toLowerCase();

    return options.findIndex((option) => option.label.toLowerCase().startsWith(needle));
  };

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const last = options.length - 1;
    const from = open ? active : selectedIndex;

    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        openAt(open ? Math.min(from + 1, last) : Math.max(selectedIndex, 0));
        return;
      case 'ArrowUp':
        event.preventDefault();
        openAt(open ? Math.max(from - 1, 0) : Math.max(selectedIndex, 0));
        return;
      case 'Home':
        event.preventDefault();
        openAt(0);
        return;
      case 'End':
        event.preventDefault();
        openAt(last);
        return;
      case 'Enter':
      case ' ':
        event.preventDefault();

        if (open) {
          choose(active);
        } else {
          openAt(Math.max(selectedIndex, 0));
        }

        return;
      case 'Escape':
        if (open) {
          event.preventDefault();
          setOpen(false);
        }

        return;
      case 'Tab':
        setOpen(false);
        return;
      default:
        if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
          const match = findByPrefix(event.key);

          if (match !== NONE) {
            openAt(match);
          }
        }
    }
  };

  const renderOption = (option: SelectOption, index: number) => {
    const isSelected = index === selectedIndex;

    return (
      <li
        key={option.value}
        id={optionId(index)}
        role="option"
        aria-selected={isSelected}
        // Keeps focus on the button, so the keyboard model survives a click.
        onMouseDown={(event) => event.preventDefault()}
        onMouseEnter={() => setActive(index)}
        onClick={() => choose(index)}
        className={`flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm ${
          index === active ? 'bg-surface-alt' : ''
        }`}
      >
        {option.swatch ? <Swatch hex={option.swatch} /> : null}
        <span className={`min-w-0 flex-1 truncate ${isSelected ? 'font-medium' : ''}`}>
          {option.label}
        </span>
        {isSelected ? <Check /> : null}
      </li>
    );
  };

  return (
    <div ref={rootRef} className="relative">
      {name ? <input type="hidden" name={name} value={value} /> : null}
      <button
        id={triggerId}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open && active !== NONE ? optionId(active) : undefined}
        aria-invalid={invalid}
        aria-describedby={describedBy}
        aria-label={ariaLabel}
        disabled={disabled}
        onClick={() => (open ? setOpen(false) : openAt(Math.max(selectedIndex, 0)))}
        onKeyDown={onKeyDown}
        className={`${TRIGGER_CLASS[size]} disabled:cursor-not-allowed disabled:opacity-50`}
      >
        {selected?.swatch ? <Swatch hex={selected.swatch} /> : null}
        <span className={size === 'field' ? 'min-w-0 flex-1 truncate' : 'flex items-center gap-1.5 tabular-nums'}>
          {display ?? selected?.label ?? ''}
        </span>
        <Chevron open={open} />
      </button>

      {open ? (
        <ul
          ref={listRef}
          id={listId}
          role="listbox"
          aria-labelledby={triggerId}
          // Not focusable itself: focus stays on the button and
          // `aria-activedescendant` says which option a reader is on.
          tabIndex={-1}
          className={`border-line bg-surface absolute ${LIST_POSITION[size]} top-full z-20 mt-2 max-h-64 overflow-y-auto rounded-xl border p-1 shadow-lg`}
        >
          {groupOptions(options).map(({ group, start, items }) => {
            const rows = items.map((option, offset) => renderOption(option, start + offset));

            return group === undefined ? (
              rows
            ) : (
              <li key={group} role="group" aria-label={group}>
                <p
                  aria-hidden="true"
                  className="text-ink-muted px-3 pt-3 pb-1 text-xs tracking-widest uppercase"
                >
                  {group}
                </p>
                <ul role="presentation">{rows}</ul>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}

type OptionGroup = {
  group: string | undefined;
  /** Index of the first item in the flat list, which the keyboard walks. */
  start: number;
  items: readonly SelectOption[];
};

/** Splits the flat list into runs that share a heading. */
function groupOptions(options: readonly SelectOption[]): OptionGroup[] {
  return options.reduce<OptionGroup[]>((groups, option, index) => {
    const last = groups.at(-1);

    return last && last.group === option.group
      ? [...groups.slice(0, -1), { ...last, items: [...last.items, option] }]
      : [...groups, { group: option.group, start: index, items: [option] }];
  }, []);
}

function Swatch({ hex }: { hex: string }) {
  return (
    <span
      aria-hidden="true"
      className="border-line size-4 shrink-0 rounded-full border"
      // The finish itself is data, not a design value — no token can hold it.
      style={{ backgroundColor: hex }}
    />
  );
}

function Chevron({ open }: { open: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      className={`text-ink-muted size-4 shrink-0 transition-transform motion-reduce:transition-none ${
        open ? 'rotate-180' : ''
      }`}
    >
      <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Check() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4 shrink-0">
      <path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
