import { useState } from 'react';
import { Editable } from '../components/Editable';
import { COLORS } from '../data/starter';
import { blend, mixCss, readable, softCss, solidCss } from '../lib/color';
import { eighths, profileOf } from '../lib/engine';
import { go } from '../lib/router';
import { groupsOf, useStore } from '../lib/store';
import type { Color, Point, Reading, SharedResult } from '../lib/types';

/** תג של צבע: רקע וטקסט שקריאים יחד */
const colorChip = (c: Color) => {
  const r = readable(solidCss(c));
  return { background: r.bg, color: r.fg, borderColor: r.bg };
};
/** תג של אדם: הצבע לפי המיקום שלו במפה, עם טקסט קריא */
const personChip = (p: Point) => {
  const r = readable(blend(p).c);
  return { background: r.bg, color: r.fg, borderColor: r.bg };
};
/** תא בטבלה: צבע ביניים של שתי השורות, עם טקסט קריא */
const cellStyle = (a: Color, b: Color) => {
  const r = readable(mixCss(a, b, 0.5));
  return { background: r.bg, color: r.fg, outlineColor: r.bg };
};

/**
 * צירופים: לכל זוג צבעים (כולל אותו צבע מול עצמו) שני כיוונים, כי מה שעובד ממני אליו
 * לא בהכרח עובד ממנו אליי. בכל כיוון: איך להשיג את המירב, ואיפה זה נשבר.
 * צבע תמיד מופיע ליד הטקסט: בתא הטבלה צבע ביניים של שתי השורות, ובכרטיס מעבר מהצד של כל אחד.
 */
