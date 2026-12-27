// 낱말 원본 표(532개). 한 줄 = 한 낱말. 사람이 고치기 쉽게 묶음별 파일로 나눴다.
// id | 낱말 | 범주 | 품사 | 등급 | 표준 발음 | 뜻 | 수수께끼(/) | 해요체 | 성질·틀
//
// 범주: an 동물 · se 바다 생물 · in 곤충·작은 생물 · pl 식물·자연 · fo 음식 · ob 일상 사물 · ve 탈것 · to 장난감·놀이 · co 모양
//       pe 사람·가족·직업 · bo 몸 · pa 장소·계절·때 · ac 행동 · fe 감정 · qu 성질 · mi 흉내말
// 품사: n 명사 · v 동사 · a 형용사 · d 부사(흉내말)      등급: c 기본(먼저 소개) · x 확장
// 언어 수준: 만 5~6세(뜻은 이유·연결 표현이 있는 문장, 수수께끼는 추론형). 글자 해독 과제는 게임 난이도가 따로 맞춘다.
// 동사·형용사 표기는 기본형("먹다"), 문장 퍼즐 블록에는 해요체("먹어요").
// 표준 발음: 이어 읽을 때 소리가 바뀌는 낱말은 퍼즐(음절을 하나씩 읽어 줌)에서 뺀다. 규칙 변화는 검증이 잡고, 사이시옷 소리는 사람이 적는다.
import living from './words/living';
import natureFood from './words/nature-food';
import things from './words/things';
import peoplePlaces from './words/people-places';
import actions from './words/actions';
import chainExtra from './words/chain-extra';
import themeExtra from './words/theme-extra';
import themeMore from './words/theme-more';

export const WORD_TABLE = [living, natureFood, things, peoplePlaces, actions, chainExtra, themeExtra, themeMore].join('\n');

/** 반대말 짝(뜻 설명·확장 문제용) */
export const OPPOSITES: [string, string][] = [
  ['gippeuda', 'seulpeuda'], ['tteugeopda', 'chagapda'], ['mugeopda', 'gabyeopda'], ['keuda', 'jakda'],
  ['ppareuda', 'neurida'], ['bakda', 'eodupda'], ['yeolda', 'datda'], ['chatda', 'sumda'],
  ['nopda', 'natda'], ['gilda', 'jjalda'], ['neolda', 'jopda'], ['manta', 'jeokda'], ['ttakttakhada', 'budeureopda'], ['kkaekkeuthada', 'deoreopda'],
];

