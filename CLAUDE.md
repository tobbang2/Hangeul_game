# 연아의 한글 놀이집 (2세대) — 작업 원칙

전체 요구사항은 `docs/prompt-v2.md`, 현재 단계의 결정 사항은 `docs/design/`을 따른다. 기존 앱은 `legacy/index.html`.

## 확정 사항 (다시 묻지 않는다)
- 대상: 연아(2026-11 기준 만 3세 6개월). 생년월일 등 개인정보는 공개 저장소 문서에 적지 않는다. **글자는 사실상 못 읽고 듣기는 월등함** → 소리 우선 설계.
- 기기: iPad Pro 12.9형 3세대(A12X, 2018), iPadOS 26.7.3, 손가락만.
- 게임: 따라 그리기(안에 '따라 그리기'·'색칠 놀이' 두 가지, 2026-11 이름 바꿈), 자석 퍼즐(낱말·문장), 짝 맞추기, 끝말잇기(5.1차). 마스코트는 강아지 **멍이**와 검은 고양이 **냥이**(`src/content/name.ts`의 DOG·CAT, 그림 `src/assets/art/dog.svg`·`cat.svg`는 같은 dg-* 부위 이름). 두 마리를 함께 보여 준다. 말은 진행 목소리(Sujin) 하나가 거의 전부, 캐릭터가 직접 하는 말만 멍이·냥이 목소리(2026-12, `lines.ts`의 SPEAKER: 홈 인사·칭찬·보상 화면에서 누를 때). 말하는 쪽 입이 움직인다(진행 목소리는 멍이 입).
- 게임 화면: 강아지는 위 막대(홈 버튼과 넘기기 버튼 사이)에서 좌우로 어슬렁거리고, 말할 때는 멈춰서 정면을 보며 손을 흔든다(`src/character/DogStrip.tsx`, `src/ui/GameBar.tsx`). 놀이 공간을 가리는 배치는 하지 않는다 — 아이의 몰입을 위해 게임판을 최대한 넓게.
- 그림: Claude가 SVG로 직접 제작(단일 원본 → 컬러/선화 자동 파생). 예외: 시작·홈 배경(`.painted`)은 장승업 8폭 병풍(The Met 929265, CC0), 아래쪽에 옅게(2026-12). 외부 그림은 퍼블릭 도메인·CC0만.
- 음성: 앱 안에서는 사전 생성 음성 파일 → iPad 내장 음성. 실시간 클라우드 TTS·서버 없음. 녹음은 **ElevenLabs Sujin · eleven_v4_turbo · 안정성 0.6 · 줄마다 고정 seed**(2026-11 보호자 비교로 확정, Chirp 취소). 키는 녹음 도우미에 그때그때 붙여 넣고 저장하지 않는다.
- 데이터: 기기 안에만 저장. 백업 내보내기/불러오기는 첫 정식 버전에 포함.

## 단계별 승인
- 로드맵 단계마다 사용자의 iPad 확인과 승인을 받은 뒤 다음 단계로 간다.
- 전체 6차(`docs/design/01-slice2.md`). 현재: **6차(안정화)** 진행 중(`docs/design/07-slice6.md`). 배포·홈 화면 설치는 완료.

## 코드 규칙
- 게임 규칙·출제·난이도·힌트는 `src/engines/`의 순수 TypeScript(React 비의존, 단위 테스트 대상).
- React는 화면과 터치만. 끌기 중 위치는 DOM transform으로 직접 바꾸고, 클래스는 React 상태로 관리한다.
  (요소의 `animation`과 `transform`/`scale`을 섞을 때 애니메이션 재시작에 주의: 2026-11 끌기 버그 원인)
