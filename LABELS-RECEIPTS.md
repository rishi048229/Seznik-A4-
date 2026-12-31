# A4 HD labels and receipts (branch `a4-hd-labels-receipts`)

Working here:
- Labels: the label tool, sizes, templates and the Labels paper choice are switched on (`src/lib/paper-features.ts`).
- Receipts: a bill in the bill book prints as a 58 mm or 80 mm receipt (`src/lib/bills/receipt-html.ts`), app only.

To check on a real A4 HD before merging:
1. Where the guide holds a narrow roll: centre, left or right (`place` in `receiptHtml`; centre is assumed).
2. That printing beside a narrow roll does no harm: the head is A4 wide, the page is blank outside the receipt.
3. That the gap sensor finds the gap on narrow label rolls, not only on full-width ones.

Not built yet: receipts on the website, receipts longer than one A4 page as one strip, narrow label rolls.
