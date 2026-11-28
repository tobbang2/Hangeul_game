# 연아의 한글 놀이집 (2세대) — 2차 시험판

글자를 읽지 못해도 소리만으로 혼자 놀 수 있는 유아용 한글 놀이 앱. 홈 화면, 자석 퍼즐, 짝 맞추기가 들어 있다.

- 요구사항: `docs/prompt-v2.md` · 단계별 결정: `docs/design/` · 작업 원칙: `CLAUDE.md`
- 실행: `npm install` → `npm run dev` / 배포용 빌드 `npm run build` (dist/, 상대 경로라 GitHub Pages 하위 경로에서도 동작)
- 테스트: `npm test` · 그림 확인용 이미지: `npm run art`
- 보호자 설정: 화면 왼쪽 위 톱니를 2초 동안 누르기

## 녹음 음성 만들기 (Google Cloud Text-to-Speech)
**기본: 녹음 도우미 v2(설치 없음)**
1. `npm run voice-helper -- --missing` → `tools/voice-helper-missing.html`(아직 녹음이 없는 문장만). 전체를 새로 녹음할 때는 `npm run voice-helper` → `tools/voice-helper.html`.
2. 컴퓨터의 Chrome으로 열고 API 키를 붙여 넣는다(Text-to-Speech 전용 키, 애플리케이션 제한 '없음'). 키는 파일에도 브라우저에도 저장되지 않는다.
3. 목소리·속도는 지난번 녹음(`audio/voice.json`)에 고정되어 있다. 녹음 시작 → 끝나면 들어 보고 압축 파일 내려받기.
   - 녹음마다 이 컴퓨터(IndexedDB)에 저장: 창이 닫히거나 컴퓨터가 잠들어도 다시 열면 이어서 녹음. 언제든 '지금까지 녹음한 것만' 내려받기 가능.
   - 무음(단독 음절) → 표기 바꾸기·예비 목소리로 다시 녹음, 잘림·이상한 길이 → 한 번 더 받고 표시, Google 1분 한도(429) → 쉬었다 자동으로 이어감, 일시 오류·끊김 → 기다렸다 다시(계속 실패하면 그 문장만 실패 목록).
4. `python3 scripts/import_audio.py --add <압축 파일>` (빠진 것만) — 목소리·속도가 다르거나 파일이 덜 받아진 압축은 거부, 무음·잘림 의심은 빼고, 끝에 남은 빠진 문장 수를 알려 준다.
5. `npm run build`(녹음 묶음 포함) → 배포.
- 시험: `python3 -I tests/browser/voice_helper_test.py`(가짜 Google로 위 상황을 모두 재현), `tests/browser/speech_script.py`(앱이 실제로 하는 말이 모두 녹음 목록에 있는지 포함).

**대안: Node 스크립트** (`GOOGLE_TTS_API_KEY` 또는 gcloud 로그인)
`npm run audio:voices` / `npm run audio:sample` / `TTS_VOICE=... npm run audio` → 결과는 `audio/` → `npm run audio:pack`
