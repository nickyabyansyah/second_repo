// Data kartu berasal dari HTML; API menyediakan gambar dan video.
const api = 'https://valorant-api.com/v1/';
const dialog = document.getElementById('detail');
const content = document.getElementById('detail-content');
const cards = document.querySelectorAll('.card[data-kind]');
function node(tag, text) {
  const el = document.createElement(tag);
  if (text) el.textContent = text;
  return el;
}
function addVideo(url, label) {
  const video = node('video');
  video.controls = true;
  video.playsInline = true;
  video.preload = 'none';
  video.src = url;
  content.append(node('h3', label), video);
}
function youtubeLink(name) {
  const link = node('a', 'Cari video di YouTube ↗');
  link.className = 'video-link';
  link.href = 'https://www.youtube.com/results?search_query=' + encodeURIComponent('valorant ' + name + ' showcase');
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  content.append(link);
}
function preview(card) {
  const item = card.item || {};
  const name = card.dataset.name;
  content.replaceChildren(node('h2', name), node('p', card.querySelector('.item-role').textContent), node('p', card.querySelector('.item-description').textContent));
  if (item.image) {
    const img = node('img'); img.src = item.image; img.alt = name; content.append(img);
  }
  let count = 0;
  if (card.dataset.kind === 'agent') {
    (item.abilities || []).forEach(ability => {
      if (ability.video) { addVideo(ability.video, ability.displayName); count++; }
    });
  } else if (item.video) { addVideo(item.video, 'Skin preview'); count++; }
  if (!count) content.append(node('p', 'Video preview belum tersedia dari API.'));
  youtubeLink(name);
  dialog.showModal();
}
cards.forEach(card => card.querySelector('button').addEventListener('click', () => preview(card)));
async function get(path) {
  const response = await fetch(api + path);
  if (!response.ok) throw Error('API error');
  return (await response.json()).data;
}
function setImage(card, url) {
  if (!url) return;
  card.item.image = url;
  const img = card.querySelector('.item-image');
  img.onload = () => { img.hidden = false; img.parentElement.classList.remove('placeholder'); };
  img.onerror = () => { img.hidden = true; };
  img.src = url;
}
async function load() {
  const status = document.getElementById('status');
  status.textContent = 'Memuat gambar dan video...';
  const results = await Promise.allSettled([
    get('agents?isPlayableCharacter=true'), get('weapons/skins'), get('competitivetiers')
  ]);
  const data = i => results[i].status === 'fulfilled' ? results[i].value : [];
  cards.forEach(card => {
    const name = card.dataset.name;
    const agent = card.dataset.kind === 'agent';
    const found = data(agent ? 0 : 1).find(x => x.displayName === name);
    card.item = {};
    if (!found) return;
    if (agent) {
      setImage(card, found.fullPortrait || found.displayIcon);
      card.item.abilities = (found.abilities || []).filter(a => a.video);
    } else {
      setImage(card, found.displayIcon || found.chromas?.[0]?.fullRender || found.levels?.find(l => l.displayIcon)?.displayIcon);
      card.item.video = found.levels?.find(l => l.streamedVideo)?.streamedVideo || found.chromas?.find(c => c.streamedVideo)?.streamedVideo;
    }
  });
  const seasons = data(2);
  const rankTiers = { 'Immortal 2': 25, 'Ascendant 1': 21 };
  document.querySelectorAll('.rank-icon').forEach(img => {
    const tier = seasons.flatMap(s => s.tiers || []).find(t =>
      t.tier === rankTiers[img.dataset.rank] && t.largeIcon);
    if (tier) {
      const remote = new Image();
      remote.onload = () => { img.src = remote.src; };
      remote.src = tier.largeIcon;
    }
  });
  status.textContent = results.some(r => r.status === 'rejected') ? 'Sebagian data gagal dimuat. Periksa internet lalu refresh.' : '';
}
document.getElementById('close').addEventListener('click', () => dialog.close());
dialog.addEventListener('close', () => {
  content.querySelectorAll('video').forEach(v => { v.pause(); v.removeAttribute('src'); v.load(); });
  content.replaceChildren();
});
dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
load();
