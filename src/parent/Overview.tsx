// 보호자: 한눈에 보기(5차) — 놀이 시간, 이번 주 놀이, 읽기 발현 지표(주별 추이·낱말별), 익힌 낱말.
// 그래프는 한 계열씩(작은 그림 여러 장). 서로 다른 지표를 한 그림에 겹치지 않는다. 숫자 표도 함께 볼 수 있다.
import { useState } from 'react';
import type { SaveData } from '../storage/store';
import { readingTrend, silentWords, usageDays, roundsThisWeek, learnedCounts, type WeekPoint, chainListening } from './stats';
import { WORDS } from '../content/words';

const SERIES = '#2F9E8F';   // 한 계열 색(밝은 배경 대비 3:1 이상, 검증함)
const nameOf = (id: string) => WORDS.find(w => w.id === id)?.text ?? id;

/** 날짜별 막대(놀이 시간). 오늘과 가장 긴 날만 숫자를 단다. */
function UsageBars({ days }: { days: { label: string; min: number }[] }) {
  const W = 640, H = 150, pad = 26, bw = (W - pad * 2) / days.length;
  const max = Math.max(10, ...days.map(d => d.min));
  const top = days.reduce((a, d, i) => (d.min > days[a].min ? i : a), 0);
  return (
    <svg viewBox={`0 0 ${W} ${H + 24}`} className="p-chart" role="img" aria-label="최근 14일 놀이 시간">
      <line x1={pad} x2={W - pad} y1={H} y2={H} stroke="#D9D2E6" strokeWidth="1" />
      {days.map((d, i) => {
        const h = (d.min / max) * (H - 24), x = pad + i * bw + 3, show = d.min > 0 && (i === days.length - 1 || i === top);
        return (
          <g key={d.label}>
            <title>{`${d.label} · ${d.min}분`}</title>
            <rect x={pad + i * bw} y={0} width={bw} height={H} fill="transparent" />
            {d.min > 0 && <path d={`M${x} ${H} V${H - h + 4} Q${x} ${H - h} ${x + 4} ${H - h} H${x + bw - 10} Q${x + bw - 6} ${H - h} ${x + bw - 6} ${H - h + 4} V${H} Z`} fill={SERIES} />}
            {show && <text x={x + (bw - 6) / 2} y={H - h - 6} textAnchor="middle" className="p-chart-val">{d.min}분</text>}
            {(i % 2 === 1 || i === days.length - 1) && <text x={x + (bw - 6) / 2} y={H + 18} textAnchor="middle" className="p-chart-axis">{i === days.length - 1 ? '오늘' : d.label}</text>}
          </g>
        );
      })}
    </svg>
  );
}

/** 주별 비율 선(한 지표). 판이 없는 주는 점을 찍지 않고 선을 끊는다. */
function TrendLine({ points, title }: { points: WeekPoint[]; title: string }) {
  const W = 300, H = 120, pad = 22, step = (W - pad * 2) / (points.length - 1);
  const xy = points.map((p, i) => (p.total ? [pad + i * step, H - 10 - (p.hit / p.total) * (H - 30)] as const : null));
  const segs: string[] = []; let cur = '';
  xy.forEach(p => { if (p) cur += `${cur ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)} `; else if (cur) { segs.push(cur); cur = ''; } });
  if (cur) segs.push(cur);
  const last = [...points].reverse().find(p => p.total);
  return (
    <figure className="p-mini">
      <figcaption>{title}<b>{last ? ` ${Math.round((last.hit / last.total) * 100)}%` : ' –'}</b></figcaption>
      <svg viewBox={`0 0 ${W} ${H + 18}`} className="p-chart" role="img" aria-label={`${title} 주별 추이`}>
        <line x1={pad} x2={W - pad} y1={H - 10} y2={H - 10} stroke="#D9D2E6" strokeWidth="1" />
        <line x1={pad} x2={W - pad} y1={20} y2={20} stroke="#EEE7F6" strokeWidth="1" />
        <text x={pad - 4} y={24} textAnchor="end" className="p-chart-axis">100</text>
        {segs.map((d, i) => <path key={i} d={d} fill="none" stroke={SERIES} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />)}
        {xy.map((p, i) => p && (
          <g key={i}>
            <title>{`${points[i].label} 주 · ${points[i].hit} / ${points[i].total}`}</title>
            <circle cx={p[0]} cy={p[1]} r="12" fill="transparent" />
            <circle cx={p[0]} cy={p[1]} r="4.5" fill={SERIES} stroke="#fff" strokeWidth="2" />
          </g>
        ))}
        {points.map((p, i) => (i % 2 === 1 || i === points.length - 1) &&
          <text key={i} x={pad + i * step} y={H + 12} textAnchor="middle" className="p-chart-axis">{i === points.length - 1 ? '이번 주' : p.label}</text>)}
      </svg>
    </figure>
  );
}

