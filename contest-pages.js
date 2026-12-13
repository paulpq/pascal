const editionStages = edition => edition.stages?.map(stage => stage.id) || ['final'];
const localValue = value => typeof value === 'object' && value ? value[language] || value.ro || '' : value || '';
function formatDate(value) {
  if (!value) return t('datePending');
  const date = new Date(value.length === 10 ? value + 'T12:00:00' : value);
  if (!Number.isFinite(date.getTime())) return t('datePending');
  return new Intl.DateTimeFormat(language === 'ro' ? 'ro-MD' : 'ru-MD',{day:'numeric',month:'long',year:'numeric',timeZone:'Europe/Chisinau',...(value.includes('T') ? {hour:'2-digit',minute:'2-digit'} : {})}).format(date);
}
function stageName(stage) { return t(({online:'onlineStage',final:'finalStage',onsite:'onsiteStage'})[stage] || 'onsiteStage'); }
function selectedStage(edition = D.editions.find(item => item.id === selectedEdition())) {
  const stages = editionStages(edition);
  return stages.includes(params().get('etapa')) ? params().get('etapa') : stages.length === 1 ? stages[0] : 'final';
}
function stageSelect(edition, selected) {
  const stages = editionStages(edition);
  if (stages.length < 2) return '';
  return `<div class="field"><label for="ranking-stage">${t('stage')}</label><select id="ranking-stage" name="etapa">${stages.map(stage => `<option value="${stage}" ${selected === stage ? 'selected' : ''}>${stageName(stage)}</option>`).join('')}</select></div>`;
}
function venueSection({showLinks = true} = {}) {
  const venue = D.venue, query = encodeURIComponent(venue.mapQuery);
  return `<section class="venue-section" aria-labelledby="venue-heading"><div class="venue-copy"><h2 id="venue-heading">${t('venueTitle')}</h2><p class="venue-name">${escapeHTML(localValue(venue.name))}</p><address>${escapeHTML(localValue(venue.address))}</address>${showLinks ? `<div class="venue-links" data-ui><a class="text-link" href="https://www.google.com/maps/search/?api=1&query=${query}" target="_blank" rel="noopener">${t('openMap')}</a><a class="text-link" href="https://www.google.com/maps/dir/?api=1&destination=${query}" target="_blank" rel="noopener">${t('directions')}</a></div><a class="venue-source" href="${escapeHTML(venue.sourceUrl)}" target="_blank" rel="noopener">${t('venueSource')}</a>` : ''}</div><iframe class="venue-map" title="${t('mapTitle')}" src="https://maps.google.com/maps?q=${query}&z=16&output=embed&hl=${language}" width="640" height="380" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe></section>`;
}
function registrationUrl(edition) {
  if (edition.status === 'completed') return '';
  const url = localValue(edition.registrationUrl);
  return typeof url === 'string' && /^https:\/\//.test(url) ? url : '';
}
function durationLabel(edition) {
  return plural(edition.durationMinutes / 60,'oră','ore','час','часа','часов');
}
function eventFacts(edition) {
  const time = new Intl.DateTimeFormat(language === 'ro' ? 'ro-MD' : 'ru-MD',{hour:'2-digit',minute:'2-digit',timeZone:'Europe/Chisinau'}).format(new Date(edition.registrationOpens));
  return `<p class="event-date"><time datetime="${edition.date}">${formatDate(edition.date)}</time></p><dl class="event-facts"><div><dt>${t('registrationAtVenue')}</dt><dd><time datetime="${edition.registrationOpens}">${time}</time></dd></div><div><dt>${t('duration')}</dt><dd>${durationLabel(edition)}</dd></div><div><dt>${t('venueTitle')}</dt><dd>${escapeHTML(localValue(D.venue.name))}<span class="event-address">${escapeHTML(localValue(D.venue.address))}</span></dd></div></dl>`;
}
function registrationContent(edition) {
  const url = registrationUrl(edition);
  return `<section class="participation-panel registration-panel" aria-labelledby="registration-heading"><div class="registration-copy"><h2 id="registration-heading">${t('registrationTitle')}</h2><p>${t('registrationOnsite')}</p>${url ? `<a class="button" href="${escapeHTML(url)}" target="_blank" rel="noopener">${t('openForm')}</a>` : ''}</div><div>${eventFacts(edition)}<p class="sample-label">${t('allTimes')}</p></div></section>`;
}
function registrationPage() {
  const edition = D.editions.find(item => item.id === selectedEdition());
  if (edition.status === 'completed') {
    $('#main').innerHTML = `<div class="wrap content-page registration-page">${title(t('registration'),t('registrationClosed'))}<div class="page-actions"><a class="button" href="#/editie?editie=${edition.id}">${t('viewEdition')}</a></div>${contactSection()}</div>`;
    return;
  }
  $('#main').innerHTML = `<div class="wrap content-page registration-page">${title(t('registration'),t('registrationIntro'))}${registrationContent(edition)}<section class="participant-guide"><div><h2>${t('materialsTitle')}</h2><p>${t('materialsText')}</p></div><div><h2>${t('keyRulesTitle')}</h2><p>${t('keyRulesText')}</p><a class="text-link" data-ui href="#/regulament">${t('readRules')}</a></div></section>${venueSection()}${faqSection()}${contactSection()}</div>`;
}
const faqKeys = ['faqWho','faqSignup','faqDuration','faqMaterials','faqDevices','faqLanguages','faqResults','faqContact'];
function faqItems(keys = faqKeys) {
  return `<div class="faq-list">${keys.map(key => `<details class="faq-item" id="${key}"><summary>${t(key)}</summary><p>${t(key+'Answer',{email:escapeHTML(D.contactEmail)})}</p></details>`).join('')}</div>`;
}
function faqSection() {
  return `<section class="faq-section"><div class="section-head"><h2>${t('faq')}</h2><a class="text-link" data-ui href="#/regulament?sectiune=intrebari">${t('allFaq')}</a></div>${faqItems(['faqSignup','faqDuration','faqDevices'])}</section>`;
}
function contactSection() {
  return `<section class="contact-band"><div><h2>${t('contact')}</h2><p>${t('contactIntro')}</p></div><div class="contact-methods"><a class="contact-link" href="mailto:${escapeHTML(D.contactEmail)}">${t('emailLabel')}<br><strong>${escapeHTML(D.contactEmail)}</strong></a><a class="contact-link" href="${escapeHTML(D.instagramUrl)}" target="_blank" rel="noopener">Instagram<br><strong>@concurspascal</strong></a></div></section>`;
}
function rulesPage() {
  const pdf = D.rules.pdfs[language];
  $('#main').innerHTML = `<div class="wrap content-page rules-page">${title(t('rules'),t('rulesIntro'))}<div class="rules-actions" data-ui><a class="button" href="${escapeHTML(pdf)}" download>${t('rulesPdf')}</a><a class="text-link" href="#/regulament?sectiune=intrebari">${t('faq')}</a><p>${t('duration')}: <strong>${durationLabel(D.editions[0])}</strong></p></div><div class="rules-document">${D.rules.sections.map((section,index) => `<section class="rule-section" aria-labelledby="rule-${section.id}"><h2 id="rule-${section.id}">${index+1}. ${escapeHTML(localValue(section.title))}</h2><ol>${section.items[language].map(item => `<li>${escapeHTML(item)}</li>`).join('')}</ol></section>`).join('')}</div><p class="rules-basis">${t('rulesBasis')} <a href="${escapeHTML(D.rules.sourceUrl)}" target="_blank" rel="noopener">${t('rulesSource')}</a></p><section class="faq-section rules-faq" aria-labelledby="questions"><h2 id="questions">${t('faq')}</h2>${faqItems()}</section><div class="page-actions" data-ui><a class="button" href="${D.editions[0].status === 'completed' ? '#/clasament' : '#/inscriere'}">${t(D.editions[0].status === 'completed' ? 'resultsAction' : 'registration')}</a></div></div>`;
}
function newsItems(items) {
  if (!items.length) return `<p class="notice">${t('noNews')}</p>`;
  return `<div class="news-list">${items.map(item => `<article class="news-item"><div><h3>${escapeHTML(localValue(item.title))}</h3><time class="sample-label" datetime="${escapeHTML(item.date)}">${formatDate(item.date)}</time></div><div class="about-text"><p>${escapeHTML(localValue(item.body))}</p>${D.editions.some(edition => edition.id === item.edition) ? `<a class="text-link" data-ui href="#/editie?editie=${item.edition}">${t('viewEdition')}</a>` : ''}</div></article>`).join('')}</div>`;
}
function newsPage() {
  $('#main').innerHTML = `<div class="wrap content-page">${title(t('news'),t('newsIntro'))}${newsItems([...D.news].sort((a,b) => b.date.localeCompare(a.date)))}</div>`;
}
function stageResults(edition, stage, categories = D.categories) {
  return D.results.filter(result => result.edition === edition.id && (result.stage || (edition.stages?.length === 1 ? edition.stages[0].id : 'final')) === stage && categories.some(category => category.grades.includes(+result.grade)));
}
function resultScore(result) {
  if (typeof result.score === 'number' && Number.isFinite(result.score)) return result.score;
  return (result.problemScores || []).reduce((total,score) => total + (typeof score === 'number' && Number.isFinite(score) ? score : 0),0);
}
function problemColumnCount(edition, results) {
  return Math.max(Number.isInteger(edition.problemCount) && edition.problemCount > 0 ? edition.problemCount : 0, ...results.map(result => result.problemScores?.length || 0));
}
function scoreCells(result, count) {
  return Array.from({length:count},(_,index) => `<td class="problem-score">${escapeHTML(result.problemScores?.[index] ?? '—')}</td>`).join('');
}
const rankLabel = result => result.rank ?? t('absoluteGold');
function rankingGroups(edition,stage,categories,results,heading = 'h2') {
  const count = problemColumnCount(edition,stageResults(edition,stage));
  return categories.map(category => {
    const rows = results.filter(result => category.grades.includes(+result.grade)).sort((a,b) => a.rank-b.rank);
    const headingId = `ranking-${edition.id}-${stage}-${category.id}`;
    const hasSchool = rows.some(result => result.school);
    const hasAward = rows.some(result => result.award && result.award !== '—');
    return `<section class="ranking-group"><${heading} id="${headingId}">${categoryTitle(category)}</${heading}>${rows.length ? `<div class="table-scroll" tabindex="0" role="region" aria-labelledby="${headingId}"><table class="results-table"><caption class="sr-only">${t('contestResults')} · ${editionLabel(edition)} · ${stageName(stage)} · ${categoryTitle(category)}</caption><thead><tr>${['rank','participant','grade',...(hasSchool ? ['school'] : [])].map(key => `<th scope="col"${key === 'rank' ? ' class="numeric-column"' : ''}>${t(key)}</th>`).join('')}${Array.from({length:count},(_,index) => `<th scope="col" class="numeric-column" aria-label="${t('problem')} ${index+1}">${t('problemPrefix')}${index+1}</th>`).join('')}<th scope="col" class="result-total">${t('score')}</th>${hasAward ? `<th scope="col">${t('award')}</th>` : ''}</tr></thead><tbody>${rows.map(result => `<tr class="${result.rank <= 3 ? 'top-result' : ''}"><td class="result-rank"><span class="rank-number" data-rank="${result.rank}">${escapeHTML(rankLabel(result))}</span></td><td class="result-name">${escapeHTML(result.name)}</td><td class="result-grade">${escapeHTML(gradeLabel(result.grade))}</td>${hasSchool ? `<td class="result-school">${escapeHTML(result.school || '—')}</td>` : ''}${scoreCells(result,count)}<td class="result-total"><span class="score-value">${escapeHTML(resultScore(result))}</span>${edition.maximumScore ? `<small>/${edition.maximumScore}</small>` : ''}</td>${hasAward ? `<td class="result-award">${escapeHTML(awardLabel(result.award))}</td>` : ''}</tr>`).join('')}</tbody></table></div>` : `<p class="notice">${t('resultsPending')}</p>`}</section>`;
  }).join('');
}
function resultsCsv(edition,stage,results) {
  const count = problemColumnCount(edition,stageResults(edition,stage));
  const headers = ['category','rank','participant','grade','school'].map(key => t(key)).concat(Array.from({length:count},(_,index) => t('problemPrefix')+(index+1)),[t('score'),t('award'),t('stage')]);
  const ordered = [...results].sort((a,b) => categoryFor(a.grade).grades[0] - categoryFor(b.grade).grades[0] || a.rank-b.rank);
  const rows = ordered.map(result => [categoryLabel(categoryFor(result.grade)),rankLabel(result),result.name,gradeLabel(result.grade),result.school,...Array.from({length:count},(_,index) => result.problemScores?.[index] ?? ''),resultScore(result),awardLabel(result.award),stageName(stage)]);
  const quote = value => '"' + String(value ?? '').replace(/"/g,'""') + '"';
  return '\uFEFF' + [headers,...rows].map(row => row.map(quote).join(',')).join('\r\n');
}
function searchableName(value) {
  return value.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim();
}
function rankingPage() {
  $('#main').innerHTML = `<div class="wrap archive-page">${title(t('ranking'),t('rankingIntro'))}<form class="filter-bar" id="ranking-filters" data-ui><div class="field"><label for="edition">${t('monthlyEdition')}</label><select id="edition" name="editie">${editionOptions(selectedEdition())}</select></div>${stageSelect(D.editions.find(item => item.id === selectedEdition()),selectedStage())}${categorySelect('category',selectedCategory())}<div class="field search-field"><label for="participant-search">${t('nameSearch')}</label><input type="search" id="participant-search"></div></form><div id="ranking-results"  aria-live="polite"></div></div>`;
  const update = () => {
    const edition = D.editions.find(item => item.id === $('#edition').value),stage = $('#ranking-stage')?.value || selectedStage(edition),category = $('#category').value;
    const filters = new URLSearchParams({editie:edition.id,etapa:stage}); if (category) filters.set('categorie',category);
    history.replaceState(null,'','#/clasament?' + filters);
    const categories = D.categories.filter(item => !category || item.id === category);
    const query = searchableName($('#participant-search').value);
    const words = query.split(/\s+/);
    const results = stageResults(edition,stage,categories).filter(row =>
      words.every(word => searchableName(row.name).includes(word)));
    if (query && !results.length) {
      $('#ranking-results').innerHTML = `<p class="notice">${t('noNames')}</p>`;
      return;
    }
    const visible = query ? categories.filter(group => results.some(row => group.grades.includes(+row.grade))) : categories;
    $('#ranking-results').innerHTML = `<div class="results-info"><span>${results.length ? t('editionResults',{edition:editionLabel(edition),count:participantCount(results.length)}) : editionLabel(edition)} · ${stageName(stage)}</span>${results.length ? `<button class="text-link export-button" id="export-csv">${t('csv')}</button>` : ''}</div>${rankingGroups(edition,stage,visible,results)}`;
    if ($('#export-csv')) $('#export-csv').onclick = () => {
      const url = URL.createObjectURL(new Blob([resultsCsv(edition,stage,results)],{type:'text/csv;charset=utf-8'})),link = document.createElement('a');
      link.href = url; link.download = `pascal-clasament-${edition.id}-${stage}-${language}.csv`; link.click(); setTimeout(() => URL.revokeObjectURL(url),1000);
    };
  };
  $('#ranking-filters').onsubmit = event => event.preventDefault(); $('#ranking-filters').oninput = update; update();
}
function editionMaterials(edition) {
  const rows = D.categories.filter(category => edition.materials[category.id]).map(category => {
    const prefix = edition.materials[category.id];
    const materials = {problemsPdf: prefix + '-probleme.pdf', solutionsPdf: prefix + '-solutii.pdf'};
    const heading = categoryTitle(category);
    return `<div class="edition-material-row"><h3>${heading}</h3><div class="edition-actions">${['problems','solutions'].map(type => pdfLink(materials,type,heading)).join('')}</div></div>`;
  }).join('');
  return `<section class="edition-materials" aria-labelledby="materials-heading"><h2 id="materials-heading">${t('editionMaterials')}</h2>${language === 'ru' ? `<p>${t('materialsLanguage')}</p>` : ''}${rows}</section>`;
}
function editionGallery(edition, carousel = false) {
  const photos = edition.gallery.map((number,index) => {
    const alt = t(number <= 4 ? 'galleryAwards' : 'galleryContest', {number:index+1});
    const image = `assets/editia-1/${number}`;
    return `<a href="${image}-hd.webp" target="_blank" rel="noopener"><img src="${image}-large.webp" loading="lazy" decoding="async" alt="${escapeHTML(alt)}"></a>`;
  }).join('');
  if (carousel) {
    return `<section class="edition-gallery home-gallery" aria-labelledby="gallery-heading">
      <div class="gallery-heading">
        <h2 id="gallery-heading">${t('galleryTitle')} · ${t('firstEdition')}</h2>
        <div class="gallery-controls">
          <button data-slide="-1" aria-label="${t('prevPhoto')}">‹</button>
          <button data-slide="1" aria-label="${t('nextPhoto')}">›</button>
        </div>
      </div>
      <div class="photo-track">${photos}</div>
    </section>`;
  }
  return `<section class="edition-gallery"  aria-labelledby="gallery-heading"><h2 id="gallery-heading">${t('galleryTitle')}</h2><div class="gallery-grid">${photos}</div></section>`;
}
function editionPage() {
  const id = params().get('editie') || D.editions[0]?.id, edition = D.editions.find(item => item.id === id);
  if (!edition) { notFound(); return; }
  const index = D.editions.indexOf(edition), adjacent = [D.editions[index+1],D.editions[index-1]], stages = editionStages(edition);
  if (edition.status === 'completed' && edition.materials) {
    $('#main').innerHTML = `<div class="wrap content-page edition-page">
      ${title(t('firstEdition'),formatDate(edition.date))}
      <p class="edition-stats">${participantCount(stageResults(edition,stages[0]).length)} · ${t('groupsCount',{count:Object.keys(edition.materials).length})}</p>
      <div class="edition-state">
        <p>${escapeHTML(localValue(D.venue.name))}</p>
        <a class="button" href="#/clasament?editie=${edition.id}">${t('viewStageResults')}</a>
      </div>
      ${editionMaterials(edition)}
      ${edition.gallery?.length ? editionGallery(edition) : ''}
    </div>`;
    if (edition.gallery?.length) setupGallery();
    return;
  }
  $('#main').innerHTML = `<div class="wrap content-page edition-page">${title(editionLabel(edition),t('firstEditionOnly'))}<div class="edition-state"><p class="upcoming-status">${formatDate(edition.date)}</p>${hasPublishedArchive() ? `<a class="text-link" data-ui href="#/arhiva">${t('backArchive')}</a>` : ''}</div><section class="editorial-section"><h2>${t('editionCalendar')}</h2><div class="editorial-list">${(edition.stages || []).map(stage => `<article class="stage-entry"><h3>${stageName(stage.id)}</h3><div class="about-text"><p class="stage-date">${formatDate(stage.date)}</p><p>${t('onsiteText')}</p>${stage.problemsPdf || stage.solutionsPdf ? `<div class="edition-actions" data-ui>${pdfLink({...edition,problemsPdf:stage.problemsPdf,solutionsPdf:stage.solutionsPdf},'problems')}${pdfLink({...edition,problemsPdf:stage.problemsPdf,solutionsPdf:stage.solutionsPdf},'solutions')}</div>` : `<p class="sample-label">${t('upcomingMaterials')}</p>`}<a class="text-link" data-ui href="#/clasament?editie=${edition.id}&etapa=${stage.id}">${t('viewStageResults')}</a></div></article>`).join('')}</div></section><section class="edition-signup"><div><h2>${t('registrationDetails')}</h2><p>${t('registrationDetailsText')}</p></div><a class="button" href="#/inscriere?editie=${edition.id}">${t('registration')}</a></section>${venueSection()}<section class="edition-published-results"><h2>${t('editionResultsTitle')}</h2>${stages.some(stage => stageResults(edition,stage).length) ? stages.map(stage => { const results = stageResults(edition,stage); return results.length ? `<details class="solution" id="edition-results-${stage}"><summary>${stageName(stage)}</summary>${rankingGroups(edition,stage,D.categories,results,'h3')}</details>` : ''; }).join('') : `<p>${t('editionResultsPending')}</p>`}</section>${adjacent.some(Boolean) ? `<nav class="edition-pagination" aria-label="${t('archive')}">${adjacent.map((item,i) => item ? `<a class="text-link" data-ui href="#/editie?editie=${item.id}">${t(i ? 'nextEdition' : 'previousEdition')}: ${editionLabel(item)}</a>` : '').join('')}</nav>` : ''}</div>`;
  document.title = 'Pascal — ' + editionLabel(edition);
}

function setupGallery() {
  const links = [...document.querySelectorAll('.edition-gallery a')];
  const track = $('.photo-track');
  if (track) {
    document.querySelectorAll('[data-slide]').forEach(button => {
      button.onclick = () => {
        const step = Number(button.dataset.slide);
        if (links.length < 2) return;
        const stride = links[1].offsetLeft - links[0].offsetLeft;
        const end = track.scrollWidth - track.clientWidth;
        let left = track.scrollLeft + step * stride;
        if (step > 0 && track.scrollLeft >= end - 1) left = 0;
        if (step < 0 && track.scrollLeft <= 1) left = end;
        track.scrollTo({left});
      };
    });
  }
  const viewer = document.createElement('dialog');
  viewer.className = 'photo-viewer';
  viewer.setAttribute('aria-label',t('galleryTitle'));
  viewer.innerHTML = `<img alt=""><div>
    <button data-step="-1">${t('prevPhoto')}</button>
    <span aria-live="polite"></span>
    <button data-step="1">${t('nextPhoto')}</button>
    <button autofocus>${t('closePhoto')}</button></div>`;
  $('.edition-gallery').append(viewer);
  let position = 0;
  function show(index) {
    position = (index + links.length) % links.length;
    const photo = $('img',viewer);
    photo.src = links[position].href;
    photo.alt = $('img',links[position]).alt;
    $('span',viewer).textContent = `${position + 1} / ${links.length}`;
  }
  links.forEach((link,index) => {
    link.onclick = event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey) return;
      event.preventDefault();
      show(index);
      viewer.showModal();
    };
  });
  viewer.onclick = event => {
    const step = event.target.dataset.step;
    if (step) show(position + Number(step));
    else if (event.target === viewer || event.target.matches('[autofocus]')) viewer.close();
  };
  viewer.onkeydown = event => {
    if (event.key === 'ArrowLeft') show(position - 1);
    if (event.key === 'ArrowRight') show(position + 1);
  };
}
