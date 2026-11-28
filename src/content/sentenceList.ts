// 문장 목록(4.5차, 고정). 한 줄 = 한 문장, 블록을 말하는 순서대로 적는다.
// 역할: S 누가(이/가) · O 무엇을(을/를) · P 어디서(에서) · A 어디에(에) · T 무엇으로(로/으로) · V 어떻게(해요체)
// 조사는 받침에 따라 자동으로 붙는다. 낱말의 성질·동사의 틀(actions.ts)로 뜻이 맞는지 검사한다(npm run validate).
// 높임말이 필요한 할머니·할아버지는 먹다·마시다·자다·주다와 함께 쓰지 않는다(드세요·주무세요는 아직 어렵다).
// yeona = 아이 이름(문장 주인공).
export const SENTENCE_TABLE = `
S:tokki V:dallida
S:gangaji V:jada
S:agi V:jada
S:ori V:heeomchida
S:mulgogi V:heeomchida
S:nabi V:nalda
S:bidulgi V:nalda
S:bihaenggi V:nalda
S:goyangi V:sumda
S:yeona V:chumchuda
S:chingu V:insahada
S:gasu V:noraehada
S:halmeoni V:geotda
S:penggwin V:geotda
S:appa V:dallida
S:yeona V:nolda
S:wonsungi V:nolda
S:dolgorae V:heeomchida
S:yeona V:gippeuda
S:agi V:seulpeuda
S:gangaji V:baegopeuda
S:chingu V:nollada
S:yeona V:sinnada
S:goyangi V:gunggeumhada
S:gom V:hwanada
S:agi V:apeuda
S:kokkiri V:keuda
S:gaemi V:jakda
S:dalpaengi V:neurida
S:roket V:ppareuda
S:eoreum V:chagapda
S:satang V:dalda
S:san V:nopda
S:bam V:eodupda
S:hae V:bakda
S:baem V:gilda
S:subak V:mugeopda
S:pungseon V:gabyeopda
S:guksu V:tteugeopda
S:tajo V:ppareuda
S:geobugi V:neurida
S:yeona O:sagwa V:meokda
S:tokki O:danggeun V:meokda
S:wonsungi O:banana V:meokda
S:daramjwi O:dotori V:meokda
S:agi O:bap V:meokda
S:chingu O:pija V:meokda
S:gangaji O:ppang V:meokda
S:appa O:gimbap V:meokda
S:eomma O:tteok V:meokda
S:yeona O:aiseukeurim V:meokda
S:chingu O:papkon V:meokda
S:haemseuteo O:oksusu V:meokda
S:dwaeji O:subak V:meokda
S:goyangi O:uyu V:masida
S:yeona O:juseu V:masida
S:agi O:uyu V:masida
S:appa O:mul V:masida
S:kokkiri O:mul V:masida
S:yeona O:jajeongeo V:tada
S:chingu O:beoseu V:tada
S:appa O:gicha V:tada
S:eomma O:bihaenggi V:tada
S:ujuin O:roket V:tada
S:yeona O:geune V:tada
S:chingu O:mikkeureomteul V:tada
S:yeona O:siso V:tada
S:appa O:sseolmae V:tada
S:yeona O:kikbodeu V:tada
S:wang O:mal V:tada
S:sobanggwan O:sobangcha V:tada
S:gyeongchalgwan O:gyeongchalcha V:tada
S:yeona O:ot V:ipda
S:appa O:baji V:ipda
S:yeona O:chima V:ipda
S:agi O:ot V:ipda
S:yeona O:yangmal V:sinda
S:chingu O:sinbal V:sinda
S:yeona O:janghwa V:sinda
S:appa O:moja V:sseuda
S:harabeoji O:angyeong V:sseuda
S:gongju O:wanggwan V:sseuda
S:yeona O:moja V:sseuda
S:yeona O:gong V:chada
S:chingu O:gong V:chada
S:appa O:gong V:deonjida
S:yeona O:gong V:deonjida
S:eomma O:mun V:yeolda
S:yeona O:sangja V:yeolda
S:appa O:naengjanggo V:yeolda
S:chingu O:gabang V:yeolda
S:halmeoni O:changmun V:yeolda
S:appa O:mun V:datda
S:yeona O:changmun V:datda
S:eomma O:naengjanggo V:datda
S:nongbu O:ssiat V:simda
S:yeona O:kkot V:simda
S:harabeoji O:namu V:simda
S:chingu O:haebaragi V:simda
S:eomma O:subak V:jareuda
S:yeona O:jongi V:jareuda
S:yorisa O:danggeun V:jareuda
S:appa O:keikeu V:jareuda
S:yeona O:dotori V:jupda
S:chingu O:namunnip V:jupda
S:appa O:jogae V:jupda
S:yeona O:bulgasari V:jupda
S:yeona O:inhyeong V:anda
S:eomma O:agi V:anda
S:appa O:yeona V:anda
S:chingu O:gangaji V:anda
S:halmeoni O:yeona V:anda
S:yeona O:tokki V:anda
S:appa O:geune V:milda
S:yeona O:mun V:milda
S:chingu O:jajeongeo V:milda
S:yeona O:nunsaram V:mandeulda
S:yorisa O:keikeu V:mandeulda
S:eomma O:gimbap V:mandeulda
S:appa O:yeon V:mandeulda
S:halmeoni O:tteok V:mandeulda
S:yeona O:robot V:mandeulda
S:gangaji O:gong V:chatda
S:yeona O:yangmal V:chatda
S:appa O:yeolsoe V:chatda
S:chingu O:peojeul V:chatda
S:daramjwi O:dotori V:chatda
S:halmeoni O:angyeong V:chatda
S:yeona O:seonmul V:juda
S:appa O:kkot V:juda
S:chingu O:satang V:juda
S:yeona O:pyeonji V:juda
S:eomma O:gwaja V:juda
S:yeona O:geurim V:juda
S:yeona O:mujigae V:boda
S:chingu O:byeol V:boda
S:appa O:tellebijeon V:boda
S:agi O:geoul V:boda
S:harabeoji O:dal V:boda
S:halmeoni O:chaek V:ikda
S:yeona O:chaek V:ikda
S:seonsaengnim O:chaek V:ikda
S:appa O:pyeonji V:ikda
S:yeona O:hae V:geurida
S:hwaga O:kkot V:geurida
S:chingu O:jip V:geurida
S:yeona O:hateu V:geurida
S:yeona O:son V:ssitda
S:appa O:eolgul V:ssitda
S:eomma O:sagwa V:ssitda
S:yeona O:bal V:ssitda
S:yorisa O:tomato V:ssitda
S:halmeoni O:jeopsi V:dakda
S:yeona O:geoul V:dakda
S:appa O:sinbal V:dakda
S:harabeoji O:angyeong V:dakda
S:yeona O:pungseon V:bulda
S:chingu O:binutbangul V:bulda
S:yeona O:beullok V:ssata
S:appa O:sangja V:ssata
S:yeona O:sagwa V:ttada
S:nongbu O:podo V:ttada
S:halmeoni O:gyul V:ttada
S:chingu O:ttalgi V:ttada
S:halmeoni O:goguma V:gupda
S:appa O:gamja V:gupda
S:yorisa O:ppang V:gupda
S:yeona O:geumbungeo V:kiuda
S:chingu O:haemseuteo V:kiuda
S:harabeoji O:seoninjang V:kiuda
S:nongbu O:byeongari V:kiuda
S:yeona O:gangaji V:kiuda
S:agi P:chimdae V:jada
S:ori P:suyeongjang V:heeomchida
S:chingu P:gongwon V:dallida
S:yeona P:noliteo V:nolda
S:goyangi A:sangja V:sumda
S:gangaji A:uija V:anjda
S:yeona A:ibul V:sumda
S:saja P:dongmurwon V:jada
S:gasu P:eorinijip V:noraehada
S:tokki P:bat O:danggeun V:meokda
S:yeona P:noliteo O:gong V:chada
S:appa P:bueok O:ppang V:gupda
S:nongbu P:bat O:ssiat V:simda
S:chingu P:doseogwan O:chaek V:ikda
S:daramjwi P:sup O:dotori V:chatda
S:yeona P:gongwon O:yeon V:mandeulda
S:yorisa P:bueok O:gimbap V:mandeulda
S:yeona P:ppangjip O:keikeu V:meokda
S:halmeoni P:gongwon O:kkot V:boda
S:yeona P:dongmurwon O:girin V:boda
S:chingu P:gongwon O:gong V:chada
S:yeona P:sup O:beoseot V:jupda
S:chingu P:noliteo O:mikkeureomteul V:tada
S:yeona P:suyeongjang O:juseu V:masida
S:hwaga T:but O:geurim V:geurida
S:yeona T:keureyong O:hae V:geurida
S:chingu T:yeonpil O:jip V:geurida
S:eomma T:gawi O:jongi V:jareuda
S:appa T:sutgarak O:bap V:meokda
S:chingu T:manwongyeong O:byeol V:boda
S:yeona T:keop O:uyu V:masida
S:halmeoni T:sugeon O:jeopsi V:dakda
S:appa T:beullok O:jip V:mandeulda
S:yeona T:jongi O:bihaenggi V:mandeulda
S:eomma T:binu O:son V:ssitda
S:harabeoji T:kamera O:kkot V:boda
S:yeona T:jeotgarak O:guksu V:meokda
S:yeona P:bueok O:mul V:masida
S:gangaji P:gongwon O:gong V:chatda
S:harabeoji P:bat O:kkot V:simda
S:chingu P:eorinijip O:geurim V:geurida
S:yeona P:jip O:peojeul V:chatda
S:eomma P:jip O:chaek V:ikda
S:appa P:gongwon O:jajeongeo V:tada
S:yeona P:noliteo O:geune V:tada
S:yeona T:yeonpil O:kkot V:geurida
S:chingu T:gawi O:jongi V:jareuda
`;
