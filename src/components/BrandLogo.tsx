import Image from "next/image";
import logo from "@/assets/brand/offerlup-logo.png";
import logoOnDark from "@/assets/brand/offerlup-logo-on-dark.png";

export function BrandLogo({
  className,
  onDark = false,
  priority = false,
}: {
  className?: string;
  onDark?: boolean;
  priority?: boolean;
}) {
  return <Image src={onDark ? logoOnDark : logo} alt="OfferLup" className={className} priority={priority} />;
}
