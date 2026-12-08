import { Field, parseNumber } from '@/components/form';
import { formatFR, parseFR, todayFR } from '@/lib/dates';
import { LOG_META, type LogEntry, type LogType } from '@/store/car-store';

/** A log entry being edited: every field as typed text. */
export type LogDraft = {
  type: LogType;
  date: string; // JJ/MM/AAAA
  km: string;
  amount: string;
  liters: string;
  note: string;
};

export type LogErrors = Partial<Record<'date' | 'km' | 'amount' | 'liters' | 'note', string>>;

export function emptyDraft(type: LogType): LogDraft {
  return { type, date: todayFR(), km: '', amount: '', liters: '', note: '' };
}

/** Turns a (possibly incomplete) entry, e.g. from voice logging, into an editable draft. */
export function draftFrom(log: Omit<LogEntry, 'id'>): LogDraft {
  const text = (n?: number) => (n === undefined ? '' : String(n).replace('.', ','));
  return {
    type: log.type,
    date: log.date ? formatFR(log.date) : todayFR(),
    km: text(log.km),
    amount: text(log.amount),
    liters: text(log.liters),
    note: log.note ?? '',
  };
}

/** Checks a draft against its type's field rules. Returns the entry to save when valid. */
export function validateDraft(draft: LogDraft): { errors: LogErrors; log?: Omit<LogEntry, 'id'> } {
  const rules = LOG_META[draft.type].fields;
  const errors: LogErrors = {};
  const date = parseFR(draft.date);
  if (!date) errors.date = 'Date invalide (JJ/MM/AAAA)';

  const number = (key: 'km' | 'amount' | 'liters') => {
    if (rules[key] === 'hidden') return undefined;
    const n = parseNumber(draft[key]);
    if (n === undefined && rules[key] === 'required') errors[key] = 'Champ obligatoire';
    else if (Number.isNaN(n)) errors[key] = 'Nombre invalide';
    return n;
  };
  const km = number('km');
  const amount = number('amount');
  const liters = number('liters');
  const note = rules.note === 'hidden' ? '' : draft.note.trim();
  if (rules.note === 'required' && !note) errors.note = 'Champ obligatoire';

  if (Object.keys(errors).length > 0 || !date) return { errors };
  return { errors, log: { type: draft.type, date, km, amount, liters, note: note || undefined } };
}

/** The date / km / description / amount / liters inputs for one entry type. */
export function LogFields({
  draft,
  errors,
  onChange,
}: {
  draft: LogDraft;
  errors: LogErrors;
  onChange: (patch: Partial<LogDraft>) => void;
}) {
  const rules = LOG_META[draft.type].fields;
  const show = (key: keyof typeof rules) => rules[key] !== 'hidden';
  const required = (key: keyof typeof rules) => rules[key] === 'required';

  return (
    <>
      <Field
        label="Date"
        required
        value={draft.date}
        onChangeText={(date) => onChange({ date })}
        placeholder="JJ/MM/AAAA"
        keyboardType="numbers-and-punctuation"
        error={errors.date}
      />
      {show('km') && (
        <Field
          label="Kilométrage (KM)"
          required={required('km')}
          value={draft.km}
          onChangeText={(km) => onChange({ km })}
          placeholder="ex : 95000"
          keyboardType="numeric"
          error={errors.km}
        />
      )}
      {show('note') && (
        <Field
          label={draft.type === 'kilometrage' ? 'Remarque' : 'Description'}
          required={required('note')}
          value={draft.note}
          onChangeText={(note) => onChange({ note })}
          placeholder={draft.type === 'reparation' ? 'ex : Vidange, freins…' : 'ex : Assurance, lavage…'}
          error={errors.note}
        />
      )}
      {show('amount') && (
        <Field
          label="Montant (DH)"
          required={required('amount')}
          value={draft.amount}
          onChangeText={(amount) => onChange({ amount })}
          placeholder="ex : 600"
          keyboardType="decimal-pad"
          error={errors.amount}
        />
      )}
      {show('liters') && (
        <Field
          label="Quantité (L)"
          required={required('liters')}
          value={draft.liters}
          onChangeText={(liters) => onChange({ liters })}
          placeholder="ex : 40"
          keyboardType="decimal-pad"
          error={errors.liters}
        />
      )}
    </>
  );
}
