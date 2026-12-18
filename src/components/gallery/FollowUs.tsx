import { INSTAGRAM_HANDLE } from "@/lib/follow";

export function FollowUs({ lang }: { lang: "de" | "tr" }) {
  if (!INSTAGRAM_HANDLE) return null;
  return (
    <p style={{ margin: "14px 0 18px", textAlign: "center", fontSize: 13.5 }}>
      <a href={`https://www.instagram.com/${INSTAGRAM_HANDLE}/`} target="_blank" rel="noopener noreferrer" style={{ color: "inherit", textUnderlineOffset: 3 }}>
        {lang === "tr" ? "Beğendiniz mi? Instagram'da bizi takip edin" : "Gefällt euch das? Folgt uns auf Instagram"}: @{INSTAGRAM_HANDLE}
      </a>
    </p>
  );
}
