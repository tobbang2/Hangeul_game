# 연아의 한글 놀이집 (2세대) — 2차 시험판

글자를 읽지 못해도 소리만으로 혼자 놀 수 있는 유아용 한글 놀이 앱. 홈 화면, 자석 퍼즐, 짝 맞추기가 들어 있다.

- 요구사항: `docs/prompt-v2.md` · 단계별 결정: `docs/design/` · 작업 원칙: `CLAUDE.md`
- 실행: `npm install` → `npm run dev` / 배포용 빌드 `npm run build` (dist/, 상대 경로라 GitHub Pages 하위 경로에서도 동작)
- 테스트: `npm test` · 그림 확인용 이미지: `npm run art`
- 보호자 설정: 화면 왼쪽 위 톱니를 2초 동안 누르기

## 녹음 음성 만들기 (Google Cloud Text-to-Speech, 개발자 PC에서)
Node.js 20 이상 필요. 인증 정보는 저장소에 넣지 않는다.

```sh
npm install
export GOOGLE_TTS_API_KEY=...          # 또는: gcloud auth application-default login
npm run audio:voices                   # 한국어 음성 목록
npm run audio:sample                   # 후보 음성으로 같은 문장 녹음 → generated/voice-samples/ 에서 들어 보기
TTS_VOICE=ko-KR-Chirp3-HD-이름 npm run audio   # 앱의 모든 문장 녹음 → public/audio/
```
녹음 후 `generated/audio-review.html`을 브라우저로 열어 하나씩 들어 보고, 어색한 문장을 표시해 목록을 전달한다.