- 앱이 말하는 문장은 반드시 `src/audio/lines.ts`에 추가한다(화면 코드에 직접 쓰지 않음). 그래야 녹음 목록에 들어간다.
- 낱말이 들어간 대사는 조각을 이어 붙이지 않고 낱말마다 통째 문장으로 만든다(놀이별 녹음 묶음). 화면이 스스로 하는 말(안내·칭찬)은 `Voice.say(..., { after: true })`로 앞 말이 끝난 뒤에, 아이가 누른 것에 대한 소리는 기본(끊고 바로)으로.
- 저장 형식을 바꾸면 schema 버전을 올리고 `migrate()`에 변환을 추가한다(테스트 포함). IndexedDB 구조를 바꾸면 `idb.ts`의 DB_VERSION과 upgrade 단계를 추가한다. 백업 형식은 backup.ts의 FORMAT.
- 저장소를 못 읽었을 때 기본값으로 덮어쓰지 않는다: 읽기·쓰기는 `store.ts`의 `load`·`save`로만 하고, 실패는 `reportSaveFail`로 보호자에게만 알린다(6차).
- 녹음 다시 받기는 새 묶음을 다 받아 확인한 뒤에만 바꾼다. 있던 녹음을 먼저 지우지 않는다(6차).
- 끌기는 한 손가락만: 시작한 `pointerId`의 신호만 받고, 끌던 것이 화면에서 사라질 때는 끌기 상태를 비운다(6차).
- 문서·주석은 한국어, 식별자는 영어.
- 앱 업데이트(서비스 워커)는 놀이 중에 적용하지 않는다: 시작 화면에서만. 시작 화면 오른쪽 아래 `UpdateCheck`가 최신 여부 표시·다시 확인, 그 위 `VoiceUpdate`가 녹음 상태·다시 받기(두 번 누르기)(2026-12, 보호자 화면에서 옮김). 가운데 녹음 표시는 다 받기 전·실패일 때만. Safari 탭으로 열면(홈 화면 앱이 아니면) 시작 화면 위에 '홈 화면에 추가' 안내(`InstallHint`).
- 녹음 연출은 `src/audio/direction.ts` 한 곳: 태그는 [playfully] 하나만(수수께끼·인사·끝소리; [warmly]·[gently]는 2026-11-30 크레딧 절약으로 뺌), 나머지는 태그 없음, 문장부호 다듬기 없음. 바꾸면 전부 다시 녹음해야 하니 신중히.
- 캐릭터 대사는 `npm run char-voice` → `tools/char-voice.html`(보관함에서 한국어 목소리 찾기·고르기·녹음) → `import_audio.py --add`. 진행 목소리 도우미는 SPEAKER 줄을 빼고 만든다. 템플릿을 고치면 `tests/browser/char_voice_test.py`.
- 낱말·문장을 더한 뒤 녹음은 `npm run voice-helper -- --missing`(ElevenLabs 녹음이 없는 것만) → `import_audio.py --add`. 도우미는 시험 녹음(묶음마다 20개)·이어서 녹음(IndexedDB)·무음/잘림/429/일시 오류 처리·튀는 후보·태그 없이 다시를 한다. 템플릿을 고치면 `tests/browser/voice_helper_test.py`를 통과시킨다.
- 들여오기(`import_audio.py`)는 ElevenLabs 녹음을 다듬는다: 앞뒤 빈 시간 자르기, -18 LUFS 크기 맞추기, 44.1kHz 모노 96kbps. Chirp 위에 섞으면 voice.json에 mixed·elevenKeys.
- 언어 내용(뜻·수수께끼·문장)은 만 5~6세 수준, 글자 해독 과제는 게임 난이도가 따로 맞춘다.
- 끝말잇기는 **소리 기준**: 앞 낱말 끝 글자와 뒷 낱말 첫 글자가 표준 발음에서도 그대로여야 잇는다(국수 [국쑤]·악어 [아거]는 그 자리에서 제외, `src/engines/chain/graph.ts`). 한 글자 낱말은 잇지 않고, 두음법칙은 쓰지 않는다. 단계마다 정답 카드는 하나.
- 저장 schema 4(5.1차: 끝말잇기 칸).
- 녹음 묶음(pack-*.mp3)은 서비스 워커가 아니라 앱이 받는다(`Voice.downloadPacks`, 캐시 `hangul-voice-<녹음 버전>`, 시작 화면에 진행 표시). 서비스 워커 미리 받기 목록에 다시 넣지 않는다(동시에 두 번 받아 첫 소리가 늦어짐). 받은 묶음은 저장소로 바로 흘려 보내고 Blob으로만 들고 있다가 문장마다 그 부분만 읽는다(메모리에 통째로 올리지 않음, 2026-11-30). 받기는 `src/audio/packFetch.ts`: 2MB 조각마다 저장하고, 12초 멎으면 그 조각만 다시, 끊기면 이어 받는다. 서비스 워커는 묶음 요청에 저장된 것을 주지 않는다(옛 녹음이 나와 새 녹음을 못 받던 원인, 2026-12-28).
- 문장은 `src/content/sentenceList.ts`(고정 목록, 통째 녹음). 동사의 틀과 낱말 성질 검사를 통과해야 한다. 자유 조합 문장은 만들지 않는다(보호자 결정).
- 가족 낱말은 대표 명사만, 아이 이름은 `src/content/name.ts` 한 곳.
- 낱말은 `src/content/words/*.ts` 표에 추가하고, 그림은 `src/assets/art/words/<id>.svg`(240×240, #body·#detail 그룹). 추가 후 `npm run validate`와 `npm test`를 통과해야 한다. 그림은 `art-src/` 도우미로 그리고 `art-src/sheet.sh`로 확인 시트를 만들어 직접 본다.
- 성능: A12X 기준. transform/opacity 위주, 큰 backdrop-filter 금지, 전체 화면 캔버스 애니메이션은 시간 제한.
- 아이 화면은 글자를 읽지 않아도 쓸 수 있어야 한다(아이콘+음성). 화면의 모든 글자는 누르면 소리가 난다.
- 버튼 입력: 듣기 버튼은 `tapProps`(닿는 순간), 집으로·넘기기는 `releaseProps`(뗄 때, 조금 미끄러지거나 꾹 눌러도 버튼 둘레 24px 안에서 떼면 받음). iOS click은 손가락이 조금만 움직여도 사라진다(2026-12).
- 오답은 부드럽게: 경고음·빨간 강조 없이 작은 소리와 강아지 격려.
- 안내 멘트는 적게(보호자 결정): 놀이 안내는 방에 들어와 첫 판에만, 틀렸을 때 말·'또 할래' 읽기 없음. 누른 것을 읽어 주는 소리와 낱말·뜻은 유지.
- 칭찬 문장은 자동으로 읽지 않는다(보호자 결정): 보상 화면은 배운 말(낱말·뜻·문장·이은 낱말)만 한 번. 보상 버튼은 한 번 누르면 잠기고, 놀이의 보상 타이머는 그 판일 때만 보상을 띄운다. 새 문제는 첫 판만 안내, 다음 판부터 띠링(`Sfx.ting`) + 그림 톡 + 낱말. 별 주머니는 그림으로만(축하 말 없음).
- 놀이 화면의 말은 `useScopedVoice()`(화면이 닫히면 침묵), 힌트 타이머는 닫힐 때 `dispose()`. 비동기 `.then`·타이머에서 `Voice.say`를 직접 부르지 않는다(집으로 나간 뒤 소리가 이어지던 원인).
- 놀이 화면의 첫 판은 열릴 때 한 번만 시작한다(`useEffect(..., [])` + ref). `[newRound]`에 걸면 난이도 단계가 바뀔 때 새 판이 저절로 시작돼 보상이 사라진다(2026-11).
- 대사를 바꾸면 `tests/browser/speech_script.py`(대사 순서 자동 시험)를 돌려 통과시킨 뒤 배포한다. 대사 표는 `docs/design/06-slice5-1.md` 4차.
- 따라 그리기 방(`ColoringScreen`): 위 막대 단추로 놀이를 바꾸고 마지막 선택은 localStorage `hangul-draw-mode`. 따라 그리기는 `src/engines/trace/strokes.ts`(교과서 필순 획 길·StrokeTracker)와 `TraceBoard.tsx`: 낱말을 한 글자씩, 지금 획만 번호·점선·화살표, 다 그리면 다음 번호. 길에서 벗어나면 멈출 뿐 벌 없음, 동그라미(ㅇ)는 시계·반대 방향 모두 정답(2026-12), 6초 가만히 있으면 점이 길을 한 번 보여 줌. 낱말을 다 쓰면 글자들을 칠한 색 그대로 나란히 보여 주고 낱말을 읽은 뒤 보상(2026-12). 작품 저장은 색칠 놀이만.
- 색칠 놀이 성공 2단계: 글자 안쪽 96%면 그 글자를 읽고, 모든 글자 96% 이상 + 전체 97% 이상이면 완성(빈 곳 반짝임 94%부터).
- 보호자 '소리 시험'(설정·앱): 녹음 우선/iPad 음성만, 말 확인 자막(`src/ui/Captions.tsx`), 최근 말 기록(`Voice.log`).

## 그림 규칙 (스타일 가이드 v0 — `docs/design/00-vertical-slice.md`)
- viewBox 0 0 240 240, 외곽선 #3B2A4F 굵기 7, 둥근 이음.
- 그룹: `#ground`(바닥 그림자) `#body`(색칠 영역: 채움+외곽선) `#shade`(명암, 선화에서 제거) `#detail`(눈·무늬).
- 색 있는 굵은 선은 `<g class="tube">`에 [잉크 굵은 선, 색 가는 선] 두 path.
- `npm run art` → 선화 생성 + 확인용 그림 모음(generated/sheet/contact.png).

## 명령
- `npm run dev` / `npm run build` / `npm test` / `npm run art`
- 음성: 녹음 원본은 `audio/`, 앱은 묶음(`npm run audio:pack`, build에 포함). 녹음은 `tools/voice-helper.html`(ElevenLabs). 들여오기 `python3 scripts/import_audio.py <zip>`. 운영 안내 `docs/ops-guide.md`
- 목소리: ElevenLabs Sujin(v4 Turbo). 예전 녹음은 ko-KR-Chirp3-HD-Gacrux(전체 녹음 뒤 교체). 견본 비교는 `npm run voice-demo`(-- --tags), 대본 검수표는 `npm run script-review`.
