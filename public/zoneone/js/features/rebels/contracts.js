// Every chapter is viable as the first stop. A closed circuit pays once.
export const chapters = [
  [
    'Salt fever',
    'Lift the cistern valve',
    'Flush the clinic line',
    'The ward has water. Nora signed the last tank request.',
    11,
  ],
  [
    'Cold store',
    'Patch the battery',
    'Restart the cooler',
    'Nora sent these seeds. She drew the ward emblem on the packet.',
    14,
  ],
  [
    'Missing voices',
    'Splice the feed',
    'Open the airwaves',
    'I know her voice. Nora’s reading the night rota from Zone 1.',
    17,
  ],
];
export function ledger() {
  const book = { member: false, stages: [0, 0, 0], earned: 0 };
  function restore(data) {
    book.member = data?.member === true;
    book.earned = 0;
    book.stages = chapters.map((c, i) => {
      const n = data?.stages?.[i];
      if (!book.member || !Number.isInteger(n) || n < 0 || n > 3) return 0;
      if (n === 3) book.earned += c[4];
      return n;
    });
  }
  function act(id, stage, ready) {
    if (!chapters[id] || stage !== book.stages[id] || stage === 3 || !ready)
      return false;
    book.member = true;
    book.stages[id]++;
    if (stage === 2) book.earned += chapters[id][4];
    return true;
  }
  return { book, restore, act };
}
