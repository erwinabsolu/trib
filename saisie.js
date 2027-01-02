'use strict';

// Les contrôles n'écrivent dans le bilan qu'au moment de la réponse.
function answerChip(key, label, active, note = '') {
  const title = esc(label) + (note ? '<small>' + esc(note) + '</small>' : '');
  return btn('select', title, 'chip' + (active ? ' on' : '') + (key === UNKNOWN ? ' unknown' : ''),
    'data-key="' + esc(key) + '" aria-pressed="' + active + '"');
}

function answerForm(kind, fields, alternatives, value) {
  const shortcuts = [...alternatives, optUnknown].map(([key, text]) =>
    answerChip(key, text, key === value)).join('');
  return `<form data-control="${kind}" novalidate>
    ${fields}
    <p id="entry-error" role="alert" hidden></p>
    <button class="primary" type="submit">Continuer</button>
  </form>
  <div class="qr choice shortcuts">${shortcuts}</div>`;
}

function budgetControl(q, value) {
  // Les anciens bilans de promotion contiennent une tranche, sans montant précis.
  const legacy = q.id === 'promo' && ['low', 'middle', 'high'].includes(value);
  const preset = num(value) ? String(value).replace('.', ',') : '';
  const fields = `<label class="money-field">
    <input name="amount" inputmode="decimal" type="text" enterkeyhint="next" autocomplete="off"
      value="${esc(preset)}" placeholder="0" required aria-label="Montant en euros${q.id === 'audio' ? ' hors taxes' : ''}"
      aria-describedby="entry-error"><span aria-hidden="true">€${q.id === 'audio' ? ' HT' : ''}</span>
    </label>`;
  return answerForm('budget', fields, legacy ? [[value, 'Garder ma réponse précédente']] : [], value);
}

function readBudget(raw) {
  const text = raw.trim().replace(/\s*€$/, '');
  if (!/^(?:\d+|\d{1,3}(?:[ \u00a0\u202f]\d{3})+)(?:[,.]\d{1,2})?$/.test(text)) return null;
  const [whole, fraction=''] = text.replace(/\s/g, '').split(/[,.]/);
  const cents = Number(whole + fraction.padEnd(2, '0'));
  if (!Number.isSafeInteger(cents) || cents <= 0 || Math.round(cents / 100 * 100) !== cents) return null;
  return cents / 100;
}

const monthNamesFR = ['Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre','Décembre'];
const paddedDay = n => String(n).padStart(2, '0');
const dateOption = (v, label, selected, disabled = false) =>
  `<option value="${v}"${v === selected ? ' selected' : ''}${disabled ? ' disabled' : ''}>${label}</option>`;

function allowedPeriod(id, ym) {
  if (id === 'created' || id === 'broadcast') return lower(ym) <= REF;
  if (id === 'shootDate') return upper(ym) >= REF;
  return true;
}

function dayMatters(id,ym){return validMonth(ym)&&allowedPeriod(id,ym)}
function dayOptions(id, ym, day) {
  if (!validMonth(ym)) return '';
  const count = Number(upper(ym).slice(-2));
  return dateOption('', 'Non précisé', day) + Array.from({length:count}, (_, index) => {
    const dd = paddedDay(index + 1), d = ym + '-' + dd;
    return dateOption(dd, index + 1, day, (id === 'created' || id === 'broadcast') ? d > REF : id === 'shootDate' && d < REF);
  }).join('');
}

function dateControl(id, value) {
  const created = id === 'created', base = Number(REF.slice(0, 4));
  const saved = lower(value), day = exact(value) ? value.slice(-2) : '';
  const year = saved ? Number(saved.slice(0, 4)) : created ? base - 1 : base;
  const month = saved ? saved.slice(5, 7) : '';
  const ym = year + '-' + month;
  const years = id==='broadcast' ? Array.from({length:base-1900+1},(_,i)=>base-i) : created ? [base - 1, base] : Array.from({length:2100 - base + 1}, (_, i) => base + i);
  if (!years.includes(year)) years.unshift(year);
  const months = monthNamesFR.map((name, i) => {
    const mm = paddedDay(i + 1);
    return dateOption(mm, name, month, !allowedPeriod(id, year + '-' + mm));
  }).join('');
  const showDay = day || dayMatters(id, ym);
  const fields = `<div class="date-fields">
    <label>Mois<select name="month" required aria-describedby="entry-error">
      ${dateOption('', 'Choisir', month)}${months}</select></label>
    <label>Année<select name="year">${years.map(y => dateOption(y, y, year)).join('')}</select></label>
    <label class="day-field"${showDay ? '' : ' hidden'}>Jour (facultatif)<select name="day">${dayOptions(id, ym, day)}</select></label>
  </div>`;
  let alternatives = [];
  if (created) alternatives = [['older', 'Un an ou plus']];
  if (id === 'release') alternatives = has(s.p, 'promo')
    ? [['lastYear', 'Sorti en ' + (base - 1)], ['earlier', 'Sorti avant ' + (base - 1)]]
    : [['released', 'Mon EP est déjà sorti']];
  return answerForm('date', fields, alternatives, value);
}

