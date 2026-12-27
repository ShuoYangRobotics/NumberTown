import { formName, playForms } from './play-forms.js';

// A small oblique projection of the actual cells. Each exposed top and side
// face is drawn before the front, including the inside walls of open shapes.
export function shapePreview(form) {
  const { cells, width, height, depth } = form;
  const angled = form.formId === 'spread-wings';
  const inset = .14;
  const w = width + depth * .4, h = height + depth * .28;
  const view = angled ? '-.65 1.1 14.7 10.8' : [-inset, -inset, w + 2 * inset, h + 2 * inset].join(' ');
  const tilt = angled ? ' transform="rotate(-45 6.5 6.5)"' : '';
  const occupied = new Set(cells.map(c => [c.x, c.y, c.z ?? 0].join()));
  const ordered = [...cells].sort((a, b) => (a.z ?? 0) - (b.z ?? 0) || b.y - a.y || a.x - b.x);
  // Merge runs of identical colors to keep the gallery small even for Ninety.
  const paths = [];
  let last;
  for (const cell of ordered) {
    const z = cell.z ?? 0;
    const x = cell.x + (depth - 1 - z) * .4;
    const y = height - 1 - cell.y + (z + 1) * .28;
    const fill = cell.color, stroke = cell.outline || form.dark;
    if (!last || fill !== last.fill || stroke !== last.stroke) {
      last = { fill, stroke, front: '', side: '', top: '' };
      paths.push(last);
    }
    last.front += `M${x} ${y}h1v1h-1Z`;
    if (!occupied.has([cell.x + 1, cell.y, z].join())) last.side += `M${x+1} ${y}l.4 -.28v1l-.4 .28Z`;
    if (!occupied.has([cell.x, cell.y + 1, z].join())) last.top += `M${x} ${y}l.4 -.28h1l-.4 .28Z`;
  }
  const faces = paths.map(({ fill, stroke, front, side, top }) =>
    `<g fill="${fill}" stroke="${stroke}" stroke-width=".047"><path d="${side}${top}${front}"/><path fill="#172637" fill-opacity=".19" d="${side}"/><path fill="#fff" fill-opacity=".24" d="${top}"/></g>`
  ).join('');
  return `<svg viewBox="${view}" aria-hidden="true"><g stroke-linejoin="round"${tilt}>${faces}</g></svg>`;
}

export function mountShapeGallery(dialog, choose) {
  const grid = dialog.querySelector('.shape-grid');
  const heading = dialog.querySelector('h2');
  const count = dialog.querySelector('.gallery-count');
  dialog.querySelector('.dialog-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close();
  });
  return player => {
    const forms = playForms(player.number);
    heading.textContent = player.name;
    count.textContent = `${forms.length} shapes · ${player.number} cubes in every one`;
    grid.replaceChildren(...forms.map(form => {
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-pressed', String(player.formId === form.formId));
      button.innerHTML = shapePreview(form);
      const label = document.createElement('span');
      label.textContent = formName(form);
      button.append(label);
      button.addEventListener('click', () => { dialog.close(); choose(form); });
      return button;
    }));
    dialog.showModal();
    grid.scrollTop = 0;
    const current = grid.querySelector('[aria-pressed=true]');
    if (current) current.focus();
  };
}
