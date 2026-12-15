// Each 58 m block uses [offset + 18, offset + 76] along the route.
// Allow for the gates, the five stockrooms, the gardens and the final court.
export function offsetsFor(gates) {
  return [
    0,
    150,
    275,
    425,
    550,
    ...gates.flatMap((g, i) =>
      (i === 1
        ? [40, 392]
        : i === 3
          ? [65, 180, 315, 460, 585, 700]
          : [65, 185, 310, 415]
      ).map((d) => g + d),
    ),
  ];
}
