# 연아의 한글 놀이집 (2세대)

글자를 아직 못 읽어도 **소리만 듣고 혼자 놀 수 있는** 유아용 한글 놀이 앱(PWA). iPad Pro 12.9형 3세대에서 손가락으로 쓰는 것을 기준으로 만들었다.

- 주소: https://tobbang2.github.io/Hangeul_game/ (Safari → 공유 → 홈 화면에 추가)
- 서버 없음: 놀이 기록·작품은 iPad 안(IndexedDB)에만 저장되고 밖으로 보내지 않는다.
- 운영 안내(설치·업데이트·백업·녹음·낱말 추가·문제 해결): [`docs/ops-guide.md`](docs/ops-guide.md)
- 작업 원칙과 확정 사항: [`CLAUDE.md`](CLAUDE.md) · 요구사항: `docs/prompt-v2.md` · 단계별 결정: `docs/design/`

## 놀이
| 방 | 내용 |
|---|---|
| 자석 퍼즐 | 낱말 퍼즐(글자 조각을 칸에 끌어 붙이기)과 문장 퍼즐(낱말 블록으로 문장 만들기) |
| 짝 맞추기 | 그림·뜻·수수께끼와 낱말 카드 짝짓기 |
| 끝말잇기 | 소리 기준으로 이어지는 낱말 고르기 |
| 따라 그리기 | **따라 그리기**(획 순서 점선 길·번호·화살표)와 **색칠 놀이**(자유 색칠, 그림 액자에 저장). 화면 위 단추로 바꾼다 |
| 그림 액자 | 색칠 놀이 작품 모음 |

난이도는 놀이마다 자동으로 오르내리고, 보호자 화면(홈 왼쪽 위 '보호자'를 2초 동안 꾹 누르기)에서 고정할 수 있다.

## 배경 그림
시작·놀이 고르기 화면 배경은 장승업(오원, 1843–1897)의 〈Birds, Animals, and Still-lifes〉 8폭 병풍(19세기 후반), The Metropolitan Museum of Art 929265, Open Access(CC0). `src/assets/bg/`

## 개발
```bash
npm install
npm run dev        # 개발 서버
npm run build      # 녹음 묶음 + 타입 검사 + 배포용 빌드(dist/, 상대 경로)
npm test           # 단위 테스트(vitest)
npm run validate   # 낱말·문장 데이터 검사
npm run art        # 그림 선화·확인 시트
```
`main`에 올리면 GitHub Actions(`.github/workflows/deploy.yml`)가 빌드해서 GitHub Pages에 배포한다.

### 구조
- `src/engines/` 게임 규칙·출제·난이도·힌트·따라 그리기 판정(순수 TypeScript, 단위 테스트 대상)
- `src/screens/` 화면과 터치(React) · `src/reward/` 보상 화면 · `src/parent/` 보호자 화면
- `src/audio/` 녹음 재생(`voice.ts`), 앱이 하는 **모든 말**(`lines.ts`), 녹음 연출(`direction.ts`), 효과음
- `src/content/` 낱말(`words/*.ts`)·문장(`sentenceList.ts`)·색 · `src/assets/art/` SVG 그림
- `src/storage/` 저장(IndexedDB, schema 버전·migrate)·백업
- `audio/` 녹음 원본(mp3 + manifest/voice.json) → 빌드 때 `public/audio/pack-*.mp3` 묶음
- `scripts/` 녹음 도우미 만들기·들여오기·묶기·검사 · `tools/` 녹음 도우미 HTML

### 브라우저 시험(Playwright, `npm run build && npx vite preview --port 4173` 띄운 뒤)
| 시험 | 보는 것 |
|---|---|
| `tests/browser/speech_script.py` | 네 놀이의 대사 순서, 보상·넘기기·집으로 나가기, 앱이 한 말이 모두 녹음 목록에 있는지 |
| `tests/browser/trace_test.py` | 따라 그리기 낱말 연달아 끝까지, 글자 사이 넘기기, 놀이 바꾸기 |
| `tests/browser/sentence_rounds_test.py [판]` | 문장 퍼즐 여러 판 연달아: 난이도가 바뀌는 판에서도 보상이 뜨는지 |
| `tests/browser/soak_test.py [바퀴]` | 모든 방을 여러 바퀴 돌며 아무 데나 두드리기: 집으로 나온 뒤 조용한지, 메모리, 멈춤 기록 |
| `tests/browser/char_voice_test.py` | 멍이·냥이 목소리 도우미(가짜 ElevenLabs): 찾기·고르기·녹음·들여오기 |
| `tests/browser/voice_helper_test.py` | 녹음 도우미(가짜 ElevenLabs로 오류 상황 재현)와 들여오기 |

대사를 바꾸면 `speech_script.py`, 녹음 도우미를 고치면 `voice_helper_test.py`를 통과시킨 뒤 배포한다.
