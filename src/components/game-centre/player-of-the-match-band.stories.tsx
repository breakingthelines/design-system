import preview from '#.storybook/preview';

import { PlayerOfTheMatchBand } from './player-of-the-match-band';

const meta = preview.meta({
  title: 'GameCentre/PlayerOfTheMatchBand',
  component: PlayerOfTheMatchBand,
  tags: ['autodocs'],
});

const args = {
  name: 'Phil Foden',
  href: '#',
  clubName: 'Manchester City',
  ratingText: '8.1',
  facts: [
    { title: 'Goal', detail: "23'" },
    { title: 'Assist', detail: "61'" },
    { title: 'Goal', detail: "85', the winner" },
  ],
};

export const Desktop = meta.story({
  args,
  render: (a) => (
    <div className="w-[901px]">
      <PlayerOfTheMatchBand {...a} />
    </div>
  ),
});

export const Phone = meta.story({
  args,
  render: (a) => (
    <div className="w-[358px]">
      <PlayerOfTheMatchBand {...a} />
    </div>
  ),
});

export const NoEvents = meta.story({
  args: { ...args, facts: [{ title: '4 tackles' }, { title: '92% passes' }] },
  render: (a) => (
    <div className="w-[901px]">
      <PlayerOfTheMatchBand {...a} />
    </div>
  ),
});
