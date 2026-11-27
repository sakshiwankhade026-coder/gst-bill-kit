# GST Bill Kit: one bill, two outputs, in English + मराठी

A **Hyper Elements template kit** for small Indian businesses. Fill in one bill and get:

1. a **GST tax invoice PDF** (A4), and
2. a **WhatsApp bill card** image, in square and full-screen Status-story sizes,

with Marathi and English labels (including terms, declaration and signature block on the invoice), CGST+SGST or IGST worked out automatically, the amount in words in lakh/crore, and UPI payment details.

| GST invoice (PDF) | WhatsApp card (square) | WhatsApp Status (story) |
|---|---|---|
| ![Invoice](docs/preview.png) | ![Card](docs/whatsapp-square.png) | ![Story](docs/whatsapp-story.png) |

Sample PDF: [docs/sample-gst-invoice.pdf](docs/sample-gst-invoice.pdf)

## Why
Most invoice templates assume Western formats. Indian shops need a GSTIN, HSN codes, the CGST/SGST vs IGST split, Indian number grouping (₹1,23,456), often Devanagari text, and in practice they send bills over WhatsApp. This kit locks all of that and leaves only the data open.

## How Hyper Elements is used
- **Two roots from one source:** `Document` (PDF via `renderPdf()`) and `Canvas` (PNG via `renderImage()`), both built with `template()` from `@hyper-elements/react/template`.
- **Locked vs open:** layout, labels, colours and tax maths are locked; typed fields are open (seller, buyer, up to 20 lines, UPI id, note) with limits. GSTIN, HSN, bill number and UPI id are checked by `pattern`.
- **Two formats:** the card declares `formats` (`square` 1080×1080, `story` 1080×1920) and renders both from the same values.
- **Rules:** the template requires `layout/overflow` and `document/overflow` (PDF) and `canvas/overflow`, `image/overflow`, `image/glyph` and `image/fit` (card). `image/glyph` fails if a character has no font, which matters for Devanagari, and `image/fit` fits long shop names with `fit` on the Heading.
- **One theme:** `defineTheme()` holds the colours, fonts, spacing and radii for both outputs, so re-branding is a one-place change.
- **One source of truth for the maths:** `computeTotals()` is shared, so the PDF and the card always show the same figures.
- **Validated before drawing:** `check()` validates values and the finished design; `renderImage()` measures the card strictly.
- **Layout tuned per output:** the A4 invoice fills the page (header, boxed parties, roomy table, totals, bilingual terms and declaration, signature block). The Status story scales its type and stacks the bill details so the 1080×1920 canvas is evenly balanced, while the square card keeps its own compact design.
- **Fonts:** Noto Sans is embedded, so Marathi conjuncts (श्री, क्षत्रिय, ज्ञान) and ₹ render correctly in both PDF and PNG.

## Run it
```
npm install
npm run build
```
Writes `out/gst-invoice.pdf`, `out/whatsapp-bill-square.png` and `out/whatsapp-bill-story.png`. If `./fonts` is empty, run `npm run fonts` first. Edit the `example` in `src/gst-invoice.tsx` and `src/whatsapp-bill.tsx` to change the sample data.

## Files
- `src/gst-invoice.tsx`: the PDF template, theme, tax maths, amount in words
- `src/whatsapp-bill.tsx`: the WhatsApp card template (square + story)
- `src/build.tsx`: checks both templates and renders all outputs

## Note
This is a design template, not tax advice. A real GST invoice needs more fields (for example place of supply and the full invoice date with year), so check requirements with your accountant. The card is an independent design and is not affiliated with WhatsApp.

MIT license. Built for the Hyper Elements Template Challenge. #HyperElementsTemplate
