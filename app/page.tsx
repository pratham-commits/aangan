import Link from "next/link";

export default function HomePage() {
  return (
    <div className="mx-auto max-w-[1200px] px-6 py-8 md:px-8">
      <header className="flex items-baseline justify-between border-b border-rule pb-4">
        <p className="font-display text-[22px] italic">Aangan</p>
        <nav className="flex gap-6 text-sm text-ink-2">
          <Link href="/demo" className="text-indigo underline-offset-4 hover:underline">
            Demo family
          </Link>
          <Link href="/login" className="text-indigo underline-offset-4 hover:underline">
            Sign in
          </Link>
        </nav>
      </header>

      <main className="grid gap-12 py-16 md:grid-cols-12 md:gap-8">
        <section className="md:col-span-7">
          <h1 className="font-display text-[40px] leading-[1.05] tracking-[-0.03em] md:text-[64px] md:leading-[1.02]">
            Every family has stories that disappear in one generation.
          </h1>
          <p className="mt-8 max-w-[60ch] text-[20px] leading-[30px] text-ink-2">
            Aangan talks to your grandparents in their own language, keeps their
            stories in their real voice, and lets the whole family talk across
            languages.
          </p>
          <div className="mt-10 flex flex-wrap items-center gap-4">
            <Link
              href="/login"
              className="inline-flex h-12 items-center bg-sindoor px-5 text-[15px] font-medium text-[#fff8f0]"
            >
              Start your family&apos;s Aangan
            </Link>
            <Link href="/demo" className="text-indigo underline-offset-4 hover:underline">
              Open the demo family
            </Link>
          </div>
        </section>
        <aside className="md:col-span-5">
          <div className="border border-rule bg-card p-6 shadow-lift">
            <p className="label-strip">Courtyard · not yet seeded</p>
            <p className="mt-4 font-display text-[28px] leading-8">
              The archive stays empty until a real recording exists.
            </p>
            <p className="mt-4 text-ink-2">
              Aangan never invents a family member&apos;s words, and never clones a
              family member&apos;s voice. The interviewer speaks in a labelled
              voice of its own.
            </p>
          </div>
        </aside>
      </main>

      <section className="border-t border-rule py-12">
        <ol className="space-y-10">
          <li className="grid gap-4 md:grid-cols-12">
            <span className="font-display text-[64px] leading-none text-ink-3 md:col-span-2">01</span>
            <div className="md:col-span-8">
              <h2 className="font-display text-[28px]">It asks the questions you never got to.</h2>
              <p className="mt-2 max-w-[60ch] text-ink-2">
                A patient interviewer that speaks Gujarati, Tamil, Bengali and
                eight more, and follows up on what was just said.
              </p>
            </div>
          </li>
          <li className="grid gap-4 md:grid-cols-12">
            <span className="font-display text-[64px] leading-none text-ink-3 md:col-span-2">02</span>
            <div className="md:col-span-8">
              <h2 className="font-display text-[28px]">It keeps her real voice.</h2>
              <p className="mt-2 max-w-[60ch] text-ink-2">
                Never a clone. Every story is her own recording, subtitled in
                your language.
              </p>
            </div>
          </li>
          <li className="grid gap-4 md:grid-cols-12">
            <span className="font-display text-[64px] leading-none text-ink-3 md:col-span-2">03</span>
            <div className="md:col-span-8">
              <h2 className="font-display text-[28px]">It lets you talk today.</h2>
              <p className="mt-2 max-w-[60ch] text-ink-2">
                Speak in English; she hears Gujarati. She replies; you hear
                English.
              </p>
            </div>
          </li>
        </ol>
      </section>

      <footer className="border-t border-rule py-8">
        <p className="label-strip">
          Built on Sarvam — Saaras · Bulbul · Sarvam 105B · Prism · Mayura ·
          Sarvam Translate · Vision · Embeddings
        </p>
      </footer>
    </div>
  );
}
