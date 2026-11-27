# 연아의 한글 놀이집 (2세대) — 2차 시험판

글자를 읽지 못해도 소리만으로 혼자 놀 수 있는 유아용 한글 놀이 앱. 홈 화면, 자석 퍼즐, 짝 맞추기가 들어 있다.

- 요구사항: `docs/prompt-v2.md` · 단계별 결정: `docs/design/` · 작업 원칙: `CLAUDE.md`
- 실행: `npm install` → `npm run dev` / 배포용 빌드 `npm run build` (dist/, 상대 경로라 GitHub Pages 하위 경로에서도 동작)
- 테스트: `npm test` · 그림 확인용 이미지: `npm run art`
- 보호자 설정: 화면 왼쪽 위 톱니를 2초 동안 누르기

## 녹음 음성 만들기 (Google Cloud Text-to-Speech)
**기본: 녹음 도우미(설치 없음)**
1. `npm run voice-helper` → `tools/voice-helper.html`을 브라우저로 연다(Text-to-Speech 전용 API 키 필요, 애플리케이션 제한은 '없음').
2. 목소리 고르기 → 전체 녹음 → 들어 보고 `hangul-audio.zip` 내려받기. 무음 녹음은 자동으로 다시 녹음된다.
3. `python3 scripts/import_audio.py hangul-audio.zip` → `npm run audio:pack` → `npm run build`

**대안: Node 스크립트** (`GOOGLE_TTS_API_KEY` 또는 gcloud 로그인)
`npm run audio:voices` / `npm run audio:sample` / `TTS_VOICE=... npm run audio` → 결과는 `audio/` → `npm run audio:pack`
