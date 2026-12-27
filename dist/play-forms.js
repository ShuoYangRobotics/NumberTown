import { getCharacterArrangements } from './arrangements.js';

// Keep the illustrated models as the canonical character definitions. At
// play time start with the existing single column, followed by the design
// and then its special shapes. A tower already in the cycle appears once.
const cycles = new Map();
export function playForms(number) {
  if (!cycles.has(number)) {
    const forms = getCharacterArrangements(number);
    const tower = forms.find(f => f.width === 1 && f.height === number && f.depth === 1);
    if (number > 0 && !tower) throw new Error(`Missing tower for ${number}`);
    cycles.set(number, !tower || tower === forms[0] ? forms :
      Object.freeze([tower, ...forms.filter(form => form !== tower)]));
  }
  return cycles.get(number);
}

export const startingForm = number => playForms(number)[0];
export function nextPlayForm(number, currentId) {
  const forms = playForms(number);
  const index = forms.findIndex(form => form.formId === currentId);
  return forms[(index + 1) % forms.length];
}

export function formName(form) {
  if (form.number === 0) return 'Floating smile';
  if (form === startingForm(form.number)) return 'Tower';
  if (form.formId === 'original') return form.number === 80 ? 'Superhero' : 'Original design';
  return form.label;
}
