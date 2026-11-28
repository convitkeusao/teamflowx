import { useState, type FormEvent } from "react";

const supportUrl = import.meta.env.VITE_SUPPORT_FORM_URL?.trim();

export default function SupportForm() {
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supportUrl || status === "sending") return;

    const form = event.currentTarget;
    const fields = new FormData(form);
    fields.set("subject", "Hỗ trợ TeamflowX");
    setStatus("sending");

    try {
      const response = await fetch(supportUrl, {
        method: "POST",
        body: fields,
        headers: { Accept: "application/json" },
      });
      if (!response.ok) throw new Error();
      form.reset();
      setStatus("sent");
    } catch {
      setStatus("error");
    }
  }

  return (
    <section id="support" aria-labelledby="support-heading" className="landing-support-panel scroll-mt-20 rounded-xl border p-4 lg:p-6">
      <h3 id="support-heading" className="text-xl font-semibold tracking-tight">Bạn cần hỗ trợ?</h3>
      <form className="mt-3 grid gap-3 lg:mt-5 lg:gap-5" onSubmit={handleSubmit} aria-describedby="support-status" aria-busy={status === "sending"}>
        <label className="grid gap-2 text-sm font-medium">
          Email phản hồi
          <input name="email" type="email" autoComplete="email" required className="landing-support-field h-11 w-full min-w-0 rounded-md border px-3 text-base sm:text-sm" />
        </label>
        <label className="grid gap-2 text-sm font-medium">
          Nội dung cần hỗ trợ
          <textarea name="message" required rows={3} maxLength={1000} className="landing-support-field min-h-20 w-full resize-y rounded-md border px-3 py-2 text-base sm:text-sm lg:min-h-24" />
        </label>
        <button type="submit" disabled={!supportUrl || status === "sending"} className="landing-primary-button min-h-11 px-5 text-sm font-semibold sm:justify-self-start">
          {status === "sending" ? "Đang gửi…" : "Gửi yêu cầu"}
        </button>
        <p id="support-status" role="status" className="landing-muted text-sm empty:hidden">
          {!supportUrl && "Kênh tiếp nhận hỗ trợ đang được thiết lập."}
          {status === "sent" && "Đã gửi yêu cầu hỗ trợ."}
          {status === "error" && "Chưa gửi được yêu cầu. Vui lòng thử lại."}
        </p>
      </form>
    </section>
  );
}
