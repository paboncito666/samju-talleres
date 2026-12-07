import Image from "next/image";

/**
 * Logo de SAMJU Talleres (el mismo del favicon). El trazo es blanco, por eso
 * se muestra sobre un mosaico verde que mantiene el contraste en tema claro y
 * oscuro.
 */
export function BrandMark({ size = "md", animated = false }: { size?: "sm" | "md"; animated?: boolean }) {
  const box = size === "sm" ? "size-9 rounded-lg" : "size-10 rounded-xl";
  const icon = size === "sm" ? 22 : 26;
  return (
    <span
      className={`grid shrink-0 place-items-center bg-gradient-to-br from-[#23372d] to-[#4a7259] shadow-md ring-1 ring-black/5 ${box} ${animated ? "transition duration-200 group-hover:-rotate-6 group-hover:scale-105" : ""}`}
    >
      <Image alt="" aria-hidden="true" height={icon} priority src="/brand/samju-logo.png" width={icon} />
    </span>
  );
}