function controls(q, v) {
  if (q.kind === 'date') return dateControl(q.id, v);
  if (q.kind === 'money' || q.id === 'promo') return budgetControl(q, v);
  if (q.kind === 'expenses') {
    const choices = expenditure.map(([id, label]) => btn('multi',
      esc(label) + '<i>' + ico('check', 16) + '</i>', 'chip',
      'data-key="' + id + '" aria-pressed="' + Boolean(v?.includes(id)) + '"')).join('');
    return '<div class="qr multiChoices">' + choices + '</div>' +
      btn('continueMulti', 'Continuer', 'primary', v?.length ? '' : 'disabled');
  }
  const options = q.kind === 'number' ? trackOptions : q.kind === 'duration'
    ? [['short', 'Moins de 20 min'], [1200, '20 min pile'], ['long', 'Plus de 20 min'], optUnknown]
    : q.options;
  const selected = q.kind === 'number' ? trackBand(v) : q.kind === 'duration' ? durationChoice(v) : v;
  const css = q.kind === 'region' ? 'region' : 'choice ' + q.id;
  return `<div class="qr ${css}">${options.map(([k, t, note]) =>
    answerChip(k, t, k === selected, note)).join('')}</div>`;
}

function handleControlClick(b) {
  const act = b.dataset.act;
  if (act === 'multi') {
    b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true'));
    $('[data-act="continueMulti"]').disabled = !$('[data-act="multi"][aria-pressed="true"]');
  } else if (act === 'continueMulti') {
    const expenses = $$('[data-act="multi"][aria-pressed="true"]').map(el => el.dataset.key);
    if (expenses.length) answer(expenses);
  } else if (act === 'select') {
    const key = b.dataset.key;
    // Rétablir les données précises d’un ancien bilan si le choix n’a pas changé.
    if (current === 'duration') {
      const v = key === '1200' ? 1200 : key;
      answer(durationChoice(s.p.duration) === v ? s.p.duration : v);
    } else if (current === 'tracks' && num(s.p.tracks) && trackBand(s.p.tracks) === key) {
      answer(s.p.tracks);
    } else answer(key);
  } else return false;
  return true;
}

function handleControlChange(t) {
  const form = t.form;
  if (!form?.dataset.control) return false;
  t.removeAttribute('aria-invalid');
  form.querySelector('#entry-error').hidden = true;
  if (form.dataset.control !== 'date' || t.name === 'day') return true;
  const {month, year, day} = form.elements;
  for (const option of month.options) {
    if (option.value) option.disabled = !allowedPeriod(current, year.value + '-' + option.value);
  }
  if (month.selectedOptions[0]?.disabled) month.value = '';
  const ym = year.value + '-' + month.value;
  day.closest('label').hidden = !dayMatters(current, ym);
  day.innerHTML = dayOptions(current, ym, '');
  return true;
}

function handleControlSubmit(form) {
  if (!form?.dataset.control) return false;
  const invalid = (input, message) => {
    const error = form.querySelector('#entry-error');
    error.hidden = false;
    error.textContent = message;
    input.setAttribute('aria-invalid', 'true');
    input.focus();
    return true;
  };
  if (form.dataset.control === 'budget') {
    const input = form.elements.amount;
    const value = readBudget(input.value);
    if (value === null) return invalid(input, 'Indique un montant positif, avec deux décimales au maximum.');
    answer(value);
  } else {
    const {month, year, day} = form.elements;
    const ym = year.value + '-' + month.value;
    if (!month.value || !allowedPeriod(current, ym)) return invalid(month, 'Choisis un mois.');
    answer(day.value && !day.closest('label').hidden ? ym + '-' + day.value : ym);
  }
  return true;
}

// Les dates et les budgets se saisissent désormais sur une seule page.
function backInControl() { return false; }