/** 그림이 비슷해서 짝 맞추기 한 판에 함께 내지 않는 낱말(흉내말과 그 주인공, 계절과 상징물 등) */
export const AVOID_TOGETHER: [string, string][] = [
  ['kkangchung', 'tokki'], ['eonggeum', 'geobugi'], ['dwittung', 'penggwin'], ['banjjak', 'byeol'], ['degul', 'gong'],
  ['salgeum', 'goyangi'], ['hwolhwol', 'bidulgi'], ['pallang', 'nabi'], ['juruk', 'bi'], ['kulkul', 'jada'],
  ['kkulkkeok', 'masida'], ['nyamnyam', 'meokda'],
  ['bam', 'dal'], ['bam', 'byeol'], ['bom', 'kkot'], ['bom', 'namu'], ['yeoreum', 'namu'], ['gaeul', 'namu'], ['gyeoul', 'namu'],
  ['gaeul', 'namunnip'], ['gyeoul', 'nun'], ['yeoreum', 'hae'], ['achim', 'hae'], ['ppangjip', 'ppang'],
  ['gongju', 'wanggwan'], ['wang', 'wanggwan'], ['gongju', 'wang'], ['sobanggwan', 'sobangcha'], ['gyeongchalgwan', 'gyeongchalcha'],
  ['nongbu', 'bat'], ['hwaga', 'geurim'], ['ujuin', 'roket'], ['bat', 'saessak'], ['ssiat', 'saessak'],
  // 5.1차(끝말잇기 낱말): 그림이나 뜻이 겹쳐 헷갈리는 짝
  ['undonghwa', 'sinbal'], ['seullipeo', 'sinbal'], ['seukeiteu', 'sinbal'], ['saengseon', 'mulgogi'], ['songarak', 'son'], ['sonbadak', 'son'],
  ['songarak', 'sonbadak'], ['baksu', 'son'], ['baksu', 'sonbadak'], ['balgarak', 'bal'], ['ipsul', 'ip'], ['ippal', 'ip'], ['ippal', 'ipsul'],
  ['nunsseop', 'nun-eye'], ['meorikarak', 'meori'], ['keurepaseu', 'keureyong'], ['sonamu', 'namu'], ['daenamu', 'namu'], ['daenamu', 'panda'],
  ['danpung', 'gaeul'], ['danpung', 'namunnip'], ['sonagi', 'bi'], ['taepung', 'baram'], ['taepung', 'bi'], ['ubak', 'eoreum'], ['iseul', 'mul'],
  ['samak', 'nakta'], ['samak', 'seoninjang'], ['uju', 'ujuin'], ['uju', 'roket'], ['uju', 'byeol'], ['jihacheol', 'gicha'], ['gichayeok', 'gicha'],
  ['gichayeok', 'jihacheol'], ['gonghang', 'bihaenggi'], ['chigwa', 'ippal'], ['chigwa', 'uisa'], ['miyongsil', 'meorikarak'], ['miyongsil', 'gawi'],
  ['nongjang', 'nongbu'], ['norigongwon', 'noliteo'], ['undongjang', 'gong'], ['undongjang', 'noliteo'], ['yuchiwon', 'eorinijip'],
  ['eohang', 'geumbungeo'], ['eohang', 'mulgogi'], ['naembi', 'ramyeon'], ['yangcho', 'saengil'], ['yangcho', 'keikeu'], ['mateu', 'sijang'],
  ['chimpaenji', 'wonsungi'], ['gorilla', 'wonsungi'], ['gorilla', 'chimpaenji'], ['neukdae', 'gangaji'], ['pyobeom', 'horangi'],
  ['santa', 'seonmul'], ['santa', 'harabeoji'], ['sajin', 'kamera'], ['keurein', 'pokeullein'], ['yoteu', 'bae-boat'], ['hosu', 'bada'],
  ['mullori', 'suyeongjang'], ['mullori', 'bada'], ['seuki', 'sseolmae'], ['seuki', 'nunsaram'], ['gochu', 'maepda'], ['dosirak', 'gimbap'],
  ['jumeokbap', 'bap'], ['jumeokbap', 'gimbap'], ['morae', 'noliteo'], ['gaenari', 'kkot'], ['rama', 'nakta'],
  // 주제 낱말 40개: 흉내말과 그 주인공, 그림이나 뜻이 겹치는 짝
  ['poljjak', 'gaeguri'], ['poljjak', 'kkangchung'], ['bogeul', 'naembi'], ['binggeul', 'paengi'], ['dungsil', 'pungseon'], ['jjaengjjaeng', 'hae'],
  ['jjaengjjaeng', 'yeoreum'], ['bureung', 'jadongcha'], ['chikchik', 'gicha'], ['mureok', 'saessak'], ['ttokttok', 'mun'],
  ['songpyeon', 'tteok'], ['songpyeon', 'mandu'], ['tteokguk', 'tteok'], ['tteokguk', 'guksu'], ['tteokguk', 'songpyeon'], ['giwajip', 'jip'], ['hanbok', 'ot'],
  ['jegi', 'gong'], ['natda', 'jakda'], ['natda', 'jjalda'], ['jjalda', 'jakda'], ['jjalda', 'yeonpil'], ['neolda', 'keuda'], ['jopda', 'jakda'],
  ['manta', 'keuda'], ['jeokda', 'jakda'], ['ttakttakhada', 'mugeopda'], ['ttakttakhada', 'dolmengi'], ['kkaekkeuthada', 'ssitda'],
  ['gukja', 'sutgarak'], ['jugeok', 'sutgarak'], ['gukja', 'jugeok'], ['pokeu', 'sutgarak'], ['jaengban', 'jeopsi'], ['peuraipaen', 'naembi'],
  ['chiyak', 'chitsol'], ['syampu', 'binu'],
  // 두 번째 주제 낱말 50개
  ['chita', 'pyobeom'], ['chita', 'horangi'], ['dangnagwi', 'mal'], ['namuneulbo', 'wonsungi'], ['chamsae', 'bidulgi'], ['kkachi', 'chamsae'],
  ['gongjak', 'buchae'], ['seukeongkeu', 'daramjwi'], ['seukeongkeu', 'neoguri'], ['gang', 'hosu'], ['yeonmot', 'hosu'], ['gang', 'yeonmot'], ['pokpo', 'gang'], ['seom', 'bada'], ['pokpo', 'mul'],
  ['noeul', 'hae'], ['noeul', 'achim'], ['angae', 'gureum'], ['godeureum', 'eoreum'], ['byeolttongbyeol', 'byeol'], ['toseong', 'uju'], ['toseong', 'jigu'],
  ['gimchi', 'baechu'], ['bibimbap', 'bap'], ['tteokbokki', 'tteok'], ['bungeoppang', 'mulgogi'], ['bungeoppang', 'ppang'], ['somsatang', 'gureum'], ['saendeuwichi', 'hambeogeo'],
  ['jjajangmyeon', 'guksu'], ['jjajangmyeon', 'ramyeon'], ['bibimbap', 'tteokguk'],
  ['buk', 'janggu'], ['buk', 'deureom'], ['deureom', 'simbeoljeu'], ['baiollin', 'gita'], ['saeksopon', 'napal'], ['simbeoljeu', 'taembeorin'],
  ['wonpiseu', 'chima'], ['wonpiseu', 'hanbok'], ['jokki', 'ot'], ['jamot', 'ot'], ['apchima', 'chima'], ['apchima', 'wonpiseu'], ['suyeongbok', 'ot'], ['mokgeori', 'paljji'], ['meoritti', 'ribon'], ['meoritti', 'gwimagae'],
];
