import Link from "next/link";
import { getSession } from "@/lib/auth";
import { BrandLogo } from "@/components/BrandLogo";

export async function PublicHeader() {
  const session = await getSession();

  const dashboardHref =
    session?.role === "ADMIN"
      ? "/admin/dashboard"
      : session?.role === "INVESTOR"
      ? "/investor/dashboard"
      : session?.role === "SELLER"
      ? "/seller/properties"
      : null;

  return (
    <header className="sticky top-0 z-40 bg-[#FBF6EE]/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:h-20 lg:px-8">
        <Link href="/" className="flex items-center gap-2">
          <BrandLogo className="h-8 w-auto lg:h-10" priority />
        </Link>

        <nav className="hidden items-center gap-8 text-[15px] font-medium text-[#10172E] md:flex">
          <Link href="/#how-it-works" className="hover:text-[#203D9E]">
            How it works
          </Link>
          <Link href="/compare" className="hover:text-[#203D9E]">
            Cash vs. retail
          </Link>
          <Link href="/#reviews" className="hover:text-[#203D9E]">
            Reviews
          </Link>
          <Link href="/investors" className="hover:text-[#203D9E]">
            For investors
          </Link>
        </nav>

        <div className="flex items-center gap-5">
          {dashboardHref ? (
            <Link
              href={dashboardHref}
              className="rounded-full bg-[#203D9E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#142A70]"
            >
              Dashboard
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className="hidden text-[15px] font-semibold text-[#203D9E] hover:text-[#142A70] sm:block"
              >
                Log in
              </Link>
              <Link
                href="/sell"
                className="rounded-full border-2 border-[#203D9E] px-4 py-2 text-sm font-bold text-[#203D9E] transition hover:bg-[#203D9E] hover:text-white lg:px-5 lg:py-2.5 lg:text-[15px]"
              >
                Get my cash offer
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
