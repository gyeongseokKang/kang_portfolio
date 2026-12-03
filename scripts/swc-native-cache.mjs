// SWC 네이티브 애드온(@swc/core 1.16+)이 풀어 둘 캐시 폴더를 골라 경로를 출력한다.
// SWC는 캐시 폴더의 상위 폴더 중 하나라도 "다른 사용자가 쓸 수 있고 sticky 보호가 없으면" 로드를 거부한다.
// Cloudflare Workers Builds는 /opt/buildhome(HOME)·/tmp가 이 검사에 걸려 next.config.ts 로드가 실패한다
// (next-intl 플러그인이 @swc/core를 불러옴). 그래서 후보 폴더마다 @swc/core를 실제로 불러와 보고,
// 성공한 폴더를 SWC_NATIVE_BINDING_CACHE로 넘긴다.
//   SWC_NATIVE_BINDING_CACHE=$(node scripts/swc-native-cache.mjs) next build
// stdout에는 경로만 쓰고, 판단 과정은 빌드 로그에서 보이게 stderr로 남긴다.
import { execFileSync } from "node:child_process";
import { chmodSync, mkdirSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { homedir, tmpdir } from "node:os";
import path from "node:path";

const log = (msg) => console.error(`[swc-native-cache] ${msg}`);
const mode = (p) => {
  const s = statSync(p);
  return `${(s.mode & 0o7777).toString(8)} uid=${s.uid}`;
};

/** next-intl 플러그인이 쓰는 @swc/core 위치 (pnpm이라 루트에서 바로 안 보일 수 있다) */
function swcCorePath() {
  const req = createRequire(path.join(process.cwd(), "package.json"));
  try {
    return createRequire(req.resolve("next-intl/plugin")).resolve("@swc/core");
  } catch {
    return null;
  }
}

/** 이 캐시 폴더로 @swc/core 네이티브 바인딩이 실제로 불러와지는지 (별도 프로세스에서) */
function loads(core, cacheDir) {
  try {
    execFileSync(process.execPath, ["-e", `require(${JSON.stringify(core)})`], {
      env: { ...process.env, SWC_NATIVE_BINDING_CACHE: cacheDir },
      stdio: ["ignore", "ignore", "pipe"],
    });
    return true;
  } catch (e) {
    const err = String(e.stderr ?? e.message);
    const code = err.match(
      /ERR_[A-Z_]+|EACCES|EPERM|noexec|failed to map[^\n]*/i,
    )?.[0];
    log(`  ✗ 불러오기 실패${code ? ` (${code})` : ""}`);
    return false;
  }
}

const uid = process.getuid?.() ?? -1;
const home = homedir();
log(`uid=${uid} HOME=${home} (${mode(home)}) TMPDIR=${tmpdir()}`);

// CI에서만: 빌드 사용자가 가진 HOME이면 그룹·기타 쓰기 권한을 빼서 HOME 아래를 쓸 수 있게 한다.
if (process.env.WORKERS_CI) {
  try {
    const s = statSync(home);
    if (s.uid === uid && (s.mode & 0o022) !== 0) {
      chmodSync(home, s.mode & ~0o022);
      log(`HOME 쓰기 권한 정리 → ${mode(home)}`);
    }
  } catch (e) {
    log(`HOME 권한 정리 실패: ${e.message}`);
  }
}

const core = swcCorePath();
if (!core) {
  log("@swc/core를 찾지 못해 기본 동작에 맡깁니다.");
  process.exit(0);
}

const candidates = [
  process.env.SWC_NATIVE_BINDING_CACHE,
  path.join(home, ".cache", "swc-native"),
  "/dev/shm/swc-native-cache",
  path.join(tmpdir(), "swc-native-cache"),
  path.join(process.cwd(), "node_modules", ".cache", "swc-native"),
].filter((c) => c && path.isAbsolute(c));

for (const dir of candidates) {
  try {
    mkdirSync(dir, { recursive: true, mode: 0o700 });
  } catch (e) {
    log(`건너뜀: ${dir} (${e.message})`);
    continue;
  }
  log(`시도: ${dir} (상위 ${mode(path.dirname(dir))})`);
  if (loads(core, dir)) {
    log(`선택: ${dir}`);
    process.stdout.write(dir);
    process.exit(0);
  }
}
log("불러와지는 캐시 폴더를 찾지 못했어요. SWC 기본 동작에 맡깁니다.");