export function Overview({ data }: { data: SaveData }) {
  const [table, setTable] = useState(false);
  const days = usageDays(data);
  const today = days.at(-1)!.min, week = days.slice(-7).reduce((a, d) => a + d.min, 0);
  const r = roundsThisWeek(data), learned = learnedCounts(data), ch = chainListening(data);
  const t = readingTrend(data);
  const silent = silentWords(data).slice(0, 24);
  const trends: [string, string, WeekPoint[]][] = [
    ['짝 맞추기', '낱말 카드를 듣지 않고 맞게 이은 쌍', t.match],
    ['낱말 퍼즐', '도전 단계에서 실수·힌트 없이 푼 판', t.puzzle],
    ['문장 퍼즐', '글자 중심 단계에서 블록을 듣지 않고 푼 판', t.sentence],
  ];
  return (
    <>
      <section>
        <h3>놀이 시간</h3>
        <div className="p-tiles">
          <div><b>{today}분</b><span>오늘</span></div>
          <div><b>{week}분</b><span>최근 7일</span></div>
          <div><b>{r.puzzle + r.sentence + r.match + r.chain}판</b><span>이번 주 (낱말 {r.puzzle} · 문장 {r.sentence} · 짝 {r.match} · 끝말 {r.chain})</span></div>
        </div>
        <UsageBars days={days} />
        <p className="p-note">화면이 켜져 있고 놀이 중일 때만 셉니다(보호자 화면을 연 시간은 빼요).</p>
      </section>

      <section>
        <h3>읽기 발현 지표 <small className="p-sub">최근 8주</small></h3>
        <p className="p-note">소리 도움 없이 글자를 알아본 비율이에요. 듣는 것은 언제나 괜찮은 행동이라 아이에게 감점처럼 보이지 않으며, 올라가기 시작하면 글자를 스스로 읽기 시작했다는 신호입니다.</p>
        <div className="p-minis">{trends.map(([n, , pts]) => <TrendLine key={n} title={n} points={pts} />)}</div>
        <ul className="p-list">{trends.map(([n, desc]) => <li key={n}><b>{n}</b>: {desc}</li>)}</ul>
        <button type="button" className="p-btn" onClick={() => setTable(v => !v)}>{table ? '표 닫기' : '숫자로 보기'}</button>
        {table && (
          <table className="p-table">
            <thead><tr><th>주(월요일)</th>{trends.map(([n]) => <th key={n} className="n">{n}</th>)}</tr></thead>
            <tbody>{t.match.map((w, i) => (
              <tr key={w.week}><td>{w.label}</td>{trends.map(([n, , pts]) => <td key={n} className="n">{pts[i].total ? `${pts[i].hit} / ${pts[i].total}` : '–'}</td>)}</tr>
            ))}</tbody>
          </table>
        )}
        <h4>소리 없이 알아본 낱말</h4>
        {silent.length
          ? <div className="p-chips">{silent.map(s => <span key={s.id}>{nameOf(s.id)}<b>{s.count}</b></span>)}</div>
          : <p className="p-note">아직 없어요. 짝 맞추기에서 낱말 카드를 듣지 않고 잇거나, 낱말 퍼즐 도전 단계를 단번에 풀면 여기에 모여요.</p>}
      </section>

      <section>
        <h3>익힌 낱말·문장</h3>
        <p className="p-note">3일 넘게 간격을 두고 다시 나와도 순조롭게 푼 것: 낱말 퍼즐 <b>{learned.puzzle}</b>개 · 짝 맞추기 <b>{learned.match}</b>개 · 문장 퍼즐 <b>{learned.sentence}</b>개 · 끝말잇기 <b>{learned.chain}</b>개. 게임 탭에서 자세히 볼 수 있어요.</p>
      </section>

      <section>
        <h3>첫소리 듣기 <small className="p-sub">끝말잇기 · 최근 4주</small></h3>
        {ch.total
          ? <p className="p-note">끝소리를 듣고 그 소리로 시작하는 낱말을 한 번에 고른 횟수 <b>{ch.hit} / {ch.total}</b> ({ch.rounds}판). 낱말을 소리 덩어리로 나눠 듣는 힘(음운 인식)이 자라는 모습이에요. 읽기 바로 전 단계의 기초 능력입니다.</p>
          : <p className="p-note">아직 끝말잇기 기록이 없어요.</p>}
      </section>
    </>
  );
}
