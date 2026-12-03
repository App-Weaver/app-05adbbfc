import Link from "next/link";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-gradient-to-br from-indigo-50 via-white to-sky-50 px-4">
      <Link href="/" className="text-lg font-bold text-slate-900">
        Rails <span className="text-indigo-600">→</span> .NET Rosetta
      </Link>
      {children}
    </div>
  );
}