export function Pairs({ from, to }: { from?: Color; to?: Color }) {
  const lib = useStore((s) => s.library);
  const name = (c: Color) => lib.profiles[c].name;
  const select = (a: Color, b: Color) => go(`/pairs/${a}/${b}`);

  return (
    <div className="page">
      <header className="page-head">
        <span className="label">הספרייה</span>
        <h1>צירופים: מה עובד בין שני צבעים, ואיפה זה נשבר</h1>
        <p className="lead">בחרו תא בטבלה. כל תא הוא כיוון אחד: הצבע שלי בשורה, והצבע של האדם השני בעמודה. הרקע של התא הוא צבע ביניים של השניים. ליחסים יש שני כיוונים, ולכן מוצגים שניהם.</p>
      </header>

      <section className="panel">
        <div className="pair-matrix" role="table" aria-label="צירופי צבעים">
          <div className="pm-corner" role="columnheader">אני / הוא</div>
          {COLORS.map((c) => (
            <div key={`h-${c}`} className="pm-head" role="columnheader" style={{ background: softCss(c, 0.55) }}>
              <span className="chip" style={colorChip(c)}>{name(c)}</span>
            </div>
          ))}
          {COLORS.map((a) => (
            <div key={`r-${a}`} className="pm-row" role="row">
              <div className="pm-head" role="rowheader" style={{ background: softCss(a, 0.55) }}>
                <span className="chip" style={colorChip(a)}>{name(a)}</span>
              </div>
              {COLORS.map((b) => {
                const active = from === a && to === b;
                return (
                  <button
                    key={`${a}-${b}`}
                    type="button"
                    role="cell"
                    className={`pm-cell ${active ? 'active' : ''}`}
                    style={cellStyle(a, b)}
                    aria-pressed={active}
                    onClick={() => select(a, b)}
                  >
                    <b>{lib.pairs[`${a}-${b}`].title}</b>
                    <small className="pm-open">פתיחה</small>
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </section>

      {from && to ? (
        <PairDetail a={from} b={to} />
      ) : (
        <p className="hint">בחרו תא בטבלה כדי לפתוח את הצירוף: מה להשיג בו, ואיפה הוא נשבר.</p>
      )}

      <PeoplePair />
    </div>
  );
}

/** מי שאפשר לבחור: אנשים מהמפה הכללית, ואנשים שנשמרו רק במכשיר (בלי כפילויות לפי שם) */
type Entry = { key: string; name: string; groups: string[]; pos: Point; mix?: Partial<Record<Color, number>> };

function entriesFrom(shared: SharedResult[], people: { id: string; name: string; x: number; y: number }[], teams: { name: string; members: string[] }[]): Entry[] {
  const fromMap: Entry[] = shared.map((r) => ({ key: `s-${r.id}`, name: r.name, groups: groupsOf(r), pos: { x: r.x, y: r.y }, mix: r.mix }));
  const names = new Set(shared.map((r) => r.name));
  const fromDevice: Entry[] = people
    .filter((p) => !names.has(p.name))
    .map((p) => ({ key: `l-${p.id}`, name: p.name, groups: teams.filter((t) => t.members.includes(p.id)).map((t) => t.name), pos: { x: p.x, y: p.y } }));
  return [...fromMap, ...fromDevice];
}

/** שני אנשים: בוחרים קבוצה (או כולם), ואז שני אנשים מתוכה. הצירוף ביניהם מוצג משני הצדדים */
function PeoplePair() {
  const shared = useStore((s) => s.shared);
  const groups = useStore((s) => s.groups);
  const devicePeople = useStore((s) => s.people);
  const teams = useStore((s) => s.teams);
  const readings = useStore((s) => s.readings);
  const lib = useStore((s) => s.library);
  const [group, setGroup] = useState('');
  const [keyA, setKeyA] = useState('');
  const [keyB, setKeyB] = useState('');

  const all = entriesFrom(shared, devicePeople, teams);
  const names = [...new Set([...groups.map((g) => g.name), ...all.flatMap((e) => e.groups)])];
  const inGroup = group ? all.filter((e) => e.groups.includes(group)) : all;
  const a = inGroup.find((e) => e.key === keyA);
  const b = inGroup.find((e) => e.key === keyB);
  const profile = (e: Entry) => {
    const mix = e.mix && COLORS.every((c) => e.mix![c] !== undefined) ? (e.mix as Record<Color, number>) : undefined;
    return profileOf(e.pos, mix);
  };
  const profA = a ? profile(a) : undefined;
  const profB = b ? profile(b) : undefined;
  const history = [...readings].reverse();

  // הצירופים בין שני האנשים: הראשי עם הראשי, ואם מישהו מעורב גם המשני שלו
  const combos: [Color, Color][] = [];
  if (profA && profB) {
    const as = profA.mixed ? [profA.main, profA.second] : [profA.main];
    const bs = profB.mixed ? [profB.main, profB.second] : [profB.main];
    as.forEach((x) => bs.forEach((y) => combos.push([x, y])));
  }

  const picker = (value: string, set: (v: string) => void, label: string) => (
    <label className="pp-pick">
      <span className="label">{label}</span>
      <select value={value} onChange={(e) => set(e.target.value)} aria-label={label}>
        <option value="">בחרו אדם ({inGroup.length})</option>
        {inGroup.map((e) => (
          <option key={e.key} value={e.key}>{e.name}</option>
        ))}
      </select>
    </label>
  );

  return (
    <section className="panel pp">
      <h2>שני אנשים</h2>
      <p className="lead">בחרו קבוצה, או כולם, ואז שני אנשים מתוכה. הצבע הראשי והמשני של כל אחד נקבעים לפי המיקום במפה, והצירוף ביניהם מוצג משני הצדדים.</p>
      <div className="pp-row">
        <label className="pp-pick">
          <span className="label">קבוצה</span>
          <select value={group} onChange={(e) => (setGroup(e.target.value), setKeyA(''), setKeyB(''))} aria-label="קבוצה">
            <option value="">כולם ({all.length})</option>
            {names.map((g) => (
              <option key={g} value={g}>{g} ({all.filter((e) => e.groups.includes(g)).length})</option>
            ))}
          </select>
        </label>
        {picker(keyA, setKeyA, 'האדם הראשון')}
        {picker(keyB, setKeyB, 'האדם השני')}
      </div>

      {profA && profB && a && b ? (
        <>
          <div className="pp-people">
            <span className="person-chip" style={personChip(a.pos)}>{a.name}</span>
            <span className="person-chip" style={personChip(b.pos)}>{b.name}</span>
          </div>
          <p className="hint">
            {a.name}: {lib.profiles[profA.main].name} {eighths(profA.shares[profA.main])}
            {profA.mixed ? ` ו${lib.profiles[profA.second].name} ${eighths(profA.shares[profA.second])}, מעורב` : ''}.
            {' '}{b.name}: {lib.profiles[profB.main].name} {eighths(profB.shares[profB.main])}
            {profB.mixed ? ` ו${lib.profiles[profB.second].name} ${eighths(profB.shares[profB.second])}, מעורב` : ''}.
          </p>
          <PairDetail a={combos[0][0]} b={combos[0][1]} />
          {combos.slice(1).map(([x, y]) => (
            <PairSecondary key={`${x}-${y}`} a={x} b={y} />
          ))}
        </>
      ) : (
        <p className="hint">{inGroup.length < 2 ? 'בקבוצה הזו פחות משני אנשים. בחרו קבוצה אחרת או כולם.' : 'בחרו שני אנשים כדי לראות את הצירוף ביניהם.'}</p>
      )}

      {b && profB && (
        <>
          <h3>האבחונים שלי לאורך זמן מול {b.name}</h3>
          <History readings={history} other={profB.main} otherName={b.name} />
        </>
      )}
    </section>
  );
}

function History({ readings, other, otherName }: { readings: Reading[]; other: Color; otherName: string }) {
  const lib = useStore((s) => s.library);
  if (readings.length === 0) {
    return <p className="hint">אין אבחונים שמורים במכשיר. אחרי אבחון שלכם יופיע כאן הצירוף בכל תאריך.</p>;
  }
  return (
    <ol className="pp-history">
      {readings.map((r) => {
        const mine = profileOf(r, r.mix);
        const pair = lib.pairs[`${mine.main}-${other}`];
        return (
          <li key={r.at} className="pp-item" style={personChip(r)}>
            <span className="label">{new Date(r.at).toLocaleDateString('he-IL')}</span>
            <span>
              אני: {lib.profiles[mine.main].name} {eighths(mine.shares[mine.main])}
              {mine.mixed ? `, מעורב עם ${lib.profiles[mine.second].name}` : ''} · {otherName}: {lib.profiles[other].name}
            </span>
            <b>{pair.title}</b>
          </li>
        );
      })}
    </ol>
  );
}

/** כרטיס צירוף: הרקע עובר מהצבע של "אני" לצבע של "הוא", והפס בצד הוא הצבע של "אני" */
function PairDetail({ a, b }: { a: Color; b: Color }) {
  const lib = useStore((s) => s.library);
  const same = a === b;
  const sides: [Color, Color][] = same ? [[a, b]] : [[a, b], [b, a]];

  return (
    <div className="pair-sides">
      {sides.map(([me, them]) => {
        const key = `${me}-${them}`;
        const pair = lib.pairs[key];
        return (
          <article
            key={key}
            className="panel pair-side"
            style={{ background: `linear-gradient(to left, ${softCss(me, 0.7)}, ${softCss(them, 0.7)})`, borderInlineStartColor: solidCss(me) }}
          >
            <span className="chip" style={colorChip(me)}>
              {same ? 'שני אנשים מאותו צבע' : `מהצד של ${lib.profiles[me].name} אל ${lib.profiles[them].name}`}
            </span>
            <Editable section="pairs" item={key} field="title" value={pair.title} as="h3" />

            <h4>מה כדאי לעשות</h4>
            <Editable section="pairs" item={key} field="tips" value={pair.tips} as="ul" />

            <h4>להשיג את המירב</h4>
            <Editable section="pairs" item={key} field="doThis" value={pair.doThis} />

            <h4>היכן זה נכשל</h4>
            <Editable section="pairs" item={key} field="avoidThis" value={pair.avoidThis} />
          </article>
        );
      })}
    </div>
  );
}

/** צירוף משני לאדם מעורב: מוצג קומפקטי, באותו מעבר צבעים */
function PairSecondary({ a, b }: { a: Color; b: Color }) {
  const lib = useStore((s) => s.library);
  const pair = lib.pairs[`${a}-${b}`];
  return (
    <article className="panel pair-side" style={{ background: `linear-gradient(to left, ${softCss(a, 0.7)}, ${softCss(b, 0.7)})`, borderInlineStartColor: solidCss(a) }}>
      <span className="chip" style={colorChip(a)}>
        צירוף משני: {lib.profiles[a].name} אל {lib.profiles[b].name}
      </span>
      <h3>{pair.title}</h3>
      <p>{pair.doThis}</p>
    </article>
  );
}
