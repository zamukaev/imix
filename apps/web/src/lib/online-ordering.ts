/**
 * Whether the shop takes orders on the site at all.
 *
 * Off until there is a payment provider that can actually take money in
 * Russia (see the payments note in CLAUDE.md). While it is off the cart still
 * works — shoppers can collect what they want — and `/checkout` says plainly
 * that online ordering is not available yet, instead of a form that cannot
 * finish.
 *
 * Opt-in on purpose: a build that forgets the variable must not open a
 * checkout nobody is ready to fulfil.
 */
export const ONLINE_ORDERING_ON = 'on';

export function isOnlineOrderingEnabled(value: string | undefined): boolean {
  return value?.trim().toLowerCase() === ONLINE_ORDERING_ON;
}

/**
 * Read once at module scope: `NEXT_PUBLIC_*` is substituted into the bundle at
 * build time, so flipping it means a rebuild, not a restart.
 */
export const onlineOrderingEnabled = isOnlineOrderingEnabled(
  process.env.NEXT_PUBLIC_ONLINE_ORDERING,
);
