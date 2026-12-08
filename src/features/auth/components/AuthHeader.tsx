import type { ReactNode } from "react";

type Props = { title: ReactNode; description?: string };

export default function AuthHeader({ title, description }: Props) {
  return (
    <header className="mb-7">
      <h1 className="text-[28px] leading-tight font-bold tracking-tight text-foreground">{title}</h1>
      {description && (
        <p className="mt-2 leading-6 break-words text-muted-foreground">{description}</p>
      )}
    </header>
  );
}
