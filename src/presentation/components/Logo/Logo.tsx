import { getTenantConfig } from "@/infra/config/tenant";

interface LogoProps {
  variant: "light" | "dark";
  size?: "sm" | "md" | "lg";
}

const sizeMap = {
  sm: { width: 70, height: 20, fontSize: 16 },
  md: { width: 84, height: 24, fontSize: 20 },
  lg: { width: 105, height: 30, fontSize: 26 },
} as const;

export const Logo = ({ variant, size = "md" }: LogoProps) => {
  const { tenant, branding } = getTenantConfig();
  const { width, height, fontSize } = sizeMap[size];
  const fill = variant === "light" ? "#ffffff" : branding.primaryColor;

  // 1) Logo em imagem (asset oficial). Escolhe pela variante: branco p/ fundo
  // escuro (light: header transparente, rodapé, marca d'água) e navy p/ fundo claro
  // (dark: header branco). PNGs recortados + alpha normalizado do arquivo oficial.
  const imgSrc = variant === "light" ? branding.logoSrc : branding.logoSrcDark;
  if (imgSrc) {
    // A variante "dark" (navy) é feita pra fundo claro — no tema escuro esse fundo
    // vira escuro e ela some. Renderiza as duas e deixa o CSS escolher pelo
    // `data-theme` (ver globals.css). Feito em CSS, e não com useTheme(), porque o
    // tema só existe no cliente: decidir por JS quebraria a hidratação.
    if (variant === "dark" && branding.logoSrc) {
      return (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imgSrc}
            alt={branding.logoAriaLabel}
            height={height}
            className="logo-fundo-claro"
            style={{ height, width: "auto" }}
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={branding.logoSrc}
            alt=""
            aria-hidden="true"
            height={height}
            className="logo-fundo-escuro"
            style={{ height, width: "auto" }}
          />
        </>
      );
    }
    // eslint-disable-next-line @next/next/no-img-element
    return (
      <img
        src={imgSrc}
        alt={branding.logoAriaLabel}
        height={height}
        style={{ height, width: "auto" }}
      />
    );
  }

  // 2) Outras marcas sem asset (laik): wordmark textual com o nome
  if (tenant !== "kenlo") {
    return (
      <span
        aria-label={branding.logoAriaLabel}
        className="font-manrope font-extrabold leading-none"
        style={{ color: fill, fontSize, letterSpacing: "-0.02em" }}
      >
        {branding.name}
      </span>
    );
  }

  // 3) Logo SVG original (Kenlo, legado)
  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 84 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label={branding.logoAriaLabel}
    >
      <path
        d="M26.1719 13.8352C26.5234 12.6265 27.2574 11.5646 28.2631 10.809C29.2689 10.0534 30.4927 9.64497 31.7501 9.64497C33.0076 9.64497 34.2314 10.0534 35.2371 10.809C36.2429 11.5646 36.9766 12.6265 37.3281 13.8352H26.1719ZM31.7501 6.65851C26.895 6.65851 22.9353 10.5505 22.9353 15.3238C22.9353 20.9374 27.5377 24.0374 32.378 23.989C33.7901 23.9835 35.1929 23.762 36.5384 23.3321C37.4174 23.0346 37.8806 22.2847 37.5957 21.5163C37.3357 20.8184 36.729 20.4478 35.7061 20.6771C34.6203 20.925 33.9616 21.0056 32.4869 21.0056C29.1128 21.0056 26.5621 19.2567 26.1719 16.8161H38.3447C39.4209 16.8161 40.7754 16.3203 40.4981 14.2392C39.9308 9.98034 36.2311 6.65851 31.7501 6.65851ZM22.814 21.3787C22.9578 21.5205 23.0721 21.6893 23.1504 21.8755C23.2286 22.0618 23.2693 22.2616 23.2701 22.4637C23.2708 22.6657 23.2316 22.8659 23.1546 23.0527C23.0777 23.2394 22.9646 23.4091 22.8219 23.552C22.6791 23.6948 22.5095 23.8079 22.3229 23.8848C22.1362 23.9617 21.9362 24.0008 21.7344 24C21.5326 23.9991 21.333 23.9583 21.147 23.8798C20.961 23.8014 20.7924 23.6868 20.6508 23.5428L11.6887 14.6098L2.58662 23.5515C2.30125 23.8318 1.91788 23.9897 1.51804 23.9915C1.32002 23.9885 1.12415 23.9499 0.939798 23.8775C0.664581 23.7668 0.428361 23.5769 0.261058 23.3318C0.0937554 23.0866 0.00289989 22.7973 0 22.5004V1.53943C0.011418 1.13463 0.18008 0.750251 0.470141 0.467974C0.7602 0.185697 1.14879 0.0277756 1.55333 0.0277756C1.95787 0.0277756 2.34646 0.185697 2.63653 0.467974C2.92657 0.750251 3.09524 1.13463 3.10665 1.53943V18.7683L19.4398 2.70331C19.7267 2.41617 20.1158 2.25484 20.5214 2.25484C20.9271 2.25484 21.3161 2.41617 21.603 2.70331C21.8899 2.99046 22.051 3.37992 22.051 3.786C22.051 4.19208 21.8899 4.58154 21.603 4.86869L13.8172 12.5163L22.814 21.3787ZM64.2494 1.47622V22.5004C64.238 22.8958 64.0734 23.2711 63.79 23.5468C63.5066 23.8224 63.1269 23.9766 62.7319 23.9766C62.3369 23.9766 61.9572 23.8224 61.6738 23.5468C61.3907 23.2711 61.2258 22.8958 61.2145 22.5004V1.47622C61.2258 1.08087 61.3907 0.705497 61.6738 0.42985C61.9572 0.154201 62.3369 0 62.7319 0C63.1269 0 63.5066 0.154201 63.79 0.42985C64.0734 0.705497 64.238 1.08087 64.2494 1.47622ZM59.1727 15.0424V22.5004C59.1614 22.8958 58.9965 23.2711 58.7133 23.5468C58.43 23.8224 58.0503 23.9766 57.6553 23.9766C57.2603 23.9766 56.8806 23.8224 56.5972 23.5468C56.3138 23.2711 56.1491 22.8958 56.1378 22.5004V15.0424C56.1378 12.059 53.6812 9.64444 50.6463 9.64444C47.6116 9.64444 45.1551 12.059 45.1551 15.0424V22.5004C45.1437 22.8958 44.9788 23.2711 44.6954 23.5468C44.412 23.8224 44.0326 23.9766 43.6376 23.9766C43.2423 23.9766 42.8629 23.8224 42.5795 23.5468C42.2961 23.2711 42.1315 22.8958 42.1201 22.5004V15.0424C42.1201 10.4253 45.9499 6.661 50.6463 6.661C55.343 6.661 59.1727 10.4253 59.1727 15.0424ZM74.6503 21.0081C73.6211 21.0092 72.6096 20.7399 71.717 20.2272C71.3737 20.025 71.0496 19.7918 70.7487 19.5306C70.3775 19.2015 70.0519 18.8242 69.7803 18.4089C69.1754 17.5006 68.8535 16.4328 68.8555 15.3411C68.8555 12.2015 71.4421 9.65807 74.6367 9.65807C77.8313 9.65807 80.4166 12.2015 80.4166 15.3411C80.4166 18.4807 77.8449 21.0081 74.6503 21.0081ZM74.6503 6.661C69.7952 6.661 65.8355 10.5542 65.8355 15.3263C65.8362 16.9922 66.3233 18.6216 67.2373 20.014C67.6562 20.6482 68.1545 21.226 68.7205 21.7332C69.1734 22.1324 69.6619 22.4888 70.1804 22.7979C71.5379 23.5828 73.0788 23.9945 74.6465 23.9915C79.5016 23.9915 83.4613 20.0995 83.4613 15.3263C83.4613 10.553 79.5102 6.65851 74.6541 6.65851"
        fill={fill}
      />
    </svg>
  );
};
