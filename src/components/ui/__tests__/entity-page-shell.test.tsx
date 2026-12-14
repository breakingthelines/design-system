import { describe, expect, it } from 'vitest';

import { ENTITY_FACT_PLACEHOLDER, EntityPageShell } from '../entity-page-shell';
import { countSlot, getSlotAttr, hasSlot, render, slotText } from './test-utils';

describe('EntityPageShell', () => {
  it('writes the entity kind to a data-attribute on the root', () => {
    const markup = render(<EntityPageShell kind="player" name="Mohamed Salah" />);
    expect(getSlotAttr(markup, 'entity-page-shell', 'data-kind')).toBe('player');
  });

  it('does not render a kind eyebrow (the secondary line carries identity context)', () => {
    const markup = render(<EntityPageShell kind="player" name="x" />);
    expect(hasSlot(markup, 'entity-page-shell-eyebrow')).toBe(false);
  });

  it('renders the display name into the title slot', () => {
    const markup = render(<EntityPageShell kind="team" name="Arsenal FC" />);
    expect(slotText(markup, 'entity-page-shell-title')).toBe('Arsenal FC');
  });

  it('renders the secondary line when supplied', () => {
    const markup = render(
      <EntityPageShell kind="competition" name="Premier League" secondary="2026/27 season" />
    );
    expect(slotText(markup, 'entity-page-shell-secondary')).toBe('2026/27 season');
  });

  it('renders the meta list when supplied, one entry per row', () => {
    const markup = render(
      <EntityPageShell
        kind="player"
        name="Mohamed Salah"
        meta={[
          { id: 'pos', label: 'Position', value: 'RW' },
          { id: 'team', label: 'Team', value: 'Liverpool' },
        ]}
      />
    );
    expect(countSlot(markup, 'entity-page-shell-meta-entry')).toBe(2);
    expect(slotText(markup, 'entity-page-shell-meta')).toContain('Liverpool');
  });

  it('renders actions, tabs, and notice slots when provided', () => {
    const markup = render(
      <EntityPageShell
        kind="player"
        name="Mohamed Salah"
        actions={<button type="button">Follow</button>}
        tabs={<nav>tab-rail</nav>}
        notice={<p data-slot="notice-test">notice</p>}
      >
        body
      </EntityPageShell>
    );
    expect(hasSlot(markup, 'entity-page-shell-actions')).toBe(true);
    expect(hasSlot(markup, 'entity-page-shell-tabs')).toBe(true);
    expect(hasSlot(markup, 'entity-page-shell-notice')).toBe(true);
    expect(slotText(markup, 'entity-page-shell-content')).toContain('body');
  });

  it('renders a contain-fit logo crest for team / competition and a cover-fit avatar for player / manager', () => {
    const logo = render(
      <EntityPageShell
        kind="competition"
        name="Premier League"
        imageUrl="https://cdn.example/pl.png"
      />
    );
    expect(getSlotAttr(logo, 'entity-page-shell-crest', 'data-variant')).toBe('logo');

    const portrait = render(
      <EntityPageShell
        kind="player"
        name="Mohamed Salah"
        imageUrl="https://cdn.example/salah.jpg"
      />
    );
    expect(getSlotAttr(portrait, 'entity-page-shell-crest', 'data-variant')).toBe('avatar');
  });

  it('falls back to the BTL brand placeholder when no image URL is supplied', () => {
    const markup = render(<EntityPageShell kind="player" name="Tomás Pochettino" />);
    expect(hasSlot(markup, 'btl-placeholder')).toBe(true);
    // The placeholder renders inside the crest, not initials text.
    expect(slotText(markup, 'entity-page-shell-crest')).not.toContain('TO');
  });

  it('renders the image (not the placeholder) when an image URL is supplied', () => {
    const markup = render(
      <EntityPageShell
        kind="player"
        name="Mohamed Salah"
        imageUrl="https://cdn.example/salah.jpg"
      />
    );
    expect(hasSlot(markup, 'btl-placeholder')).toBe(false);
    expect(markup).toContain('https://cdn.example/salah.jpg');
  });

  it('renders the meta block only when at least one entry is supplied', () => {
    const markup = render(<EntityPageShell kind="player" name="x" />);
    expect(hasSlot(markup, 'entity-page-shell-meta')).toBe(false);
  });

  it('prefers the metaChips slot over the plain-text meta row when both are given', () => {
    const markup = render(
      <EntityPageShell
        kind="player"
        name="Mohamed Salah"
        meta={[{ id: 'pos', label: 'Position', value: 'RW' }]}
        metaChips={<span data-slot="chips-test">chips</span>}
      />
    );
    expect(hasSlot(markup, 'chips-test')).toBe(true);
    // the plain-text rows are suppressed once the composed chip strip is supplied
    expect(countSlot(markup, 'entity-page-shell-meta-entry')).toBe(0);
  });
});

describe('EntityPageShell band variant (Gab 3808:9151)', () => {
  const facts = [
    { id: 'country', label: 'Country', value: 'England' },
    { id: 'age', label: 'Age', value: '24' },
    { id: 'foot', label: 'Preferred foot' },
    { id: 'height', label: 'Height', value: '', placeholder: 'Unknown' },
  ];

  it('marks the band variant on the root and renders the top band', () => {
    const markup = render(<EntityPageShell variant="band" kind="player" name="Morgan Rogers" />);
    expect(getSlotAttr(markup, 'entity-page-shell', 'data-variant')).toBe('band');
    expect(hasSlot(markup, 'entity-page-shell-band')).toBe(true);
    expect(slotText(markup, 'entity-page-shell-title')).toBe('Morgan Rogers');
  });

  it('renders one cell per fact, labels as written (never uppercased)', () => {
    const markup = render(
      <EntityPageShell variant="band" kind="player" name="Morgan Rogers" facts={facts} />
    );
    expect(countSlot(markup, 'entity-page-shell-fact')).toBe(4);
    expect(slotText(markup, 'entity-page-shell-facts')).toContain('Preferred foot');
    expect(markup).not.toContain('uppercase');
  });

  it('shows the placeholder for a fact with no value', () => {
    const markup = render(
      <EntityPageShell variant="band" kind="player" name="Morgan Rogers" facts={facts} />
    );
    expect(markup.match(/data-missing="true"/g)?.length).toBe(2);
    expect(slotText(markup, 'entity-page-shell-facts')).toContain(ENTITY_FACT_PLACEHOLDER);
    expect(slotText(markup, 'entity-page-shell-facts')).toContain('Unknown');
  });

  it('renders no facts strip when there are no facts', () => {
    const markup = render(<EntityPageShell variant="band" kind="manager" name="Liam Rosenior" />);
    expect(hasSlot(markup, 'entity-page-shell-facts')).toBe(false);
  });

  it('keeps a contain-fit crest for clubs', () => {
    const markup = render(
      <EntityPageShell
        variant="band"
        kind="team"
        name="Chelsea"
        imageUrl="https://cdn.example/c.png"
      />
    );
    expect(getSlotAttr(markup, 'entity-page-shell-crest', 'data-variant')).toBe('logo');
  });
});
