import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { formatDiagnostics } from "@hyper-elements/react";
import { renderPdf } from "@hyper-elements/react/pdf";
import { renderImage } from "@hyper-elements/react/image";
import gst from "./gst-invoice";
import card from "./whatsapp-bill";

const bytes = (p: string) => new Uint8Array(readFileSync(p));
const fonts = [
  { family: "Noto Sans", src: bytes("fonts/NotoSans-Regular.ttf"), weight: 400, style: "normal" as const },
  { family: "Noto Sans", src: bytes("fonts/NotoSans-Bold.ttf"), weight: 700, style: "normal" as const },
];
mkdirSync("out", { recursive: true });

// 1. The PDF invoice
const invoice = gst.check((gst as any).example);
console.log("invoice valid:", invoice.valid);
if (invoice.diagnostics.length) console.log(formatDiagnostics(invoice.diagnostics));
const pdf = (await renderPdf((invoice.snapshots as any).default, { fonts })) as any;
writeFileSync("out/gst-invoice.pdf", pdf.pdf ?? pdf);

// 2. The WhatsApp card, in both sizes, from one set of values
for (const format of ["square", "story"] as const) {
  const checked = card.check((card as any).example, { format });
  console.log(`card ${format} valid:`, checked.valid);
  if (checked.diagnostics.length) console.log(formatDiagnostics(checked.diagnostics));
  const { image } = await renderImage((checked.snapshots as any)[format], { fonts });
  writeFileSync(`out/whatsapp-bill-${format}.png`, image);
}
console.log("done");
