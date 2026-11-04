import { Minus, Plus } from "lucide-react";
import type { ReactNode } from "react";
import SupportForm from "./SupportForm";

const questions = [
  {
    question: "Workspace và bảng khác nhau thế nào?",
    answer: "Workspace là nơi tập hợp các bảng của nhóm. Mỗi bảng có thể dành cho một dự án hoặc một quy trình riêng, chẳng hạn như ra mắt sản phẩm hay theo dõi lỗi.",
  },
  {
    question: "Nhóm có thể theo dõi gì trên một thẻ công việc?",
    answer: "Mỗi thẻ có thể ghi người phụ trách, mức ưu tiên và hạn chót. Nhóm có thể dùng checklist để chia nhỏ đầu việc và bình luận ngay trên thẻ để trao đổi.",
  },
  {
    question: "Nhóm phát triển có thể kết nối GitHub không?",
    answer: "Có. TeamflowX hỗ trợ kết nối repository GitHub vào quy trình của nhóm.",
  },
];

export default function FaqSection({ children }: { children: ReactNode }) {
  return (
    <section id="faq" aria-labelledby="faq-heading" className="landing-help-section flex min-h-[calc(100svh-4rem-1px)] scroll-mt-16 flex-col justify-center border-b px-5 py-5 sm:px-8 sm:py-7 lg:px-10">
      <div className="mx-auto w-full max-w-7xl">
        <h2 id="faq-heading" className="mb-4 text-2xl leading-tight font-semibold tracking-tight sm:mb-6 sm:text-4xl">
          Câu hỏi thường gặp
        </h2>
        <div className="grid gap-3 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] md:gap-6 lg:gap-8">
          <div className="grid grid-rows-[auto_1fr] gap-3 md:gap-6">
            <div className="landing-faq-list rounded-xl border">
              {questions.map(({ question, answer }) => (
                <details key={question} className="landing-faq-item group">
                  <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 py-2 text-sm font-semibold sm:px-6 md:min-h-16 md:py-4 md:text-base [&::-webkit-details-marker]:hidden">
                    <span>{question}</span>
                    <span className="landing-faq-toggle grid size-7 shrink-0 place-items-center rounded-md border md:size-8" aria-hidden="true">
                      <Plus className="size-4 group-open:hidden" />
                      <Minus className="hidden size-4 group-open:block" />
                    </span>
                  </summary>
                  <p className="landing-muted px-4 pb-5 text-sm leading-6 sm:px-6">{answer}</p>
                </details>
              ))}
            </div>
            {children}
          </div>
          <SupportForm />
        </div>
      </div>
    </section>
  );
}
