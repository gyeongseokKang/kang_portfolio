// IndexNow 수동 전송: 운영 사이트맵의 주소를 IndexNow(Bing·네이버·Yandex 등)에 알린다.
//   pnpm indexnow        → 사이트맵의 모든 주소 전송
//   pnpm indexnow --dry  → 보낼 주소만 출력
// 포트폴리오는 자주 바뀌지 않아서 자동 전송 없이, 내용을 크게 바꿔 배포한 뒤 한 번 돌린다.
const SITE = "https://portfolio.handykang.com";
const KEY = "b513659a689eacf1576eb4ada3972ebe";
const dry = process.argv.includes("--dry");

const text = async (u) => (await fetch(u)).text();
const urls = [
  ...(await text(`${SITE}/sitemap.xml`)).matchAll(/<loc>([^<]+)<\/loc>/g),
].map((m) => m[1]);

console.log(`${urls.length} url(s)`);
if (dry) {
  console.log(urls.join("\n"));
  process.exit(0);
}
if ((await text(`${SITE}/${KEY}.txt`)).trim() !== KEY) {
  console.error(
    `키 파일 ${SITE}/${KEY}.txt 이 아직 배포되지 않았어요. 배포 뒤에 다시 실행하세요.`,
  );
  process.exit(1);
}
const res = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "content-type": "application/json; charset=utf-8" },
  body: JSON.stringify({
    host: new URL(SITE).host,
    key: KEY,
    keyLocation: `${SITE}/${KEY}.txt`,
    urlList: urls,
  }),
});
console.log(`IndexNow → ${res.status} ${res.statusText}`);
