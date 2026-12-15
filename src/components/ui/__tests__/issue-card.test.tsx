import { describe, expect, it, vi } from 'vitest';

import { IssueCard } from '../issue-card';
import { LinkProvider } from '../link-context';
import { hasSlot, render } from './test-utils';

const base = { title: "@rahulzola's Issue #1", meta: 'First Touch, 15 Dec 2026' };

describe('IssueCard', () => {
  it('shows the cover, the title and the date in the full size', () => {
    const markup = render(
      <IssueCard {...base} cover={<i data-testid="cover" />} href="/@r/programme/1" />
    );
    expect(markup).toContain('data-variant="full"');
    expect(hasSlot(markup, 'issue-card-cover')).toBe(true);
    expect(markup).toContain('data-testid="cover"');
    expect(markup).toContain('@rahulzola&#x27;s Issue #1');
    expect(markup).toContain('First Touch, 15 Dec 2026');
  });

  it('is one row with a small cover in the compact size', () => {
    const markup = render(<IssueCard {...base} variant="compact" href="/@r/programme/1" />);
    expect(markup).toContain('data-variant="compact"');
    expect(markup).toContain('width:48px');
    expect(markup).not.toContain('width:204px');
  });

  it('links to the issue when it has an href', () => {
    const markup = render(<IssueCard {...base} href="/@r/programme/1" />);
    expect(markup).toMatch(/^<a [^>]*href="\/@r\/programme\/1"/);
  });

  it('is a plain block with no link or caret without an href', () => {
    const markup = render(<IssueCard {...base} />);
    expect(markup).toMatch(/^<div /);
    expect(markup).not.toContain('href=');
    expect(markup).not.toContain('<svg');
  });

  it('uses the host link component', () => {
    const Host = (props: React.AnchorHTMLAttributes<HTMLAnchorElement>) => (
      <a data-host {...props} />
    );
    const markup = render(
      <LinkProvider component={Host}>
        <IssueCard {...base} href="/x" />
      </LinkProvider>
    );
    expect(markup).toContain('data-host');
  });

  it('keeps its click to itself inside a clickable ThoughtCard', () => {
    let onClick: ((e: { stopPropagation: () => void }) => void) | undefined;
    const Host = (props: React.AnchorHTMLAttributes<HTMLAnchorElement>) => {
      onClick = props.onClick as typeof onClick;
      return <a {...props} />;
    };
    render(
      <LinkProvider component={Host}>
        <IssueCard {...base} href="/x" />
      </LinkProvider>
    );
    const event = { stopPropagation: vi.fn() };
    onClick?.(event);
    expect(event.stopPropagation).toHaveBeenCalledTimes(1);
  });

  it('draws an empty plate when there is no cover yet', () => {
    const markup = render(<IssueCard {...base} />);
    expect(hasSlot(markup, 'issue-card-cover')).toBe(true);
  });
});
