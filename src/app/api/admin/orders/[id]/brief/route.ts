import { Document, HeadingLevel, Packer, Paragraph, TextRun } from "docx";
import { adminOrNull } from "@/lib/auth";
import { get } from "@/lib/db";
import { json, onAdminHost, unauthorized } from "@/lib/http";
import { getOrder, orderBriefMarkdown } from "@/lib/orders";
import type { User } from "@/lib/auth";

export const dynamic = "force-dynamic";

function paragraphFor(line: string): Paragraph {
  if (line.startsWith("## ")) return new Paragraph({ heading: HeadingLevel.HEADING_2, spacing: { before: 280, after: 100 }, children: [new TextRun(line.slice(3))] });
  if (line.startsWith("# ")) return new Paragraph({ heading: HeadingLevel.HEADING_1, spacing: { after: 160 }, children: [new TextRun(line.slice(2))] });
  const m = line.match(/^([A-Za-z][A-Za-z ()]{1,40}):\s(.*)$/);
  if (m) return new Paragraph({ spacing: { after: 80 }, children: [new TextRun({ text: `${m[1]}: `, bold: true }), new TextRun(m[2])] });
  return new Paragraph({ spacing: { after: 80 }, children: [new TextRun(line)] });
}

/** Download the order brief as Markdown (?format=md) or Word (?format=docx). */
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!onAdminHost(req)) return json({ error: "Not found." }, 404);
  if (!(await adminOrNull())) return unauthorized();
  const { id } = await ctx.params;
  const order = await getOrder(id);
  if (!order) return json({ error: "Order not found." }, 404);
  const user = await get<User>("SELECT * FROM users WHERE id = ?", [order.user_id]);
  if (!user) return json({ error: "Customer not found." }, 404);
  const md = orderBriefMarkdown(order, user);
  const format = new URL(req.url).searchParams.get("format") === "docx" ? "docx" : "md";

  if (format === "md") {
    return new Response(md, {
      headers: { "content-type": "text/markdown; charset=utf-8", "content-disposition": `attachment; filename="${order.code}.md"`, "cache-control": "no-store" },
    });
  }
  const doc = new Document({
    creator: "FramesFlow",
    title: `Order ${order.code}`,
    sections: [{ children: md.split("\n").filter((l, i, a) => l !== "" || (a[i - 1] ?? "") !== "").map(paragraphFor) }],
  });
  const buf = await Packer.toBuffer(doc);
  return new Response(new Uint8Array(buf), {
    headers: {
      "content-type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "content-disposition": `attachment; filename="${order.code}.docx"`,
      "cache-control": "no-store",
    },
  });
}
