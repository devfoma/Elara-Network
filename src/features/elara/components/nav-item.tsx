"use client";

interface NavItemProps {
  icon: React.ReactNode;
  label: string;
  active: boolean;
  onClick: () => void;
}

export function NavItem({ icon, label, active, onClick }: NavItemProps) {
  return (
    <button
      onClick={onClick}
      className={`flex flex-col items-center justify-center flex-1 py-2 min-h-[56px] transition-all active:scale-95 ${
        active ? "text-[#6b4fa0]" : "text-[#b0b0c0]"
      }`}
    >
      <div
        className={`flex items-center justify-center w-10 h-7 rounded-full mb-0.5 transition-all ${
          active ? "bg-[#ede8f8]" : ""
        }`}
      >
        {icon}
      </div>
      <span
        className={`text-[9px] font-bold tracking-widest uppercase ${
          active ? "text-[#6b4fa0]" : "text-[#b0b0c0]"
        }`}
      >
        {label}
      </span>
    </button>
  );
}
