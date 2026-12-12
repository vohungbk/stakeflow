export function PageHeader({ title, description }: { title: string; description: string }) {
  return (
    <div className="mb-4 flex flex-col gap-2 lg:mb-6">
      <h1 className="text-[2rem] leading-10 font-bold tracking-tight">{title}</h1>
      <p className="text-muted-foreground">{description}</p>
    </div>
  );
}
