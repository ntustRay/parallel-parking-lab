import { FLEET } from './fleet.js';
import { STATIONS, VENUES } from './grounds.js';
import { photoUrl } from './model-assets.js';
import { unlocked } from './progress.js';

const $ = (id) => document.getElementById(id);
const lock =
  '<svg width="14" height="16" viewBox="0 0 16 18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 8V5a4 4 0 0 1 8 0v3"/><rect x="2" y="8" width="12" height="9" rx="2"/></svg>';

export function venueButtons(container, choose) {
  const buttons = Object.entries(VENUES).map(([id, name]) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.venue = id;
    button.innerHTML = '<img alt=""><span>' + name + '</span>';
    button.querySelector('img').src = photoUrl(id + '.webp');
    button.onclick = () => choose(id);
    container.append(button);
    return button;
  });
  return (venue) => {
    for (const b of buttons)
      b.setAttribute('aria-pressed', String(venue === b.dataset.venue));
  };
}

export function garage() {
  const sedan = $('studio').src;
  const photos = FLEET.map((v) =>
    v.id === 'sedan' ? sedan : photoUrl(v.id + '-studio.webp'),
  );
  let selected, preview, available;
  const buttons = FLEET.map((spec, i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.vehicle = spec.id;
    button.innerHTML = '<img alt="">' + lock;
    button.querySelector('img').src = photos[i];
    button.onclick = () => show(i);
    $('garage').append(button);
    return button;
  });
  function show(index) {
    preview = index;
    const spec = FLEET[index],
      locked = index >= available;
    if (!locked) selected = spec;
    if ($('studio').src !== photos[index]) $('studio').src = photos[index];
    $('studio').alt = spec.name;
    $('vehicle-name').textContent = spec.name;
    $('vehicle-number').textContent = index + 1 + ' / ' + FLEET.length;
    $('garage-progress').textContent =
      '已解鎖 ' + available + ' / ' + FLEET.length;
    $('vehicle-hint').textContent = locked
      ? '再通過 ' + (index - available + 1) + ' 個不同關卡解鎖'
      : available === FLEET.length
        ? '全車系已解鎖'
        : '下一款 · ' + FLEET[available].name + '，再過 1 關解鎖';
    $('return-car').hidden = !locked;
    $('return-car').textContent = '返回' + selected.name;
    $('start').disabled = locked;
    $('studio').parentElement.classList.toggle('locked', locked);
    for (const key of ['length', 'width', 'wheelbase'])
      $('vehicle-' + key).textContent = spec[key].toFixed(2);
    buttons.forEach((b, i) => {
      const title =
        FLEET[i].name +
        (i >= available ? '，累計通過 ' + (i - 1) + ' 關解鎖' : '');
      b.title = title;
      b.setAttribute('aria-label', title);
      b.setAttribute('aria-pressed', String(i === index));
      b.classList.toggle('locked', i >= available);
    });
  }
  $('return-car').onclick = () => show(FLEET.indexOf(selected));
  $('previous-car').onclick = () =>
    show((preview + FLEET.length - 1) % FLEET.length);
  $('following-car').onclick = () => show((preview + 1) % FLEET.length);
  return {
    open(spec, best) {
      available = unlocked(best).length;
      show(FLEET.indexOf(spec));
    },
    selected: () => selected,
    photo: (spec) => photos[FLEET.indexOf(spec)],
  };
}

export function stationList(current, best, choose) {
  const list = $('station-list');
  list.replaceChildren(
    ...STATIONS.map(({ kind, name }, i) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.station = kind;
      button.setAttribute('aria-pressed', String(current === kind));
      const record = Object.hasOwn(best, kind)
        ? '最佳 ' + best[kind] + ' 分'
        : '尚未通關';
      button.innerHTML =
        '<span>0' +
        (i + 1) +
        '</span><strong>' +
        name +
        '</strong><small>' +
        (current === kind ? '目前關卡' : record) +
        '</small>';
      button.onclick = () => choose(kind);
      return button;
    }),
  );
}
