import Link from "next/link";
import { ChatPanel } from "@/components/order/ChatPanel";
import { ReelRunner } from "@/components/order/ReelRunner";
import { requireUser } from "@/lib/auth";
import { FIRST_MESSAGE, seedWelcome } from "@/lib/bot";
import { chatState } from "@/lib/chatstate";
import { background } from "@/lib/background";
import { runPurge } from "@/lib/orders";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({ title: "Order a video", description: "Order a video from FramesFlow in the order chat.", path: "/order", noindex: true });
export const dynamic = "force-dynamic";

const STEPS = [
  ["Send the first message", "The chat opens the order form."],
  ["Fill in the form", "Topic, length, voiceover link and footage mix."],
  ["Watch the timer", "It starts when you submit. The video arrives by email."],
];

export default async function OrderPage() {
  const user = await requireUser("/order");
  await seedWelcome(user.id);
  background(runPurge());
  const state = await chatState(user);
  const hasPlan = !!state.planName;
  return (
    <div className="ord">
      <header className="ord-head">
        <h1>Order a video</h1>
        <p>Start in the chat. Your timer begins when you submit the order form, and a person reviews every video before it reaches you.</p>
      </header>
      <ol className="ord-steps" aria-label="How an order works">
        {STEPS.map(([t, d]) => (
          <li key={t}>
            <div>
              <b>{t}</b>
              <span>{d}</span>
            </div>
          </li>
        ))}
      </ol>
      <div className="ord-grid">
        <ChatPanel initial={state} firstMessage={FIRST_MESSAGE} />
        <aside className="ord-side" aria-label="Order summary">
          <section className="side-card" aria-label="Balance">
            <span className="side-label">Credit balance</span>
            <span className="side-num num">{state.credits}</span>
            <p className="side-sub">{hasPlan ? `${state.planName} plan` : "No active plan"}</p>
            <div className="side-actions">
              <Link href="/pricing" className="btn btn-ink btn-sm">
                <span className="btn-label">{hasPlan ? "Add credits" : "Choose a plan"}</span>
              </Link>
              <Link href="/credits" className="btn btn-line btn-sm">
                <span className="btn-label">How credits work</span>
              </Link>
            </div>
          </section>
          <ReelRunner />
        </aside>
      </div>
    </div>
  );
}
