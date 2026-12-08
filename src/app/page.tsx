import Image from "next/image";
import Link from "next/link";
import { PublicHeader } from "@/components/PublicHeader";
import { PublicFooter } from "@/components/PublicFooter";
import { PropertyShowcase } from "@/components/PropertyShowcase";
import { KeyHandoverIllustration } from "@/components/illustrations/KeyHandoverIllustration";
import { FamilyMoveInIllustration } from "@/components/illustrations/FamilyMoveInIllustration";
import { Testimonials } from "@/components/Testimonials";
import { Reveal } from "@/components/Reveal";

const steps = [
  {
    title: "Submit your address",
    body:
      "Tell us about your property in under 5 minutes — address, condition, and why you're selling. No showings, no cleaning, no repairs.",
  },
  {
    title: "We calculate your guaranteed offer",
    body:
      "Our team pencils the after-repair value and rehab cost, then caps your offer at 20% below market value — whichever is lower, so you're always protected.",
  },
  {
    title: "Investors compete. You win.",
    body:
      "Your deal goes live to our vetted investor network, who bid against each other to win the contract. Your offer never drops — it can only get you paid faster.",
  },
];

const trustStats = [
  { value: "11 days", label: "Average time to close" },
  { value: "2,400+", label: "Vetted investors nationwide" },
  { value: "$186M+", label: "In competitive offers generated" },
  { value: "0%", label: "Commission charged to sellers" },
];

const investorSteps = [
  {
    title: "Build your Smart Buy Box",
    body:
      "Set your target markets by zip, county, or city, plus property type, condition, and price range — the criteria we use to match and score deals for you.",
  },
  {
    title: "Get matched deals",
    body:
      "Pre-vetted, pre-calculated deals land in your marketplace feed ranked by fit — no more scrolling listing sites hoping something pencils.",
  },
  {
    title: "Win in a live auction",
    body:
      "Bid against other verified investors in a transparent, ascending auction. You only pay the 6% platform fee if you win.",
  },
];

