import { Button } from "@/components/ui/button";
import { useEffect, useRef, useState } from "react";
import { MessageCircle, Pause, Play } from "lucide-react";

type CommentTone = "blue" | "green" | "purple" | "amber";

type SampleComment = {
  author: string;
  initials: string;
  message: string;
  tone: CommentTone;
};

const sampleComments: SampleComment[] = [
  {
    author: "Linh Nguyễn",
    initials: "LN",
    message: "Nhìn bảng Kanban là mình biết ngay việc nào đang làm và việc nào đã xong.",
    tone: "blue",
  },
  {
    author: "An Minh",
    initials: "AM",
    message: "Mình thích có thể xem tiến độ cả nhóm mà không cần nhắn hỏi từng người.",
    tone: "green",
  },
  {
    author: "Quân Nguyễn",
    initials: "QN",
    message: "Xem pull request ngay trong công việc giúp mình đỡ phải chuyển qua lại giữa các tab.",
    tone: "purple",
  },
  {
    author: "Hà Nguyễn",
    initials: "HN",
    message: "Mời đồng đội qua email rất tiện. Cả nhóm vào cùng một workspace là bắt đầu được ngay.",
    tone: "amber",
  },
];

function CommentGroup({
  duplicate = false,
  offset = 0,
}: {
  duplicate?: boolean;
  offset?: number;
}) {
  const comments = [
    ...sampleComments.slice(offset),
    ...sampleComments.slice(0, offset),
  ];

  return (
    <ul
      className={`landing-comment-group${duplicate ? " landing-comment-group--clone" : ""}`}
      aria-hidden={duplicate}
    >
      {comments.map(({ author, initials, message, tone }) => (
        <li
          key={`${duplicate ? "duplicate-" : ""}${author}`}
          className="landing-comment-item"
        >
          <span className={`landing-comment-avatar landing-comment-avatar--${tone}`} aria-hidden="true">
            {initials}
          </span>
          <div className="min-w-0">
            <p className="landing-comment-attribution">
              <strong>{author}</strong>
            </p>
            <p className="landing-comment-message">
              “{message}”
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}

export default function CommentTicker() {
  const [isPaused, setIsPaused] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const observer = new IntersectionObserver(([entry]) => setIsVisible(entry.isIntersecting));
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  return (
    <section ref={sectionRef} id="comments" className="landing-comment-ticker scroll-mt-16" aria-labelledby="landing-comments-label">
      <h2 id="landing-comments-label" className="landing-comment-label">
        <MessageCircle className="size-4" aria-hidden="true" />
        <span>Đánh giá</span>
      </h2>
      <div className="landing-comment-rows" role="region" aria-label="Danh sách đánh giá mẫu" tabIndex={0}>
        {[0, 1, 2].map((row) => (
          <div
            key={row}
            className={`landing-comment-viewport landing-comment-viewport--row-${row + 1}`}
          >
            <div className={`landing-comment-track${isPaused || !isVisible ? " landing-comment-track--paused" : ""}`}>
              <CommentGroup offset={row} />
              <CommentGroup duplicate offset={row} />
            </div>
          </div>
        ))}
      </div>
      <Button
        type="button"
        variant="outline" className="landing-comment-pause"
        aria-label={isPaused ? "Tiếp tục cuộn đánh giá" : "Tạm dừng cuộn đánh giá"}
        onClick={() => setIsPaused((paused) => !paused)}
      >
        {isPaused ? <Play className="size-4" aria-hidden="true" /> : <Pause className="size-4" aria-hidden="true" />}
      </Button>
    </section>
  );
}
