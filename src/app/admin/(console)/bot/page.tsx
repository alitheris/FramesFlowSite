import { ActButton, ActForm } from "@/components/admin/Act";
import { Card, Head } from "@/components/admin/Bits";
import { qaRows } from "@/lib/admin";

export const dynamic = "force-dynamic";
export const metadata = { title: "Chat answers" };

export default async function BotPage() {
  const rows = await qaRows();
  return (
    <>
      <Head title="Chat answers" sub="The order chat answers quick questions from this list. A message that contains one of the keywords gets that answer. Time left and credit balance are answered from live data." />
      <div className="adm-cols">
        <div className="adm-stack">
          {rows.map((r) => (
            <Card key={r.id}>
              <ActForm action="bot.save" base={{ id: r.id }} submit="Save answer">
                <div className="field">
                  <label className="label" htmlFor={`q-${r.id}`}>
                    Question
                  </label>
                  <input id={`q-${r.id}`} name="question" className="input" defaultValue={r.question} maxLength={200} />
                </div>
                <div className="field">
                  <label className="label" htmlFor={`k-${r.id}`}>
                    Keywords, separated by commas
                  </label>
                  <input id={`k-${r.id}`} name="keywords" className="input" defaultValue={r.keywords} maxLength={400} />
                </div>
                <div className="field">
                  <label className="label" htmlFor={`a-${r.id}`}>
                    Answer
                  </label>
                  <textarea id={`a-${r.id}`} name="answer" className="textarea" style={{ minHeight: 96 }} defaultValue={r.answer} maxLength={1500} />
                </div>
                <label className="adm-check">
                  <input type="checkbox" name="enabled" defaultChecked={!!r.enabled} /> Answer this question in the chat
                </label>
              </ActForm>
              <div>
                <ActButton body={{ action: "bot.delete", id: r.id }} confirm="Click again to delete">
                  Delete this answer
                </ActButton>
              </div>
            </Card>
          ))}
        </div>
        <Card title="Add an answer">
          <ActForm action="bot.save" submit="Add answer" resetOnOk>
            <div className="field">
              <label className="label" htmlFor="nq">
                Question
              </label>
              <input id="nq" name="question" className="input" maxLength={200} />
            </div>
            <div className="field">
              <label className="label" htmlFor="nk">
                Keywords, separated by commas
              </label>
              <input id="nk" name="keywords" className="input" maxLength={400} placeholder="invoice,receipt,vat" />
            </div>
            <div className="field">
              <label className="label" htmlFor="na">
                Answer
              </label>
              <textarea id="na" name="answer" className="textarea" style={{ minHeight: 96 }} maxLength={1500} />
            </div>
            <input type="hidden" name="enabled" value="on" />
          </ActForm>
        </Card>
      </div>
    </>
  );
}
