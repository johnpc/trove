import { useState, type Ref } from 'react';
import { joinQuote, quoteView, splitQuote, typedPart } from './quoteSplit';

/** Mail's body: the writing area, and under it the message being answered as
 * a quote — a rule down its side, its own words in grey — never raw "> "
 * lines in the field you type in. The draft still stores one body, the typed
 * part then the quote, so what is sent is exactly what it always was.
 * "Edit quoted text" folds the quote back into the field, markers and all. */
export function ComposeBody({
  value,
  onChange,
  fieldRef,
}: {
  value: string;
  onChange: (body: string) => void;
  fieldRef: Ref<HTMLTextAreaElement>;
}) {
  // Fixed when the draft opens (see typedPart): what is typed below it later
  // must not be mistaken for part of it.
  const [quote, setQuote] = useState(() => splitQuote(value).quote);
  const typed = typedPart(value, quote);
  return (
    <>
      {/* Mail's body: no box, no caption — the page is the sheet of paper. */}
      <textarea
        ref={fieldRef}
        className={`compose__text${quote ? ' compose__text--above-quote' : ''}`}
        aria-label="Message"
        placeholder="Message"
        value={typed}
        onChange={(e) => onChange(joinQuote(e.target.value, quote))}
        rows={quote ? 5 : 12}
        data-testid="compose-body"
      />
      {quote && <QuoteBlock quote={quote} onEdit={() => setQuote('')} />}
    </>
  );
}

function QuoteBlock({ quote, onEdit }: { quote: string; onEdit: () => void }) {
  const view = quoteView(quote);
  return (
    <section className="compose__quote" aria-label="Quoted message" data-testid="compose-quote">
      <p className="compose__quote-header">{view.header}</p>
      <blockquote className="compose__quote-body">
        {view.lines.map((line, i) => (
          // Blank lines keep their height: a paragraph break in the original is one here.
          <p key={i}>{line || ' '}</p>
        ))}
      </blockquote>
      <button
        type="button"
        className="compose__quote-edit"
        onClick={onEdit}
        data-testid="compose-quote-edit"
      >
        Edit quoted text
      </button>
    </section>
  );
}
