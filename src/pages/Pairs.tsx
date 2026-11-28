import { useState } from 'react';
import { Editable } from '../components/Editable';
import { COLORS } from '../data/starter';
import { colorAt } from '../lib/engine';
import { go } from '../lib/router';
import { useStore } from '../lib/store';
import type { Color } from '../lib/types';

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

/** שני אנשים מהמכשיר: הצירוף לפי הצבע הדומיננטי של כל אחד, והיסטוריית האבחונים שלי מולו */
function PeoplePair() {
  const people = useStore((s) => s.people);
  const readings = useStore((s) => s.readings);
  const lib = useStore((s) => s.library);
  const [idA, setIdA] = useState('');
  const [idB, setIdB] = useState('');
  const a = people.find((p) => p.id === idA);
  const b = people.find((p) => p.id === idB);
  const colorA = a ? colorAt(a) : undefined;
  const colorB = b ? colorAt(b) : undefined;
  const history = [...readings].reverse();

  const picker = (value: string, set: (v: string) => void, label: string) => (
    <label className="pp-pick">
      <span className="label">{label}</span>
      <select value={value} onChange={(e) => set(e.target.value)} aria-label={label}>
        <option value="">בחרו אדם</option>
        {people.map((p) => (
          <option key={p.id} value={p.id}>{p.name}</option>
        ))}
      </select>
    </label>
  );

  return (
    <section className="panel pp">
      <h2>שני אנשים מהמפה שלכם</h2>
      <p className="lead">בחרו שני אנשים. הצבע הדומיננטי של כל אחד נקבע לפי המיקום שלו במפה, והצירוף ביניהם מוצג משני הצדדים. מתחת מוצגים האבחונים שלכם לאורך זמן מול האדם השני, כפי שנשמרו במכשיר.</p>
      <div className="pp-row">
        {picker(idA, setIdA, 'האדם הראשון')}
        {picker(idB, setIdB, 'האדם השני')}
      </div>

      {colorA && colorB ? (
        <>
          <p className="hint">{a!.name} נקבע כ{lib.profiles[colorA].name}, ו{b!.name} כ{lib.profiles[colorB].name}.</p>
          <PairDetail a={colorA} b={colorB} />
        </>
      ) : (
        <p className="hint">בחרו שני אנשים כדי לראות את הצירוף ביניהם.</p>
      )}

      {b && (
        <>
          <h3>האבחונים שלי לאורך זמן מול {b.name}</h3>
          {history.length === 0 ? (
            <p className="hint">אין אבחונים שמורים במכשיר. אחרי אבחון שלכם יופיע כאן הצירוף בכל תאריך.</p>
          ) : (
            <ol className="pp-history">
              {history.map((r) => {
                const mine = colorAt(r);
                const pair = lib.pairs[`${mine}-${colorB!}`];
                return (
                  <li key={r.at} className={`pp-item tone-${mine}`}>
                    <span className="label">{new Date(r.at).toLocaleDateString('he-IL')}</span>
                    <span>אני: {lib.profiles[mine].name} · {b.name}: {lib.profiles[colorB!].name}</span>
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
