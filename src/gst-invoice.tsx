/**
 * GST tax invoice, bilingual (English + Marathi/Hindi labels), as a PDF.
 * Locked: layout, labels, tax maths. Open: parties, lines, UPI link.
 */
import { Column, Document, Heading, Link, Row, Table, TableCell, TableRow, Text, defineTheme, prop, token } from "@hyper-elements/react";
import { template } from "@hyper-elements/react/template";
import { readFileSync } from "node:fs";

const uri = (p: string) => "data:font/ttf;base64," + readFileSync(p).toString("base64");
export const fontFaces = [
  { family: "Noto Sans", src: uri("fonts/NotoSans-Regular.ttf"), weight: 400, style: "normal" as const },
  { family: "Noto Sans", src: uri("fonts/NotoSans-Bold.ttf"), weight: 700, style: "normal" as const },
];

export const theme = defineTheme({
  colors: { background: "#ffffff", foreground: "#1b1b1f", primary: "#0f5c45", primaryForeground: "#ffffff", border: "#d9ddd9", muted: "#5d645f", surface: "#eef5f1", accent: "#f2b134" },
  fonts: { body: "Noto Sans", heading: "Noto Sans" },
  fontSizes: { body: 11, small: 9 },
  lineHeights: { body: 1.45, heading: 1.2 },
  spacing: { xs: 3, sm: 6, md: 10, lg: 16, xl: 24 },
  radii: { sm: 4, md: 8 },
});

const GSTIN = "^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$";
const party = (label: string, gstinRequired: boolean) =>
  prop.object(
    {
      name: prop.text({ label: "Name", required: true, maxLength: 60 }),
      gstin: prop.text({ label: "GSTIN", required: gstinRequired, pattern: GSTIN, guidance: "15 characters, e.g. 27AAAAA0000A1Z5" }),
      address: prop.list(prop.text({ label: "Address line", maxLength: 60 }), { label: "Address", min: 1, max: 4 }),
    },
    { label, required: true },
  );

const fields = {
  number: prop.text({ label: "Invoice number", required: true, pattern: "^[A-Za-z0-9][A-Za-z0-9/-]{1,15}$" }),
  date: prop.text({ label: "Date", required: true, maxLength: 14, guidance: "Day and month, no year: 14 March" }),
  seller: party("Seller", true),
  buyer: party("Buyer", false),
  lines: prop.list(
    prop.object(
      {
        description: prop.text({ label: "Item", required: true, maxLength: 70 }),
        hsn: prop.text({ label: "HSN/SAC", required: true, pattern: "^[0-9]{4,8}$" }),
        quantity: prop.number({ label: "Quantity", required: true, min: 0, max: 100000 }),
        rate: prop.number({ label: "Rate (₹, before GST)", required: true, min: 0, max: 10000000 }),
        gstPercent: prop.number({ label: "GST %", required: true, min: 0, max: 28 }),
      },
      { label: "Line" },
    ),
    { label: "Lines", required: true, min: 1, max: 20 },
  ),
  upi: prop.link({ label: "UPI pay link", guidance: "upi://pay?pa=shop@upi&pn=Shop" }),
};

const r2 = (n: number) => Math.round(n * 100) / 100;
const inr = (n: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 2 }).format(n);


/** The tax maths, shared by the PDF and the WhatsApp card so both always agree. */
export function computeTotals(
  lines: ReadonlyArray<{ quantity: number; rate: number; gstPercent: number }>,
  sellerGstin: string,
  buyerGstin?: string,
) {
  const interState = !!buyerGstin && buyerGstin.slice(0, 2) !== sellerGstin.slice(0, 2);
  const rows = lines.map((l) => { const taxable = r2(l.quantity * l.rate); return { ...l, taxable, tax: r2((taxable * l.gstPercent) / 100) }; });
  const taxable = r2(rows.reduce((a, r) => a + r.taxable, 0));
  const tax = r2(rows.reduce((a, r) => a + r.tax, 0));
  const half = r2(tax / 2);
  const total = r2(taxable + tax);
  return { interState, rows, taxable, tax, half, otherHalf: r2(tax - half), total, rounded: Math.round(total) };
}
export { inr };

const ONES = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
const below100 = (n: number) => (n < 20 ? ONES[n]! : TENS[Math.floor(n / 10)]! + (n % 10 ? " " + ONES[n % 10] : ""));
const below1000 = (n: number) => (n >= 100 ? ONES[Math.floor(n / 100)] + " Hundred" + (n % 100 ? " " + below100(n % 100) : "") : below100(n));
/** Indian numbering: crore, lakh, thousand. */
export function rupeesInWords(amount: number): string {
  const rupees = Math.floor(amount);
  const paise = Math.round((amount - rupees) * 100);
  const parts: string[] = [];
  let n = rupees;
  for (const [size, name] of [[10000000, "Crore"], [100000, "Lakh"], [1000, "Thousand"]] as const) {
    if (n >= size) { parts.push(below1000(Math.floor(n / size)) + " " + name); n %= size; }
  }
  if (n > 0) parts.push(below1000(n));
  const words = (parts.join(" ") || "Zero") + " Rupees";
  return words + (paise ? " and " + below100(paise) + " Paise" : "") + " Only";
}

