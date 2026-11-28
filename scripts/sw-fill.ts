// 서비스 워커 템플릿 채우기(의존성 없음: 빌드 플러그인과 테스트가 함께 쓴다)
// 정확한 코드 자리만 바꾼다. 주석 속 같은 글자를 바꾸면 코드 자리가 남아 서비스 워커가 실행 오류로 등록되지 않는다(5차에서 실제로 겪음).
export function fillSw(tpl: string, version: string, list: string[]): string {
  const sw = tpl
    .replace("const VERSION = '__VERSION__';", `const VERSION = '${version}';`)
    .replace('const FILES = __FILES__;', `const FILES = ${JSON.stringify(list)};`);
  if (sw.includes('__VERSION__') || sw.includes('__FILES__')) throw new Error('sw-template: 채우지 못한 자리가 남았습니다');
  return sw;
}
