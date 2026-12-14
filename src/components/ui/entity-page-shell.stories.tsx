import preview from '#.storybook/preview';
import { EntityPageShell } from './entity-page-shell';

const meta = preview.meta({
  title: 'UI/EntityPageShell',
  component: EntityPageShell,
  tags: ['autodocs'],
  parameters: {
    layout: 'padded',
    backgrounds: { default: 'dark' },
  },
});

const followButton = (
  <button
    type="button"
    className="h-9 rounded-[4px] bg-[var(--color-grey-200)] px-4 text-[14px] font-medium text-white"
  >
    Follow
  </button>
);

const tabs = (
  <nav className="flex gap-2 text-[14px] text-[var(--color-grey-500)]">
    <span className="rounded-[4px] bg-[var(--color-grey-100)] px-3 py-2 text-white">Overview</span>
    <span className="px-3 py-2">Stats</span>
    <span className="px-3 py-2">Matches</span>
    <span className="px-3 py-2">Career</span>
    <span className="px-3 py-2">Thoughts</span>
  </nav>
);

/** Player header, Gab's Player Page (Figma 3808:9151). */
export const BandPlayer = meta.story({
  args: {
    variant: 'band',
    kind: 'player',
    name: 'Morgan Rogers',
    secondary: 'Midfielder | Chelsea',
    actions: followButton,
    tabs,
    facts: [
      { id: 'country', label: 'Country', value: 'England' },
      { id: 'age', label: 'Age', value: '24' },
      { id: 'dob', label: 'Date of birth', value: '26 Jul 2002' },
      { id: 'shirt', label: 'Shirt number', value: '#17' },
      { id: 'foot', label: 'Preferred foot' },
      { id: 'height', label: 'Height', value: '187 cm' },
    ],
  },
});

/** Club header: the crest in the square tile, no hero photo. */
export const BandClub = meta.story({
  args: {
    variant: 'band',
    kind: 'team',
    name: 'Chelsea',
    secondary: '3rd in the Premier League',
    actions: followButton,
    tabs,
    facts: [
      { id: 'country', label: 'Country', value: 'England' },
      { id: 'stadium', label: 'Stadium', value: 'Stamford Bridge' },
      { id: 'capacity', label: 'Capacity', value: '40,343' },
      { id: 'manager', label: 'Manager', value: 'Liam Rosenior' },
      { id: 'founded', label: 'Founded', value: '1905' },
    ],
  },
});

/** Manager header with the contract gap. */
export const BandManager = meta.story({
  args: {
    variant: 'band',
    kind: 'manager',
    name: 'Liam Rosenior',
    secondary: 'Manager | Chelsea',
    actions: followButton,
    tabs,
    facts: [
      { id: 'nationality', label: 'Nationality', value: 'England' },
      { id: 'age', label: 'Age', value: '42' },
      { id: 'dob', label: 'Date of birth', value: '15 Jul 1984' },
      { id: 'since', label: 'Club since', value: 'Jan 2026' },
      { id: 'contract', label: 'Contract' },
    ],
  },
});

/** The contained card, kept for competition and league pages. */
export const Card = meta.story({
  args: {
    kind: 'competition',
    name: 'Premier League',
    secondary: 'England',
    tabs,
  },
});
