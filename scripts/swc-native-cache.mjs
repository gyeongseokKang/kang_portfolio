// SWC 네이티브 애드온(@swc/core 1.16+)이 풀어 둘 캐시 폴더를 골라 경로를 출력한다.
// SWC는 캐시 폴더의 상위 폴더 중 하나라도 "다른 사용자가 쓸 수 있고 sticky 보호가 없으면" 로드를 거부한다.
// Cloudflare Workers Builds는 /opt/buildhome(HOME)·/tmp가 이 검사에 걸려 next.config.ts 로드가 실패한다
// (next-intl 플러그인이 @swc/core를 불러옴). 그래서 안전한 후보를 골라 SWC_NATIVE_BINDING_CACHE로 넘긴다.
//   SWC_NATIVE_BINDING_CACHE=$(node scripts/swc-native-cache.mjs) next build
import { chmodSync, mkdirSync, statSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import path from "node:path";

const uid = process.getuid?.() ?? -1;

/** 폴더와 그 상위 폴더가 모두 SWC 검사를 통과하는지 */
function isSafe(dir) {
  for (let d = dir; ; d = path.dirname(d)) {
    const s = statSync(d);
    const othersCanWrite = (s.mode & 0o022) !== 0;
    const trustedSticky =
      (s.mode & 0o1000) !== 0 && (s.uid === 0 || s.uid === uid);
    if (othersCanWrite && !trustedSticky) return false;
    if (d === path.dirname(d)) return true;
  }
}

const candidates = [
  process.env.SWC_NATIVE_BINDING_CACHE,
  "/dev/shm/swc-native-cache",
  path.join(tmpdir(), "swc-native-cache"),
  path.join(homedir(), ".cache", "swc-native"),
].filter((c) => c && path.isAbsolute(c));

// 마지막 수단(CI에서만): 빌드 사용자가 가진 HOME에서 그룹·기타 쓰기 권한을 빼고 HOME 아래를 쓴다.
if (process.env.WORKERS_CI) {
  try {
    const home = homedir();
    const s = statSync(home);
    if (s.uid === uid && (s.mode & 0o022) !== 0)
      chmodSync(home, s.mode & ~0o022);
  } catch {
    // 바꿀 수 없으면 그대로 둔다
  }
}

for (const dir of candidates) {
  try {
    mkdirSync(dir, { recursive: true, mode: 0o700 });
    if (isSafe(dir)) {
      process.stdout.write(dir);
      process.exit(0);
    }
  } catch {
    // 만들 수 없는 후보는 건너뛴다
  }
}
console.error(
  "swc-native-cache: 안전한 캐시 폴더를 찾지 못했어요. SWC 기본 동작에 맡깁니다.",
);
