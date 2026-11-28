import { Editable } from '../components/Editable';
import { COLORS } from '../data/starter';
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
    </div>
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
