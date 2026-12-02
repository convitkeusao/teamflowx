import { Minus, Plus } from "lucide-react";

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

export default function FaqSection() {
  return (
    <section id="faq" aria-labelledby="faq-heading" className="landing-help-section flex h-[100svh] min-h-[100svh] scroll-mt-0 flex-col justify-center border-0 px-5 py-12 sm:px-8 sm:py-16 lg:px-10">
      <div className="mx-auto w-full max-w-5xl">
        <h2 id="faq-heading" className="mb-10 text-center text-2xl leading-tight font-normal tracking-tight sm:mb-12 sm:text-4xl">
          Câu hỏi thường gặp
        </h2>
        <div className="grid">
          <div className="grid gap-3 md:gap-6">
            <div className="landing-faq-list border-y">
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
          </div>
        </div>
      </div>
    </section>
  );
}
