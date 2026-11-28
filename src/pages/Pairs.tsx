import { useState } from 'react';
import { Editable } from '../components/Editable';
import { COLORS } from '../data/starter';
import { eighths, profileOf } from '../lib/engine';
import { go } from '../lib/router';
import { groupsOf, useStore } from '../lib/store';
import type { Color, SharedResult } from '../lib/types';

/**
 * צירופים: לכל זוג צבעים (כולל אותו צבע מול עצמו) שני כיוונים, כי מה שעובד ממני אליו
 * לא בהכרח עובד ממנו אליי. בכל כיוון: איך להשיג את המירב, ואיפה זה נשבר.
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
        <p className="lead">בחרו תא בטבלה. כל תא הוא כיוון אחד: הצבע שלי בשורה, והצבע של האדם השני בעמודה. ליחסים יש שני כיוונים, ולכן מוצגים שניהם. לכל כיוון יש מירב, שהוא מה שכדאי להשיג, וכשל, שהוא המקום שבו היחסים נשברים.</p>
      </header>

      <section className="panel">
        <div className="pair-matrix" role="table" aria-label="צירופי צבעים">
          <div className="pm-corner" role="columnheader">אני / הוא</div>
          {COLORS.map((c) => (
            <div key={`h-${c}`} className={`pm-head tone-${c}`} role="columnheader">
              <span className="chip">{name(c)}</span>
            </div>
          ))}
          {COLORS.map((a) => (
            <div key={`r-${a}`} className="pm-row" role="row">
              <div className={`pm-head tone-${a}`} role="rowheader">
                <span className="chip">{name(a)}</span>
              </div>
              {COLORS.map((b) => {
                const active = from === a && to === b;
                return (
                  <button
                    key={`${a}-${b}`}
                    type="button"
                    role="cell"
                    className={`pm-cell tone-${a} ${active ? 'active' : ''}`}
                    aria-pressed={active}
                    onClick={() => select(a, b)}
                  >
                    <b>{lib.pairs[`${a}-${b}`].title}</b>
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

/** שני אנשים מהמפה הכללית: בוחרים קבוצה (או כולם), ואז שני אנשים מתוכה */
function PeoplePair() {
  const shared = useStore((s) => s.shared);
  const groups = useStore((s) => s.groups);
  const readings = useStore((s) => s.readings);
  const lib = useStore((s) => s.library);
  const [group, setGroup] = useState('');
  const [idA, setIdA] = useState('');
  const [idB, setIdB] = useState('');

  const names = [...new Set([...groups.map((g) => g.name), ...shared.flatMap(groupsOf)])];
  const inGroup = group ? shared.filter((r) => groupsOf(r).includes(group)) : shared;
  const a = inGroup.find((r) => r.id === idA);
  const b = inGroup.find((r) => r.id === idB);
  const profile = (r: SharedResult) => {
    const mix = r.mix && COLORS.every((c) => r.mix[c] !== undefined) ? (r.mix as Record<Color, number>) : undefined;
    return profileOf(r, mix);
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
        {inGroup.map((r) => (
          <option key={r.id} value={r.id}>{r.name}</option>
        ))}
      </select>
    </label>
  );

  return (
    <section className="panel pp">
      <h2>שני אנשים מהמפה הכללית</h2>
      <p className="lead">בחרו קבוצה, או כולם. אחר כך בחרו שני אנשים מתוכה. הצבע הראשי והמשני של כל אחד נקבעים לפי המיקום במפה, והצירוף ביניהם מוצג משני הצדדים.</p>
      <div className="pp-row">
        <label className="pp-pick">
          <span className="label">קבוצה</span>
          <select value={group} onChange={(e) => (setGroup(e.target.value), setIdA(''), setIdB(''))} aria-label="קבוצה">
            <option value="">כולם ({shared.length})</option>
            {names.map((g) => (
              <option key={g} value={g}>{g} ({shared.filter((r) => groupsOf(r).includes(g)).length})</option>
            ))}
          </select>
        </label>
        {picker(idA, setIdA, 'האדם הראשון')}
        {picker(idB, setIdB, 'האדם השני')}
      </div>

      {profA && profB ? (
        <>
          <p className="hint">
            {a!.name}: {lib.profiles[profA.main].name} {eighths(profA.shares[profA.main])}
            {profA.mixed ? ` ו${lib.profiles[profA.second].name} ${eighths(profA.shares[profA.second])}, מעורב` : ''}.
            {' '}{b!.name}: {lib.profiles[profB.main].name} {eighths(profB.shares[profB.main])}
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
          {history.length === 0 ? (
            <p className="hint">אין אבחונים שמורים במכשיר. אחרי אבחון שלכם יופיע כאן הצירוף בכל תאריך.</p>
          ) : (
            <ol className="pp-history">
              {history.map((r) => {
                const mine = profileOf(r, r.mix);
                const pair = lib.pairs[`${mine.main}-${profB.main}`];
                return (
                  <li key={r.at} className={`pp-item tone-${mine.main}`}>
                    <span className="label">{new Date(r.at).toLocaleDateString('he-IL')}</span>
                    <span>אני: {lib.profiles[mine.main].name} {eighths(mine.shares[mine.main])}{mine.mixed ? `, מעורב עם ${lib.profiles[mine.second].name}` : ''} · {b.name}: {lib.profiles[profB.main].name}</span>
                    <b>{pair.title}</b>
                  </li>
                );
              })}
            </ol>
          )}
        </>
      )}
    </section>
  );
}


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
          <article key={key} className={`panel pair-side tone-${me}`}>
            <span className="label">
              {same ? 'שני אנשים מאותו צבע' : `מהצד של ${lib.profiles[me].name} מול ${lib.profiles[them].name}`}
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

/** צירוף משני לאדם מעורב: מוצג קומפקטי, בלי השדות המלאים */
function PairSecondary({ a, b }: { a: Color; b: Color }) {
  const lib = useStore((s) => s.library);
  const pair = lib.pairs[`${a}-${b}`];
  return (
    <article className={`panel pair-side tone-${a}`}>
      <span className="label">צירוף משני: {lib.profiles[a].name} מול {lib.profiles[b].name}</span>
      <h3>{pair.title}</h3>
      <p>{pair.doThis}</p>
    </article>
  );
}
