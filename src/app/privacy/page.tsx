import Link from "next/link";
export default function Page() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-20 text-slate-100">
      <h1 className="text-3xl font-bold capitalize">privacy</h1>
      <p className="mt-4 text-slate-400">TokenPilot documentation for privacy.</p>
      <Link href="/analyze" className="mt-6 inline-block text-cyan-400 underline">Go to Analyzer</Link>
    </main>
  );
}
