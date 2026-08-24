export default function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-4 lg:px-8 pt-6 pb-4">
      <div>
        <h1 className="font-sans text-white text-xl lg:text-2xl">{title}</h1>
        {subtitle && <p className="text-zinc-500 text-xs mt-1 font-sans">{subtitle}</p>}
      </div>
      {actions && <div className="flex items-center gap-2 flex-wrap">{actions}</div>}
    </div>
  );
}
