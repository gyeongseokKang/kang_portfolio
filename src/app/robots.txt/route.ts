export const dynamic = "force-static";

const SITE =
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://portfolio.handykang.com";

/**
 * 다음(Daum) 웹마스터도구 소유 확인 줄 (공개값).
 * 다음이 보여 주는 "#DaumWebMasterTool:..." 한 줄을 그대로 넣는다. 비어 있으면 넣지 않는다.
 * Next의 MetadataRoute.Robots는 주석 줄을 못 넣어서 robots.txt를 직접 만든다.
 */
const DAUM_WEBMASTER_LINE =
  "#DaumWebMasterTool:ff4a3b3d2d060637d3d6c08c705097bbb23cc267f0b382439885c1d761d4b044:SW9oqcv3g1LQIEecpRUWjQ==";

export function GET() {
  const lines = [
    "User-Agent: *",
    "Allow: /",
    "",
    `Sitemap: ${SITE}/sitemap.xml`,
  ];
  if (DAUM_WEBMASTER_LINE) lines.push("", DAUM_WEBMASTER_LINE);
  return new Response(`${lines.join("\n")}\n`, {
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
}
