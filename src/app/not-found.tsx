import Link from "next/link";

export default function RootNotFound() {
  return (
    <section className="mx-auto max-w-lg rounded-2xl border border-slate-800 bg-slate-900/50 p-8 text-center">
      <p className="text-5xl font-bold text-emerald-400">404</p>
      <h1 className="mt-3 text-2xl font-bold text-white">Page not found</h1>
      <p className="mt-2 text-sm text-slate-300">
        The page you are looking for does not exist or has moved.
      </p>
      <Link
        href="/es"
        className="mt-6 inline-block rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-emerald-400"
      >
        Back to home
      </Link>
    </section>
  );
}