const SPACER = 38;
const label = { fontSize: token("fontSizes.small"), color: token("colors.muted") } as const;
const cell = { padding: [14, token("spacing.xs")], border: { bottom: { width: 1, style: "solid", color: token("colors.border") } } } as const;
const head = { ...cell, padding: [token("spacing.sm"), token("spacing.xs")], fontWeight: 700, fontSize: token("fontSizes.small"), color: token("colors.muted") } as const;

const partyBlock = (title: string, p: { name: string; gstin?: string; address: readonly string[] }, path: string) => (
  <Column style={{ gap: 3, flex: 1, backgroundColor: token("colors.surface"), borderRadius: token("radii.md"), padding: 20 }}>
    <Text style={{ ...label, fontWeight: 700 }}>{title}</Text>
    <Text field={`${path}.name`} style={{ fontWeight: 700 }}>{p.name}</Text>
    {p.address.map((a, i) => <Text key={i} field={`${path}.address[${i}]`}>{a}</Text>)}
    {p.gstin ? <Text field={`${path}.gstin`}>GSTIN: {p.gstin}</Text> : null}
  </Column>
);

export const gstInvoice = template({
  id: "bill.GstInvoice",
  version: "1.0.0",
  label: "GST tax invoice (English + मराठी)",
  description: "A bilingual GST tax invoice as an A4 PDF: CGST+SGST or IGST worked out, amount in words (lakh/crore)",
  root: "Document",
  fields,
  rules: { require: { core: ["layout/overflow", "document/overflow"] }, links: { schemes: ["upi"], domains: [] } },
  example: {
    number: "SGK/0417",
    date: "14 March",
    seller: { name: "श्री गणेश किराणा स्टोअर्स", gstin: "27ABCDE1234F1Z5", address: ["१२, मंडई रोड", "पुणे, महाराष्ट्र ४११००२"] },
    buyer: { name: "Sai Caterers", gstin: "27PQRSX9876L1Z2", address: ["Shivaji Nagar, Pune"] },
    lines: [
      { description: "तांदूळ (Basmati Rice) 25 kg", hsn: "1006", quantity: 4, rate: 2450, gstPercent: 5 },
      { description: "सूर्यफूल तेल (Sunflower Oil) 15 L", hsn: "1512", quantity: 2, rate: 1890, gstPercent: 5 },
      { description: "Packing charges", hsn: "9985", quantity: 1, rate: 150, gstPercent: 18 },
    ],
    upi: "upi://pay?pa=shriganesh@upi&pn=Shri%20Ganesh%20Kirana",
  },
  render: (v) => {
    const { interState, rows, taxable, tax, half, total, rounded } = computeTotals(v.lines, v.seller.gstin!, v.buyer.gstin);
    const href = v.upi ? (typeof v.upi === "string" ? v.upi : v.upi.href) : undefined;
    const sum = (k: string, k2: string, amt: number, bold = false) => (
      <Row stackOnMobile={false} style={{ gap: token("spacing.sm") }}>
        <Text style={{ flex: 1, fontWeight: bold ? 700 : 400 }}>{k2 ? `${k} / ${k2}` : k}</Text>
        <Text style={{ width: 110, textAlign: "right", fontWeight: bold ? 700 : 400 }}>{inr(amt)}</Text>
      </Row>
    );
    return (
      <Document size="A4" margin={[40, 40, 40, 40]} title={`Tax Invoice ${v.number}`} lang="mr" theme={theme} fonts={fontFaces} style={{ fontSize: 10 }}>
        <Document.Page>
          <Column style={{ gap: 30 }}>
          <Column style={{ gap: 30 }}>
            <Column style={{ height: 8, backgroundColor: token("colors.primary"), borderRadius: 4 }} />
            <Row stackOnMobile={false} style={{ alignItems: "end" }}>
              <Column style={{ gap: 3 }}>
                <Heading level={1} style={{ fontSize: 34 }}>कर बीजक</Heading>
                <Text style={{ ...label, letterSpacing: 2 }}>TAX INVOICE</Text>
              </Column>
              <Column style={{ gap: 3 }}>
                <Text style={{ textAlign: "right", fontWeight: 700, fontSize: 14 }} field="number">{v.number}</Text>
                <Text style={{ ...label, textAlign: "right" }} field="date">दिनांक / Date: {v.date}</Text>
              </Column>
            </Row>
            <Row style={{ gap: token("spacing.lg"), alignItems: "stretch" }}>
              {partyBlock("विक्रेता / Seller", v.seller, "seller")}
              {partyBlock("खरेदीदार / Buyer", v.buyer, "buyer")}
            </Row>
            <Table>
              <TableRow header={true}>
                <TableCell style={{ ...head, width: 20 }}>#</TableCell>
                <TableCell style={head}>तपशील / Item</TableCell>
                <TableCell style={{ ...head, width: 44 }}>HSN</TableCell>
                <TableCell style={{ ...head, width: 36, textAlign: "right" }}>Qty</TableCell>
                <TableCell style={{ ...head, width: 64, textAlign: "right" }}>Rate</TableCell>
                <TableCell style={{ ...head, width: 34, textAlign: "right" }}>GST</TableCell>
                <TableCell style={{ ...head, width: 76, textAlign: "right" }}>Taxable</TableCell>
              </TableRow>
              {rows.map((r, i) => (
                <TableRow key={i}>
                  <TableCell style={cell}>{i + 1}</TableCell>
                  <TableCell style={cell} field={`lines[${i}].description`}>{(r as any).description}</TableCell>
                  <TableCell style={cell}>{(r as any).hsn}</TableCell>
                  <TableCell style={{ ...cell, textAlign: "right" }}>{r.quantity}</TableCell>
                  <TableCell style={{ ...cell, textAlign: "right" }}>{inr(r.rate)}</TableCell>
                  <TableCell style={{ ...cell, textAlign: "right" }}>{r.gstPercent}%</TableCell>
                  <TableCell style={{ ...cell, textAlign: "right" }}>{inr(r.taxable)}</TableCell>
                </TableRow>
              ))}
            </Table>
            <Row style={{ gap: token("spacing.xl"), alignItems: "start" }}>
              <Column style={{ gap: token("spacing.sm") }}>
                <Text style={label}>अक्षरी रक्कम / Amount in words</Text>
                <Text style={{ fontWeight: 700 }}>{rupeesInWords(rounded)}</Text>
                {href ? (
                  <Text style={label}>
                    UPI: <Link href={v.upi!}>Tap to pay / पैसे भरा</Link>
                  </Text>
                ) : null}
              </Column>
              <Column style={{ width: 230, gap: token("spacing.sm") }}>
                {sum("करपात्र रक्कम", "Taxable", taxable)}
                {interState ? sum("IGST", "", tax) : <>{sum("CGST", "", half)}{sum("SGST", "", r2(tax - half))}</>}
                {sum("गोलाकार", "Round off", r2(rounded - total))}
                <Column style={{ backgroundColor: token("colors.surface"), borderRadius: token("radii.sm"), padding: token("spacing.md") }}>
                  {sum("एकूण / Total", "", rounded, true)}
                </Column>
              </Column>
            </Row>
          </Column>
          <Column style={{ height: SPACER }} />
          <Column style={{ gap: 30 }}>
            <Column style={{ gap: 4, backgroundColor: token("colors.surface"), borderRadius: token("radii.md"), padding: 20 }}>
              <Text style={{ ...label, fontWeight: 700 }}>अटी व शर्ती / Terms</Text>
              <Text style={label}>१. देय रक्कम पावती मिळताच भरावी. / Payment is due on receipt of this invoice.</Text>
              <Text style={label}>२. विकलेला माल परत किंवा बदलून घेतला जाणार नाही. / Goods once sold will not be taken back or exchanged.</Text>
            </Column>
            <Column style={{ gap: 4, borderRadius: token("radii.md"), padding: 20, border: { top: { width: 1, style: "solid", color: token("colors.border") }, right: { width: 1, style: "solid", color: token("colors.border") }, bottom: { width: 1, style: "solid", color: token("colors.border") }, left: { width: 1, style: "solid", color: token("colors.border") } } }}>
              <Text style={{ ...label, fontWeight: 700 }}>घोषणा / Declaration</Text>
              <Text style={label}>आम्ही घोषित करतो की या बीजकात वस्तूंची खरी किंमत दर्शविली आहे व सर्व तपशील खरे आहेत.</Text>
              <Text style={label}>We declare that this invoice shows the actual price of the goods described and that all particulars are true and correct.</Text>
            </Column>
            <Row stackOnMobile={false} style={{ alignItems: "end", gap: token("spacing.xl") }}>
              <Column style={{ gap: 3, flex: 1 }}>
                <Text style={label}>हे संगणकाद्वारे तयार केलेले बीजक आहे.</Text>
                <Text style={label}>This is a computer-generated invoice.</Text>
              </Column>
              <Column style={{ gap: 3, width: 220 }}>
                <Text style={{ ...label, textAlign: "right" }}>साठी / For {v.seller.name}</Text>
                <Column style={{ height: 64 }} />
                <Column style={{ height: 1, backgroundColor: token("colors.foreground") }} />
                <Text style={{ ...label, textAlign: "right" }}>अधिकृत स्वाक्षरी / Authorised signatory</Text>
              </Column>
            </Row>
          </Column>
          </Column>
        </Document.Page>
      </Document>
    );
  },
});

export default gstInvoice;
