/**
 * The WhatsApp bill card: the same bill as the PDF, as an image a shopkeeper can send in one tap.
 * Two formats from one set of values: a square post and a full-screen Status story.
 * Locked: layout, labels, colours. Open: shop, bill number, date, customer, amount, UPI id, thank-you note.
 */
import { Canvas, Column, Heading, Row, Text, prop, token } from "@hyper-elements/react";
import { template } from "@hyper-elements/react/template";
import { fontFaces, inr, rupeesInWords, theme } from "./gst-invoice";

const fields = {
  shop: prop.text({ label: "Shop name", required: true, maxLength: 48, guidance: "Fitted to two lines" }),
  number: prop.text({ label: "Bill number", required: true, pattern: "^[A-Za-z0-9][A-Za-z0-9/-]{1,15}$" }),
  date: prop.text({ label: "Date", required: true, maxLength: 14 }),
  customer: prop.text({ label: "Customer", required: true, maxLength: 36 }),
  amount: prop.number({ label: "Amount due (₹)", required: true, min: 1, max: 99999999 }),
  gstNote: prop.text({ label: "Tax line", maxLength: 60, guidance: "e.g. CGST ₹353 + SGST ₹353 included" }),
  upiId: prop.text({ label: "UPI id", required: true, pattern: "^[A-Za-z0-9._-]{2,40}@[A-Za-z]{2,20}$", guidance: "shop@upi" }),
  thanks: prop.text({ label: "Thank-you note", maxLength: 40 }),
};

export const whatsappBill = template({
  id: "bill.WhatsappBill",
  version: "1.0.0",
  label: "WhatsApp bill card (English + मराठी)",
  description: "A shareable bill image for WhatsApp: shop, amount due in big type, amount in words, UPI id. Square and Status-story sizes from one set of values",
  root: "Canvas",
  formats: { square: { width: 1080, height: 1080 }, story: { width: 1080, height: 1920 } },
  fields,
  rules: { require: { core: ["canvas/overflow", "image/overflow", "image/glyph", "image/fit"] } },
  example: {
    shop: "श्री गणेश किराणा स्टोअर्स",
    number: "SGK/0417",
    date: "14 March",
    customer: "Sai Caterers",
    amount: 14436,
    gstNote: "CGST ₹353 + SGST ₹353 included",
    upiId: "shriganesh@upi",
    thanks: "धन्यवाद! पुन्हा भेट द्या",
  },
  render: (v, { format }) => {
    const story = format === "story";
    const H = story ? 1920 : 1080;
    const pad = story ? 88 : 64;
    const detail = (k: string, val: string, name: string) => story ? (
      <Row stackOnMobile={false} style={{ gap: 24, alignItems: "end" }}>
        <Text style={{ fontSize: 30, color: token("colors.muted"), flex: 1 }}>{k}</Text>
        <Text field={name} style={{ fontSize: 38, fontWeight: 700, textAlign: "right", flex: 1 }}>{val}</Text>
      </Row>
    ) : (
      <Column style={{ gap: 6, flex: 1 }}>
        <Text style={{ fontSize: 24, color: token("colors.muted") }}>{k}</Text>
        <Text field={name} style={{ fontSize: 32, fontWeight: 700 }}>{val}</Text>
      </Column>
    );
    return (
      <Canvas width={1080} height={H} fonts={fontFaces} lang="mr" theme={theme} style={{ backgroundColor: token("colors.surface") }}>
        <Column style={{ height: H, padding: pad, gap: story ? 56 : 36, justifyContent: "space-between" }}>
          <Column style={{ gap: story ? 24 : 14 }}>
            <Text style={{ fontSize: story ? 32 : 26, fontWeight: 700, color: token("colors.primary"), letterSpacing: 3 }}>कर बीजक · TAX INVOICE</Text>
            <Heading field="shop" level={1} fit={{ sizes: { min: 40, max: story ? 96 : 76, step: 4 }, maxLines: 2 }} style={{ lineHeight: 1.15 }}>
              {v.shop}
            </Heading>
          </Column>
          <Column style={{ backgroundColor: "#ffffff", borderRadius: 28, padding: story ? 72 : 44, gap: story ? 48 : 26 }}>
            <Text style={{ fontSize: story ? 34 : 28, color: token("colors.muted") }}>देय रक्कम / Amount due</Text>
            <Text field="amount" style={{ fontSize: story ? 168 : 128, fontWeight: 700, color: token("colors.primary"), lineHeight: 1.05 }}>
              {inr(v.amount).replace(".00", "")}
            </Text>
            <Text style={{ fontSize: story ? 34 : 26, color: token("colors.foreground"), lineHeight: 1.35 }}>{rupeesInWords(v.amount)}</Text>
            {v.gstNote ? <Text field="gstNote" style={{ fontSize: story ? 30 : 24, color: token("colors.muted") }}>{v.gstNote}</Text> : null}
            <Column style={{ height: 2, backgroundColor: token("colors.border") }} />
            {story ? (
              <Column style={{ gap: 30 }}>
                {detail("बिल / Bill", v.number, "number")}
                {detail("दिनांक / Date", v.date, "date")}
                {detail("ग्राहक / To", v.customer, "customer")}
              </Column>
            ) : (
              <Row stackOnMobile={false} style={{ gap: 24 }}>
                {detail("बिल / Bill", v.number, "number")}
                {detail("दिनांक / Date", v.date, "date")}
                {detail("ग्राहक / To", v.customer, "customer")}
              </Row>
            )}
          </Column>
          <Column style={{ gap: story ? 32 : 18 }}>
            <Column style={{ backgroundColor: token("colors.primary"), borderRadius: 22, padding: story ? [40, 48] : [26, 36], gap: story ? 8 : 4 }}>
              <Text style={{ fontSize: story ? 30 : 24, color: "#cfe8dd" }}>UPI ने पैसे द्या / Pay by UPI</Text>
              <Text field="upiId" style={{ fontSize: story ? 56 : 44, fontWeight: 700, color: "#ffffff" }}>{v.upiId}</Text>
            </Column>
            {v.thanks ? <Text field="thanks" style={{ fontSize: story ? 38 : 30, fontWeight: 700, textAlign: "center", color: token("colors.foreground") }}>{v.thanks}</Text> : null}
          </Column>
        </Column>
      </Canvas>
    );
  },
});

export default whatsappBill;
