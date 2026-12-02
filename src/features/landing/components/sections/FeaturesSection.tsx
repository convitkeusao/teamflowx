import type { PointerEvent } from "react";

const features = [
  {
    title: "Luồng Kanban",
    description: "Nắm nhanh việc đang chờ, đang làm và đã hoàn tất.",
  },
  {
    title: "Workspace dự án",
    description: "Sắp xếp bảng theo dự án hoặc theo nhóm phụ trách.",
  },
  {
    title: "Phân công rõ ràng",
    description: "Người phụ trách, ưu tiên và hạn chót luôn cạnh nhau.",
  },
  {
    title: "Trao đổi theo ngữ cảnh",
    description: "Checklist và bình luận bám sát từng công việc.",
  },
  {
    title: "Tiến độ dự án",
    description: "Tổng quan theo trạng thái, thành viên và hạn chót.",
  },
  {
    title: "Ưu tiên việc cần làm",
    description: "Dựa vào mức ưu tiên và hạn chót để chọn việc tiếp theo.",
  },
  {
    title: "Kéo thả thẻ",
    description: "Chuyển công việc sang cột khác khi trạng thái thay đổi.",
  },
  {
    title: "Chế độ danh sách",
    description: "Xem công việc theo từng hàng để dễ đọc và so sánh.",
  },
  {
    title: "Bộ lọc công việc",
    description: "Thu gọn bảng để tập trung vào những thẻ cần xem.",
  },
  {
    title: "Checklist",
    description: "Chia một công việc thành các bước nhỏ và đánh dấu từng bước đã xong.",
  },
  {
    title: "Việc của tôi",
    description: "Xem những công việc được giao cho bạn ở cùng một nơi.",
  },
  {
    title: "Ảnh bìa công việc",
    description: "Dùng ảnh bìa để nhận ra từng thẻ khi lướt qua bảng.",
  },
];

const openSlots = [1, 2, 5, 6, 7, 10, 12, 15, 16, 20, 21, 23];
const featureTiles: ((typeof features)[number] | null)[] = [...features];
for (const slot of openSlots) {
  featureTiles.splice(slot, 0, null);
}

const hoverColors = ["#bde9ff", "#f8c4e4", "#d9bdf9", "#acf2c2", "#ffe5a6", "#c2d1ff"];

function clearFeatureNeighbors(grid: HTMLElement | null) {
  grid?.querySelectorAll("[data-tool-neighbor]").forEach((tile) => {
    tile.removeAttribute("data-tool-neighbor");
  });
}

function colorFeatureTile(event: PointerEvent<HTMLLIElement>) {
  if (event.pointerType !== "mouse") return;

  const tile = event.currentTarget;
  const grid = tile.parentElement;
  if (!grid) return;

  const { style } = tile;
  const previous = style.getPropertyValue("--tool-hover-color");
  const choices = hoverColors.filter((color) => color !== previous);
  const color = choices[Math.floor(Math.random() * choices.length)];
  style.setProperty("--tool-hover-color", color);
  grid.style.setProperty("--tool-neighbor-color", color);

  clearFeatureNeighbors(grid);
  const columns = Number(getComputedStyle(grid).getPropertyValue("--tool-columns"));
  const visibleTiles = Array.from(grid.children).filter((child) => child.getClientRects().length > 0);
  const index = visibleTiles.indexOf(tile);
  const column = index % columns;

  visibleTiles[index - columns]?.setAttribute("data-tool-neighbor", "vertical");
  visibleTiles[index + columns]?.setAttribute("data-tool-neighbor", "vertical");
  if (column > 0) visibleTiles[index - 1]?.setAttribute("data-tool-neighbor", "horizontal");
  if (column < columns - 1) visibleTiles[index + 1]?.setAttribute("data-tool-neighbor", "horizontal");
}

function leaveFeatureTile(event: PointerEvent<HTMLLIElement>) {
  if (event.pointerType === "mouse") clearFeatureNeighbors(event.currentTarget.parentElement);
}

export default function FeaturesSection() {
  return (
    <section
      id="features"
      aria-labelledby="features-heading"
      className="landing-tools-section flex h-[100svh] min-h-[100svh] scroll-mt-0 flex-col justify-center px-5 py-6 sm:px-8 sm:py-5 lg:px-10"
    >
      <div className="mx-auto w-full max-w-5xl">
        <header className="mb-5 text-center sm:mb-7">
          <h2
            id="features-heading"
            className="mx-auto max-w-5xl text-[clamp(1.875rem,4.5vw,3rem)] leading-[1.08] font-normal tracking-[-0.04em]"
          >
            <span className="block">
              Ít chuyển ngữ cảnh hơn.
            </span>{" "}
            <span className="block">
              Nhiều việc hoàn thành hơn.
            </span>
          </h2>
        </header>

        <ul className="landing-tool-matrix" role="list">
          {featureTiles.map((feature, slot) => {
            if (!feature) {
              return (
                <li
                  key={slot}
                  className="landing-tool-card landing-tool-card--empty"
                  aria-hidden="true"
                  onPointerEnter={colorFeatureTile}
                  onPointerLeave={leaveFeatureTile}
                >
                  <div className="landing-tool-card-face" />
                </li>
              );
            }

            const { title, description } = feature;
            return (
              <li
                key={title}
                className="landing-tool-card"
                onPointerEnter={colorFeatureTile}
                onPointerLeave={leaveFeatureTile}
              >
                <div className="landing-tool-card-face">
                  <h3 className="text-sm font-semibold">{title}</h3>
                  <p className="landing-muted mt-1 text-xs leading-[1.4]">{description}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
