import Image from "next/image";

interface Props {
  name: string;
  nameKm: string | null;
  shortName: string;
  logoUrl: string | null;
  /** Show the Khmer name under the English one. */
  showKhmer?: boolean;
  /** Logo after the name (used for the home side in results). */
  reverse?: boolean;
  /** Always show the short code (narrow columns); full name on hover. */
  compact?: boolean;
}

/** Club logo + name. Short code on small phones, full name from the `sm` breakpoint. */
export function TeamName({ name, nameKm, shortName, logoUrl, showKhmer = false, reverse = false, compact = false }: Props) {
  return (
    <span className={`flex min-w-0 items-center gap-2.5 ${reverse ? "flex-row-reverse text-right" : ""}`}>
      {logoUrl ? (
        // alt="" because the club name is right next to it (the logo adds no extra information)
        <Image src={logoUrl} alt="" width={28} height={28} className="size-7 shrink-0 object-contain" />
      ) : (
        <span className="size-7 shrink-0 rounded-full bg-mist" aria-hidden="true" />
      )}
      <span className="min-w-0">
        <span className="block truncate font-medium">
          <abbr title={name} className={`no-underline ${compact ? "" : "sm:hidden"}`}>
            {shortName}
          </abbr>
          {compact ? null : <span className="hidden sm:inline">{name}</span>}
        </span>
        {showKhmer && nameKm ? (
          <span lang="km" className="hidden truncate text-sm leading-snug text-slate sm:block">
            {nameKm}
          </span>
        ) : null}
      </span>
    </span>
  );
}
