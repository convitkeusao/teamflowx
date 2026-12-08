import { Component, type PropsWithChildren } from "react";

export default class RouteErrorBoundary extends Component<PropsWithChildren, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;

    return (
      <main className="mx-auto grid min-h-dvh max-w-lg content-center justify-items-start gap-4 px-5">
        <h1 className="text-2xl font-semibold">Không thể tải trang</h1>
        <p role="alert" className="text-muted-foreground">Tải lại trang để thử kết nối lại.</p>
        <div className="flex flex-wrap items-center gap-4">
          <button type="button" className="rounded-button bg-primary px-3 py-2 text-sm font-medium text-primary-foreground" onClick={() => window.location.reload()}>
            Tải lại trang
          </button>
          <a href="/" className="text-sm font-medium text-brand-text underline underline-offset-4">Về trang chủ</a>
        </div>
      </main>
    );
  }
}
