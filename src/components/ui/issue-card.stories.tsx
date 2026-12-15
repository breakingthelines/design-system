import preview from '#.storybook/preview';
import { IssueCard } from './issue-card';

const meta = preview.meta({
  title: 'UI/IssueCard',
  component: IssueCard,
  tags: ['autodocs'],
  parameters: { layout: 'padded' },
});

// A stand-in cover: the platform passes a page-flip FaceDOM of the issue's cover.
const cover = (
  <div className="flex size-full items-end bg-black p-8 text-white">
    <span className="text-5xl font-semibold">#1</span>
  </div>
);

const args = {
  title: "@rahulzola's Issue #1",
  meta: 'First Touch, 15 Dec 2026',
  cover,
  href: '/@rahulzola/programme/1',
};

export const Full = meta.story({
  render: () => (
    <div className="w-[420px]">
      <IssueCard {...args} />
    </div>
  ),
});

export const Compact = meta.story({
  render: () => (
    <div className="w-[420px]">
      <IssueCard {...args} variant="compact" />
    </div>
  ),
});

export const InAComposer = meta.story({
  name: 'Not a link (in the composer)',
  render: () => (
    <div className="w-[420px]">
      <IssueCard {...args} href={undefined} />
    </div>
  ),
});
