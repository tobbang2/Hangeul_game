// 빌드가 끝나면 dist의 모든 파일 목록과 내용 해시로 서비스 워커(dist/sw.js)를 만든다(외부 플러그인 없이).
// 파일이 하나라도 바뀌면 버전이 바뀌어 새 캐시가 생기고, 옛 캐시는 새 버전이 켜질 때 지워진다.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import type { Plugin } from 'vite';
import { fillSw } from './sw-fill.ts';

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap(n => { const p = join(dir, n); return statSync(p).isDirectory() ? walk(p) : [p]; });
}

export function pwa(): Plugin {
  let outDir = 'dist';
  return {
    name: 'hangul-play-pwa',
    apply: 'build',
    configResolved(c) { outDir = c.build.outDir; },
    closeBundle() {
      const files = walk(outDir).map(p => relative(outDir, p).split('\\').join('/')).filter(f => f !== 'sw.js').sort();
      const h = createHash('sha1');
      for (const f of files) { h.update(f); h.update(readFileSync(join(outDir, f))); }
      const version = h.digest('hex').slice(0, 10);
      const list = ['./', ...files.map(f => `./${f}`)];
      const tpl = readFileSync('scripts/sw-template.js', 'utf8');
      writeFileSync(join(outDir, 'sw.js'), fillSw(tpl, version, list));
      writeFileSync(join(outDir, 'version.json'), JSON.stringify({ version, files: list.length }));
      const mb = files.reduce((a, f) => a + statSync(join(outDir, f)).size, 0) / 1024 / 1024;
      console.log(`서비스 워커: 버전 ${version}, 파일 ${list.length}개, 약 ${mb.toFixed(1)}MB 오프라인 저장`);
    },
  };
}
