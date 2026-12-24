export function PageHeader({ title, action, children }: { title: string; action?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <header className="page-heading mb-8 flex flex-col gap-2">
      <div className="page-title"><h1 className="text-3xl font-semibold">{title}</h1>{action}</div>
      {children && <p className="max-w-[65ch] text-muted-foreground">{children}</p>}
    </header>
  );
}

// For a section whose task isn't done yet. Its owner replaces the whole page.
export function NotBuiltYet({ children }: { children: React.ReactNode }) {
  return (
    <div className="max-w-[65ch] border-l-4 border-saffron pl-4">
      <p className="font-semibold">This section isn&apos;t ready yet.</p>
      <p className="mt-1 text-muted-foreground">{children}</p>
    </div>
  );
}
