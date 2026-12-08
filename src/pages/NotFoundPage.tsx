import SiteFooter from "@/components/layout/SiteFooter";
import { Link } from "react-router-dom";
import { useGetAccountQuery } from "@/features/profile";

export default function NotFoundPage() {
  const { currentData } = useGetAccountQuery();

  return (
    <div className="flex min-h-dvh flex-col">
      <main className="flex flex-1 flex-col py-12 items-center justify-center gap-4 px-6 text-center text-foreground">
        <p className="text-sm font-semibold uppercase tracking-widest text-muted-foreground">
          404
        </p>
        <h1 className="text-2xl font-semibold">Không tìm thấy trang</h1>
        <p className="max-w-md text-muted-foreground">
          Đường dẫn bạn truy cập không tồn tại hoặc đã được thay đổi.
        </p>
        <Link
          to="/"
          className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Về trang chủ
        </Link>
      </main>
      <SiteFooter homeTo={currentData?.user ? "/dashboard" : "/"} />
    </div>
  );
}