export default function Home() {
  return (
    <>
      <PublicHeader />
      <main className="flex-1">
        <section className="relative overflow-hidden bg-[#FBF6EE]">
          <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 pb-14 pt-4 sm:px-6 lg:grid-cols-2 lg:gap-14 lg:px-8 lg:pb-24 lg:pt-10">
            <div className="relative order-first mx-auto w-full max-w-md lg:order-last lg:h-[600px] lg:max-w-none">
              <div className="relative h-64 overflow-hidden rounded-b-[22px] rounded-t-[180px] sm:h-80 lg:absolute lg:right-10 lg:top-2.5 lg:h-[580px] lg:w-[470px] lg:rounded-b-[28px] lg:rounded-t-[235px]">
                <Image
                  src="/images/seller-new-keys.jpg"
                  alt="A happy couple holding up the keys to their new home"
                  fill
                  priority
                  sizes="(min-width: 1024px) 470px, 100vw"
                  className="object-cover"
                />
              </div>

              <div className="absolute left-2.5 top-[110px] hidden items-center gap-2.5 rounded-[14px] bg-white px-4 py-3 text-sm font-semibold text-[#10172E] shadow-[0_14px_34px_rgba(16,23,46,0.16)] lg:flex">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#DDF5E8] text-[#11683F]" aria-hidden="true">
                  ✓
                </span>
                Offer in as little as 24 hours
              </div>
              <div className="absolute right-0 top-[300px] hidden items-center gap-2.5 rounded-[14px] bg-white px-4 py-3 text-sm font-semibold text-[#10172E] shadow-[0_14px_34px_rgba(16,23,46,0.16)] lg:flex">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#FDE7DC] text-[#B8461A]" aria-hidden="true">
                  ✓
                </span>
                Close in 7–11 days
              </div>
              <div className="absolute -bottom-5 left-3 rounded-xl bg-white px-4 py-2.5 shadow-[0_14px_34px_rgba(16,23,46,0.16)] lg:bottom-10 lg:left-8 lg:px-5 lg:py-4">
                <p className="text-[11px] tracking-[0.08em] text-[#6B7391] lg:text-xs">EXAMPLE GUARANTEED OFFER</p>
                <p className="font-display text-2xl text-[#142A70] lg:text-3xl">$312,000</p>
              </div>
            </div>

            <div>
              <p className="text-xs font-bold tracking-[0.14em] text-[#B8461A] lg:text-[13px]">REAL ESTATE MARKETPLACE</p>
              <h1 className="mt-3 font-display text-4xl font-semibold leading-[1.05] tracking-[-0.01em] text-[#142A70] sm:text-5xl lg:mt-4 lg:text-[64px]">
                Selling your home should feel like <em className="text-[#D9531E]">good news.</em>
              </h1>
              <p className="mt-4 max-w-[540px] text-base leading-relaxed text-[#3B4460] lg:mt-5 lg:text-[19px]">
                Get a guaranteed cash offer, then let vetted investors compete for your home. No repairs, no
                showings, no commissions.
              </p>

              <form
                action="/sell"
                className="mt-6 flex max-w-[600px] flex-col gap-2 sm:flex-row sm:gap-0 sm:rounded-full sm:bg-white sm:p-1.5 sm:shadow-[0_10px_30px_rgba(16,23,46,0.10)] lg:mt-8"
              >
                <label htmlFor="hero-address" className="sr-only">
                  Property address
                </label>
                <input
                  id="hero-address"
                  type="text"
                  placeholder="Enter your property address"
                  className="h-14 w-full rounded-full border border-[#E3DCCF] bg-white px-5 text-base text-[#10172E] outline-none focus:border-[#203D9E] focus:ring-2 focus:ring-[#203D9E]/15 sm:h-auto sm:border-0 sm:bg-transparent sm:focus:ring-0 lg:text-[17px]"
                />
                <button
                  type="submit"
                  className="h-14 whitespace-nowrap rounded-full bg-[#E2531F] px-7 text-lg font-bold text-white transition hover:bg-[#C8451A] lg:text-[17px]"
                >
                  Get my offer
                </button>
              </form>
              <p className="mt-3 text-sm text-[#4A5370]">Free. No obligation. Offer in as little as 24 hours.</p>
              <a href="#reviews" className="mt-4 inline-flex items-center gap-3 text-[15px] text-[#3B4460] hover:text-[#142A70]">
                <span className="text-lg tracking-[2px] text-[#E2A21F]" aria-hidden="true">
                  ★★★★★
                </span>
                <span>See what our sellers and investors are saying ↓</span>
              </a>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <Reveal>
              <Link
                href="/sell"
                className="group block overflow-hidden rounded-2xl border border-ink-100 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
              >
                <div className="relative h-48 w-full overflow-hidden">
                  <Image
                    src="/images/seller-new-keys.jpg"
                    alt="Happy couple holding keys to their new home"
                    fill
                    sizes="(min-width: 640px) 50vw, 100vw"
                    className="object-cover brightness-110 saturate-110 transition duration-500 group-hover:scale-110 group-hover:brightness-125"
                  />
                </div>
                <div className="p-6">
                  <p className="text-xs font-semibold uppercase tracking-wide text-brand-600">Selling a house?</p>
                  <h3 className="mt-1 text-xl font-bold text-ink-900">Get a guaranteed cash offer</h3>
                  <p className="mt-2 text-sm text-ink-600">
                    Real sellers are getting offers in under 24 hours — no repairs, no showings, no commissions.
                  </p>
                  <span className="mt-4 inline-block text-sm font-semibold text-brand-600 group-hover:underline">
                    Get My Cash Offer →
                  </span>
                </div>
              </Link>
            </Reveal>
            <Reveal delay={120}>
              <Link
                href="/investors"
                className="group block overflow-hidden rounded-2xl border border-ink-100 bg-ink-950 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
              >
                <div className="relative h-48 w-full overflow-hidden">
                  <Image
                    src="/images/investor-closing-deal.jpg"
                    alt="Investors reviewing and signing a property deal"
                    fill
                    sizes="(min-width: 640px) 50vw, 100vw"
                    className="object-cover brightness-110 saturate-110 transition duration-500 group-hover:scale-110 group-hover:brightness-125"
                  />
                </div>
                <div className="p-6">
                  <p className="text-xs font-semibold uppercase tracking-wide text-brand-400">Buying properties?</p>
                  <h3 className="mt-1 text-xl font-bold text-white">Win deals in live auctions</h3>
                  <p className="mt-2 text-sm text-ink-300">
                    Verified investors are bidding on matched deals right now — see what&apos;s live and build your
                    buy box.
                  </p>
                  <span className="mt-4 inline-block text-sm font-semibold text-brand-400 group-hover:underline">
                    Explore For Investors →
                  </span>
                </div>
              </Link>
            </Reveal>
          </div>
        </section>

        <section className="border-y border-ink-100 bg-white py-10">
          <div className="mx-auto grid max-w-7xl grid-cols-2 gap-6 px-4 sm:px-6 md:grid-cols-4 lg:px-8">
            {trustStats.map((s, i) => (
              <Reveal key={s.label} delay={i * 80} className="text-center">
                <div className="text-3xl font-extrabold text-ink-900">{s.value}</div>
                <div className="mt-1 text-sm text-ink-500">{s.label}</div>
              </Reveal>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-2">
            <Reveal>
              <span className="inline-flex items-center gap-2 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
                A moment worth celebrating
              </span>
              <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-ink-900 sm:text-4xl">
                Real families, handed real keys
              </h2>
              <p className="mt-4 text-lg text-ink-600">
                Behind every offer is a family ready for what&apos;s next — cash in hand, keys passed over, and
                a fresh start that didn&apos;t take months of showings and stress to get to.
              </p>
            </Reveal>
            <Reveal delay={120} className="overflow-hidden rounded-3xl shadow-xl">
              <FamilyMoveInIllustration className="h-full w-full" />
            </Reveal>
          </div>
        </section>

        <section id="reviews" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <Reveal className="mx-auto max-w-2xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full bg-cash-100 px-3 py-1 text-xs font-semibold text-cash-700">
              ♥ Loved by our community
            </span>
            <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-ink-900 sm:text-4xl">
              Real people, real stories
            </h2>
            <p className="mt-4 text-lg text-ink-600">
              Hear from the homeowners who sold fast and the investors who found their next deal.
            </p>
          </Reveal>
          <div className="mt-12">
            <Testimonials />
          </div>
        </section>

        <section id="how-it-works" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-extrabold tracking-tight text-ink-900 sm:text-4xl">How OfferLup works</h2>
            <p className="mt-4 text-lg text-ink-600">
              Three simple steps between you and a fast, competitive, guaranteed cash offer.
            </p>
          </div>

          <div className="mt-14 grid grid-cols-1 items-center gap-12 lg:grid-cols-2">
            <Reveal className="overflow-hidden rounded-3xl shadow-xl">
              <KeyHandoverIllustration className="h-full w-full" />
            </Reveal>
            <div className="grid grid-cols-1 gap-8">
              {steps.map((step, i) => (
                <Reveal key={step.title} delay={i * 100} className="relative rounded-2xl border border-ink-100 p-8">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-600 text-sm font-bold text-white">
                    {i + 1}
                  </span>
                  <h3 className="mt-5 text-lg font-bold text-ink-900">{step.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-ink-600">{step.body}</p>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full bg-cash-100 px-3 py-1 text-xs font-semibold text-cash-700">
              LIVE ON THE MARKETPLACE
            </span>
            <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-ink-900 sm:text-4xl">
              Real deals, happening right now
            </h2>
            <p className="mt-4 text-lg text-ink-600">
              A look at properties currently in our pipeline. Exact addresses stay private until a seller is
              under contract — investors see the full picture once they&apos;re verified.
            </p>
          </div>
          <div className="mt-12">
            <PropertyShowcase limit={6} />
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-2">
            <Reveal className="relative aspect-[4/3] w-full overflow-hidden rounded-3xl shadow-xl">
              <Image
                src="/images/seller-new-keys.jpg"
                alt="Happy couple moving into their new home after selling"
                fill
                sizes="(min-width: 1024px) 50vw, 100vw"
                className="animate-kenburns object-cover brightness-110 saturate-110"
              />
            </Reveal>
            <div>
              <h2 className="text-3xl font-extrabold tracking-tight text-ink-900 sm:text-4xl">
                From &quot;I need to sell&quot; to keys handed over
              </h2>
              <p className="mt-4 text-lg text-ink-600">
                No open houses, no repair punch lists, no waiting on buyer financing. Sellers tell us about the
                property once — our team and our investor network handle the rest.
              </p>
              <ul className="mt-6 space-y-3 text-ink-700">
                <li className="flex gap-3"><span className="text-cash-600">✓</span> Close on your timeline, often in under two weeks</li>
                <li className="flex gap-3"><span className="text-cash-600">✓</span> Sell as-is — no repairs, no cleaning, no staging</li>
                <li className="flex gap-3"><span className="text-cash-600">✓</span> Your offer is locked in before investors ever bid</li>
              </ul>
            </div>
          </div>
        </section>

        <section className="bg-ink-900 py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-2">
              <div>
                <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                  Here&apos;s the math behind every offer
                </h2>
                <p className="mt-4 text-lg text-ink-300">
                  Your offer is calculated transparently, and it&apos;s the <strong className="text-white">lower</strong> of
                  two numbers — so you&apos;re always protected on the downside, and the competitive auction only
                  helps you capture more upside.
                </p>
                <dl className="mt-8 space-y-6">
                  <div>
                    <dt className="font-semibold text-white">Option A — Flip Math</dt>
                    <dd className="text-ink-300">After Repair Value (ARV) minus estimated rehab cost</dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-white">Option B — Market Safeguard</dt>
                    <dd className="text-ink-300">80% of your home&apos;s estimated value from public property records (a 20% market discount cap)</dd>
                  </div>
                </dl>
              </div>

              <div className="rounded-2xl bg-ink-800 p-8">
                <h3 className="text-sm font-semibold text-ink-300">Example Offer Calculation</h3>
                <div className="mt-4 space-y-3 text-sm">
                  <div className="flex justify-between text-ink-300">
                    <span>After Repair Value</span>
                    <span className="text-white">$410,000</span>
                  </div>
                  <div className="flex justify-between text-ink-300">
                    <span>− Rehab Cost</span>
                    <span className="text-white">$62,000</span>
                  </div>
                  <div className="flex justify-between border-t border-ink-700 pt-3 font-semibold text-white">
                    <span>= Flip Math Offer</span>
                    <span>$348,000</span>
                  </div>
                  <div className="flex justify-between pt-4 text-ink-300">
                    <span>Estimated Value</span>
                    <span className="text-white">$390,000</span>
                  </div>
                  <div className="flex justify-between border-t border-ink-700 pt-3 font-semibold text-white">
                    <span>× 80% = Market Safeguard</span>
                    <span>$312,000</span>
                  </div>
                  <div className="mt-4 flex justify-between rounded-lg bg-cash-500/10 p-4 text-base font-bold text-cash-400">
                    <span>Your Guaranteed Offer (lower)</span>
                    <span>$312,000</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ----- Investor-focused lower portion, mirroring the seller section above ----- */}

        <section className="relative overflow-hidden bg-ink-950">
          <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 py-20 sm:px-6 lg:grid-cols-2 lg:px-8 lg:py-28">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full bg-brand-500/10 px-3 py-1 text-xs font-semibold text-brand-400">
                FOR INVESTORS
              </span>
              <h2 className="mt-5 text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
                Off-market deal flow, <span className="text-brand-400">matched to your buy box</span>
              </h2>
              <p className="mt-5 max-w-xl text-lg text-ink-300">
                Stop scrolling listing sites. We pre-vet sellers, pre-calculate deal economics, and push matched
                deals straight to you — then let you win them in a transparent live auction.
              </p>
              <div className="mt-8 flex flex-wrap gap-4">
                <Link
                  href="/signup"
                  className="rounded-xl bg-brand-600 px-6 py-4 text-base font-semibold text-white shadow-sm hover:bg-brand-500"
                >
                  Create Investor Account →
                </Link>
                <Link
                  href="/investors"
                  className="rounded-xl border border-ink-700 px-6 py-4 text-base font-semibold text-white hover:bg-ink-900"
                >
                  See how it works
                </Link>
              </div>
            </div>
            <Reveal className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl shadow-xl">
              <Image
                src="/images/investor-closing-deal.jpg"
                alt="Investors closing on a matched deal"
                fill
                sizes="(min-width: 1024px) 50vw, 100vw"
                className="animate-kenburns object-cover brightness-110 saturate-110"
              />
            </Reveal>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-extrabold tracking-tight text-ink-900 sm:text-4xl">How investing works</h2>
            <p className="mt-4 text-lg text-ink-600">Three steps between you and a matched, vetted deal.</p>
          </div>

          <div className="mt-14 grid grid-cols-1 gap-10 md:grid-cols-3">
            {investorSteps.map((step, i) => (
              <Reveal key={step.title} delay={i * 100} className="relative rounded-2xl border border-ink-100 p-8">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-600 text-sm font-bold text-white">
                  {i + 1}
                </span>
                <h3 className="mt-5 text-lg font-bold text-ink-900">{step.title}</h3>
                <p className="mt-2 text-sm leading-6 text-ink-600">{step.body}</p>
              </Reveal>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-6 rounded-3xl border border-ink-100 bg-white p-10 shadow-sm sm:p-16 lg:grid-cols-2 lg:gap-10">
            <div className="rounded-2xl bg-brand-600 p-8 text-center sm:p-10 lg:text-left">
              <h2 className="text-2xl font-extrabold text-white sm:text-3xl">Ready to see your offer?</h2>
              <p className="mt-3 text-brand-100">It takes less than 5 minutes, and there&apos;s zero obligation to accept.</p>
              <Link
                href="/sell"
                className="mt-6 inline-block rounded-xl bg-white px-6 py-3 text-sm font-bold text-brand-700 shadow-sm hover:bg-brand-50"
              >
                Get My Cash Offer →
              </Link>
            </div>
            <div className="rounded-2xl bg-ink-950 p-8 text-center sm:p-10 lg:text-left">
              <h2 className="text-2xl font-extrabold text-white sm:text-3xl">Ready to build your buy box?</h2>
              <p className="mt-3 text-ink-300">Free to join. Get matched to live deals the moment they hit the market.</p>
              <Link
                href="/signup"
                className="mt-6 inline-block rounded-xl bg-white px-6 py-3 text-sm font-bold text-ink-900 shadow-sm hover:bg-ink-100"
              >
                Create Investor Account →
              </Link>
            </div>
          </div>
        </section>
      </main>
      <PublicFooter />
    </>
  );
}
