export default function EmptyState({ icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center text-center px-8 py-16 gap-3">
      {icon && (
        <div className="w-16 h-16 rounded-full border border-[#d4b38a]/30 bg-[#d4b38a]/5 flex items-center justify-center text-[#d4b38a] mb-1">
          {icon}
        </div>
      )}
      <p className="tit text-white text-base">{title}</p>
      {description && <p className="text-zinc-500 text-xs leading-relaxed max-w-[240px]">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
