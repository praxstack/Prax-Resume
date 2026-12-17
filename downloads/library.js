const $ = selector => document.querySelector(selector);
const {version, groups, items} = library;
const release = 'https://github.com/praxstack/Prax-Resume/releases/download/v' + version + '/Prakhar-';
const bundles = ['Engineering', 'Roles', 'Peepul', 'Designs'];
const notes = [
  'Current editions · Delhi, India · Open to relocate anywhere',
  'Seven engineering profiles in two lengths. These earlier editions list Shahjahanpur.',
  'Education and digital learning. These application materials predate the move to Delhi.',
  'Fifteen visual treatments of an earlier résumé. Use the engineering editions for current details.',
  'Original one-page and v3 copies with the previous location.'
];
const slug = name => name.toLowerCase().replaceAll(' ', '-');
const names = ['All', ...groups];
let category = names.find(name => slug(name) === location.hash.slice(1)) || 'All';
const query = $('input'), lengthFilter = $('select');
const icon = name => '<svg aria-hidden="true"><use href="#' + name + '"/></svg>';
const size = kb => kb < 1024 ? kb+' KB' : (kb/1024).toFixed(1)+' MB';
$('#complete').href = release+'Complete.zip';
for (const name of names) {
  const btn = document.createElement('button');
  btn.textContent = name;
  btn.onclick = () => {
    category = name;
    query.value = lengthFilter.value = '';
    history.replaceState(null, '', '#'+slug(name));
    render();
  };
  $('#categories').append(btn);
}
function card(item) {
  const {pdf,id,pages,title,desc,html} = item;
  const label = title+' · '+pages+(pages===1?' page':' pages');
  const source = 'https://github.com/praxstack/Prax-Resume/blob/v'+version+'/'+html;
  return `<article class="card">
    <a class="preview" href="${pdf}" target="_blank" rel="noopener" aria-label="Preview ${label}">
      <img loading="lazy" alt="" src="covers/${id}.jpg">
    </a>
    <div class="info">
      <div class="tags">${pages} ${pages===1?'page':'pages'} &nbsp; · &nbsp; PDF &nbsp; · &nbsp; ${size(item.size)}</div>
      <h3>${title}</h3><p>${desc}</p>
      <div class="links"><a href="${pdf}" target="_blank" rel="noopener" aria-label="View ${label}">Preview</a>
      <a href="${source}" aria-label="HTML source for ${label}">HTML ${icon('out')}</a>
      <a download href="${pdf}" aria-label="Download ${label}">PDF ${icon('down')}</a></div>
    </div></article>`;
}
function render() {
  for (const btn of $('#categories').children) btn.setAttribute('aria-pressed', btn.textContent===category);
  const text = query.value.toLowerCase().trim();
  const matches = items.filter(item => (category==='All'||item.group===category) &&
    (!lengthFilter.value||item.pages===Number(lengthFilter.value)) &&
    text.split(/\s+/).every(word=>[item.id,item.title,item.group,item.desc].join(' ').toLowerCase().includes(word)));
  $('#summary').textContent = !matches.length ? 'No matching résumés. Try another term or select All.' :
    (text||lengthFilter.value ? matches.length+' of '+items.length+' PDFs' : '');
  $('#results').innerHTML = groups.map((name,i)=>{
    const entries = matches.filter(item=>item.group===name);
    if (!entries.length) return '';
    const zip = bundles[i] ? `<a href="${release+bundles[i]}.zip" aria-label="Download entire ${name} collection">Collection ZIP ${icon('down')}</a>` : '';
    return `<section class="group" aria-label="${name}"><div class="heading"><div><h2>${name}</h2><p>${notes[i]}</p></div>${zip}</div>
      <div class="grid ${i===0?'feature':''}">${entries.map(card).join('')}</div></section>`;
  }).join('');
}
query.oninput = lengthFilter.onchange = render;
render();
