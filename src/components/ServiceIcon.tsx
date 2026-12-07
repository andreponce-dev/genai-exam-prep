import { awsIconFor } from "@/lib/aws-icons";

export function ServiceIcon({
  slug,
  name,
  size = 28,
  className,
}: {
  slug: string;
  name: string;
  size?: number;
  className?: string;
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- tiny fixed-size static icon, no responsive sizing needed
    <img
      src={awsIconFor(slug)}
      alt=""
      width={size}
      height={size}
      className={`shrink-0 rounded-[6px] ${className ?? ""}`}
      title={name}
    />
  );
}
