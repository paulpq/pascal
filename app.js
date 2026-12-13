let D, currentPage = '', renderedUrl = '', renderedLanguage = '';
const $ = (selector, root = document) => root.querySelector(selector);
const escapeHTML = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const params = () => new URLSearchParams(location.hash.split('?')[1] || '');
function initialLanguage() {
  const requested = new URLSearchParams(location.search).get('lang');
  if (['ro','ru'].includes(requested)) return requested;
  try { if (localStorage.getItem('pascal-language') === 'ru') return 'ru'; } catch {}
  return 'ro';
}
let language = initialLanguage();
const t = (key, values = {}) => {
  const text = window.PASCAL_I18N[language][key];
  if (typeof text !== 'string') throw new Error('Missing translation: ' + key);
  return text.replace(/\{(\w+)\}/g, (_, name) => values[name] ?? '');
};
const categoryFor = grade => D.categories.find(category => category.grades.includes(+grade));
const categoryLabel = category => language === 'ru' ? category.grades.join('–') : category.label;
const categoryTitle = category => t('classes', {grades:categoryLabel(category)});
const gradeLabel = grade => language === 'ru' ? String(grade) : ({5:'a V-a',6:'a VI-a',7:'a VII-a',8:'a VIII-a',9:'a IX-a',10:'a X-a',11:'a XI-a',12:'a XII-a'})[grade] || String(grade);
function plural(number, roOne, roMany, ruOne, ruFew, ruMany) {
  if (language === 'ro') return `${number} ${number === 1 ? roOne : roMany}`;
  const form = new Intl.PluralRules('ru').select(number);
  return `${number} ${({one:ruOne,few:ruFew})[form] || ruMany}`;
}
const editionCount = number => plural(number,'ediție','ediții','конкурс','конкурса','конкурсов');
const participantCount = number => plural(number,'participant','participanți','участник','участника','участников');
function editionLabel(value) {
  const edition = typeof value === 'object' ? value : D.editions.find(item => item.id === value);
  if (!edition) return String(value);
  const month = Number(edition.id.split('-')[1]);
  return `${window.PASCAL_I18N[language].months[month - 1]} ${edition.year}`;
}
const translatedProblem = problem => language === 'ru' ? {...problem,...window.PASCAL_I18N.ru.problemTranslations[problem.id]} : problem;
const awardLabel = value => language === 'ru' ? ({'Premiul I':'Диплом I степени','Premiul II':'Диплом II степени','Premiul III':'Диплом III степени','Mențiune':'Похвальная грамота'})[value] || value || '—' : value || '—';
function setMenuOpen(open) {
  $('#navigation').classList.toggle('open',open);
  $('#menu-toggle').setAttribute('aria-expanded',String(open));
  $('#menu-toggle').setAttribute('aria-label',t(open ? 'closeMenu' : 'menu'));
}
function closeMenu() { setMenuOpen(false); }
// Archive returns automatically when real problem or solution materials are attached.
function hasPublishedArchive() {
  const hasPdf = value => value && (typeof value === 'string' || Object.values(value).some(Boolean));
  return D.problems.length > 0 || D.editions.some(edition => edition.materials || [edition,...(edition.stages || [])].some(item => hasPdf(item.problemsPdf) || hasPdf(item.solutionsPdf)));
}
function syncChrome() {
  document.documentElement.lang = language;
  document.querySelectorAll('[data-i18n]').forEach(element => { element.innerHTML = t(element.dataset.i18n); });
  document.querySelectorAll('[data-i18n-aria]').forEach(element => { element.setAttribute('aria-label',t(element.dataset.i18nAria)); });
  document.querySelectorAll('[data-language]').forEach(button => { button.setAttribute('aria-pressed',String(button.dataset.language === language)); });
  $('meta[name="description"]').content = t('meta');
  const closed = D.editions[0].status === 'completed';
  document.querySelectorAll('.header-action,.mobile-registration').forEach(link => {
    link.href = closed ? '#/clasament' : '#/inscriere';
    link.textContent = t(closed ? 'resultsAction' : 'registration');
  });
  $('#navigation a[data-i18n="ranking"]').hidden = closed;
  const hasPractice = D.practice.length > 0 || D.editions.some(edition => edition.practicePdf);
  document.querySelectorAll('[data-practice-link]').forEach(link => { link.hidden = !hasPractice; });
  document.querySelectorAll('[data-archive-link]').forEach(link => { link.hidden = !hasPublishedArchive(); });
  document.querySelectorAll('[data-email]').forEach(link => { link.href = 'mailto:' + D.contactEmail; link.textContent = D.contactEmail; });
  document.querySelectorAll('[data-instagram]').forEach(link => { link.href = D.instagramUrl; });
}
function changeLanguage(nextLanguage) {
  if (nextLanguage === language) return;
  const scrollPosition = window.scrollY;
  const openSolutions = [...document.querySelectorAll('details[open][id]')].map(element => element.id);
  language = nextLanguage;
  try { localStorage.setItem('pascal-language',language); } catch {}
  const url = new URL(location.href);
  url.searchParams.set('lang',language);
  if (url.hash === '#main') url.hash = '#/' + currentPage;
  history.replaceState(null,'',url);
  syncChrome();
  route();
  openSolutions.forEach(id => { const element = document.getElementById(id); if (element) element.open = true; });
  requestAnimationFrame(() => window.scrollTo({top:scrollPosition,left:0,behavior:'instant'}));
}
function init() {
  D = window.PASCAL;
  syncChrome();
  const topButton = $('#to-top');
  topButton.onclick = () => {
    window.scrollTo({top:0,behavior:'instant'});
    $('#main').focus({preventScroll:true});
  };
  function updateScroll() {
    topButton.hidden = scrollY < innerHeight;
    // The horizontal scroller prevents native sticky headers from following the viewport.
    if (currentPage !== 'clasament') return;
    const offset = $('.site-header').offsetHeight;
    document.querySelectorAll('.results-table').forEach(table => {
      const bounds = table.getBoundingClientRect();
      const shift = Math.max(0, Math.min(offset - bounds.top, bounds.height - table.tHead.offsetHeight));
      table.tHead.style.transform = `translateY(${shift}px)`;
    });
  }
  window.addEventListener('scroll',updateScroll,{passive:true});
  window.addEventListener('resize',updateScroll);
  new ResizeObserver(updateScroll).observe($('#main'));
  window.addEventListener('hashchange',route);
  window.addEventListener('popstate',route);
  $('#menu-toggle').onclick = () => setMenuOpen(!$('#navigation').classList.contains('open'));
  $('#navigation').addEventListener('click',event => { if (event.target.closest('a')) closeMenu(); });
  $('.site-header').addEventListener('focusout',event => {
    if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) closeMenu();
  });
  window.matchMedia('(max-width: 820px)').addEventListener('change',closeMenu);
  document.querySelectorAll('[data-language]').forEach(button => { button.onclick = () => changeLanguage(button.dataset.language); });
  document.addEventListener('keydown',event => {
    if (event.key === 'Escape' && $('#navigation').classList.contains('open')) { closeMenu(); $('#menu-toggle').focus(); }
  });
  document.addEventListener('click',event => {
    if (!event.target.closest('.site-header')) closeMenu();
    const faqLink = event.target.closest('a[href="#/regulament?sectiune=intrebari"]');
    if (faqLink && location.hash === faqLink.getAttribute('href')) {
      event.preventDefault();
      $('#questions')?.scrollIntoView({behavior:'instant',block:'start'});
    }
  });
  route();
}
function selectedEdition() {
  const value = params().get('editie');
  const id = ({2026:'2026-10',2025:'2026-09',2024:'2026-08'})[value] || value;
  return D.editions.some(edition => edition.id === id) ? id : D.editions[0].id;
}
function selectedCategory() {
  const id = params().get('categorie') || categoryFor(params().get('clasa'))?.id;
  return D.categories.some(category => category.id === id) ? id : '';
}
function route() {
  const requested = new URLSearchParams(location.search).get('lang');
  if (['ro','ru'].includes(requested) && requested !== language) {
    language = requested;
    try { localStorage.setItem('pascal-language',language); } catch {}
    syncChrome();
  }
  if (location.href === renderedUrl && language === renderedLanguage) return;
  if (location.hash === '#main') {
    if ($('#main').childElementCount && language === renderedLanguage) { $('#main').focus(); return; }
    history.replaceState(null,'','#/' + ($('#main').childElementCount ? currentPage : ''));
  }
  let page = (location.hash.split('?')[0] || '#/').replace('#/','');
  if (['editii','probleme','solutii'].includes(page)) {
    const edition = D.problems.find(problem => problem.id === params().get('problema'))?.edition || (params().has('editie') ? selectedEdition() : '');
    history.replaceState(null,'','#/arhiva' + (edition ? '?editie=' + edition : ''));
    page = 'arhiva';
  }
  if (page === 'despre') {
    history.replaceState(null,'','#/despre-concurs');
    page = 'despre-concurs';
  }
  if (page === 'intrebari') {
    history.replaceState(null,'','#/regulament?sectiune=intrebari');
    page = 'regulament';
  }
  if (page === 'arhiva' && !hasPublishedArchive()) {
    history.replaceState(null,'','#/');
    page = '';
  }
  const previous = currentPage;
  currentPage = page;
  closeMenu();
  const routes = {'':home,arhiva:archive,antrenament:practice,clasament:rankingPage,'despre-concurs':contestAbout,inscriere:registrationPage,regulament:rulesPage,noutati:newsPage,editie:editionPage};
  (routes[page] || notFound)();
  document.querySelectorAll('#navigation a').forEach(link => link.getAttribute('href') === '#/' + (page === 'editie' ? 'arhiva' : page) ? link.setAttribute('aria-current','page') : link.removeAttribute('aria-current'));
  const titles = {'':'contest',arhiva:'archive',antrenament:'practice',clasament:'ranking','despre-concurs':'about',inscriere:'registration',regulament:'rules',noutati:'news',editie:'monthlyEdition'};
  document.title = 'Pascal — ' + (page === 'editie' ? $('#main h1').textContent : t(titles[page] || 'notFound'));
  renderedUrl = location.href;
  renderedLanguage = language;
  if (previous !== page) { window.scrollTo({top:0,left:0,behavior:'instant'}); $('#main').focus({preventScroll:true}); }
  if (page === 'regulament' && params().get('sectiune') === 'intrebari') {
    requestAnimationFrame(() => $('#questions')?.scrollIntoView({behavior:'instant',block:'start'}));
  }
}
function title(heading, intro) {
  return `<div class="page-intro"><h1>${heading}</h1><p>${intro}</p></div>`;
}
function home() {
  const firstEdition = D.editions.find(item => item.id === '2026-12');
  const upcoming = D.editions.filter(item => item.status === 'upcoming' && item.date)
    .sort((a,b) => a.date.localeCompare(b.date))[0];
  const edition = upcoming || D.editions[0], formUrl = registrationUrl(edition), completed = edition.status === 'completed';
  $('#main').innerHTML = `<div class="wrap home-page">
    <section class="hero home-hero">
      <div class="hero-copy"><h1>Pascal</h1><p><strong>${t('contest')}</strong>${t('heroIntro')}</p><div class="hero-actions" data-ui><a class="button accent" href="${completed ? '#/clasament?editie=' + edition.id : escapeHTML(formUrl || '#/inscriere')}" ${formUrl ? 'target="_blank" rel="noopener"' : ''}>${t(completed ? 'viewStageResults' : formUrl ? 'onlineSignup' : 'registration')}</a><a class="hero-detail" href="#/editie?editie=${edition.id}">${t('seeEdition')}</a></div></div>
      <div class="hero-event"><h2>${t(upcoming && D.editions.length > 1 ? 'nextDate' : 'firstEdition')}</h2>${completed ? `<p class="event-date"><time datetime="${edition.date}">${formatDate(edition.date)}</time></p><p>${escapeHTML(localValue(D.venue.name))}</p>` : eventFacts(edition)}</div>
    </section>
    ${firstEdition?.gallery?.length ? editionGallery(firstEdition,true) : ''}
    <section class="about-section" aria-labelledby="about-heading"><h2 id="about-heading">${t('about')}</h2><div class="about-text"><p>${t('aboutSummary')}</p><a class="text-link" data-ui href="#/despre-concurs">${t('readAbout')}</a></div></section>
    ${venueSection({showLinks:false})}
    ${contactSection()}
  </div>`;
  if ($('.photo-track')) setupGallery();
}
function contestAbout() {
  $('#main').innerHTML = `<div class="wrap contest-about-page">
    ${title(t('about'),t('aboutIntro'))}
    <section class="contest-purpose" aria-labelledby="purpose-heading"><h2 id="purpose-heading">${t('purposeTitle')}</h2><div class="about-text"><p>${t('aboutPurpose')}</p><p>${t('aboutObjectives')}</p></div></section>
    <section class="about-section contest-format" aria-labelledby="format-heading"><div><h2 id="format-heading">${t('formatTitle')}</h2><p class="about-tagline">${t('aboutTagline')}</p></div><div class="about-text"><p>${t('aboutStages')}</p><p>${t('aboutSelection')}</p><p>${t('aboutMaterials')}</p>${hasPublishedArchive() ? `<a class="text-link" data-ui href="#/arhiva">${t('exploreArchive')}</a>` : ''}</div></section>
  </div>`;
}
function pdfLink(edition, type, label = editionLabel(edition)) {
  const rawPath = ({problems:edition.problemsPdf,solutions:edition.solutionsPdf,practice:edition.practicePdf})[type];
  const path = rawPath && typeof rawPath === 'object' ? rawPath[language] || rawPath.ro : rawPath;
  const text = t(({problems:'problemsPdf',solutions:'solutionsPdf',practice:'practicePdf'})[type]);
  const variant = type === 'solutions' ? ' secondary' : '';
  const safePath = typeof path === 'string' && (path.startsWith('pdf/') || /^https:\/\//.test(path));
  const context = `${text} · ${label}`;
  return safePath ? `<a class="button${variant}" href="${escapeHTML(path)}" target="_blank" rel="noopener" aria-label="${context} (${t('newTab')})">${text}</a>` : `<button class="button${variant}" disabled aria-label="${context}, ${t('unavailable')}">${text}</button>`;
}
function upcomingEdition(edition, heading = 'h2') {
  return `<article class="upcoming-edition"><div><${heading}>${editionLabel(edition)}</${heading}><p class="upcoming-status">${formatDate(edition.date)}</p></div><div class="about-text"><p>${t('upcomingDetails')}</p><p>${t('upcomingMaterials')}</p><a class="text-link" data-ui href="#/editie?editie=${edition.id}">${t('viewEdition')}</a></div></article>`;
}
function editionCard(edition) {
  if (edition.status === 'upcoming') return upcomingEdition(edition,'h3');
  if (edition.materials) {
    return `<article class="edition-entry" id="editia-${edition.id}"><div><h3>${editionLabel(edition)}</h3><p>${t('editionMaterials')}</p></div><a class="button" href="#/editie?editie=${edition.id}">${t('viewEdition')}</a></article>`;
  }
  return `<article class="edition-entry" id="editia-${edition.id}"><div><h3>${editionLabel(edition)}</h3><p>${t('editionMaterials')}</p></div><div class="edition-actions" data-ui>${pdfLink(edition,'problems')}${pdfLink(edition,'solutions')}${edition.practicePdf ? pdfLink(edition,'practice') : ''}</div></article>`;
}
function editionOptions(selected, includeAll = false) {
  return `${includeAll ? `<option value="">${t('allEditions')}</option>` : ''}${D.editions.map(edition => `<option value="${edition.id}" ${edition.id === selected ? 'selected' : ''}>${editionLabel(edition)}</option>`).join('')}`;
}
function archive() {
  if (D.editions.every(edition => edition.status === 'upcoming')) {
    $('#main').innerHTML = `<div class="wrap archive-page">${title(t('archive'),t('archiveIntro'))}${D.editions.map(edition => upcomingEdition(edition)).join('')}</div>`;
    return;
  }
  const selected = params().has('editie') ? selectedEdition() : '';
  $('#main').innerHTML = `<div class="wrap archive-page">${title(t('archive'),t('archiveIntro'))}<form class="filter-bar" id="archive-filters"><div class="field archive-select"><label for="archive-edition">${t('monthlyEdition')}</label><select id="archive-edition">${editionOptions(selected,true)}</select></div><div class="field search-field"><label for="archive-search">${t('searchArchive')}</label><input id="archive-search" type="search" placeholder="${t('searchPlaceholder')}" value="${escapeHTML(params().get('cauta') || '')}"></div></form><p class="archive-explainer">${t('archiveExplainer')}</p><div class="archive-status"><p id="archive-count" role="status"></p><button type="button" class="text-link" id="reset-archive" hidden>${t('resetFilters')}</button></div><div id="edition-results" class="edition-list" aria-live="polite"></div></div>`;
  const update = () => {
    const id = $('#archive-edition').value, query = $('#archive-search').value.trim(), search = query.toLocaleLowerCase(language);
    const filters = new URLSearchParams();
    if (id) filters.set('editie',id);
    if (query) filters.set('cauta',query);
    history.replaceState(null,'','#/arhiva' + (filters.size ? '?' + filters : ''));
    const editions = D.editions.filter(edition => (!id || edition.id === id) && (!search || [editionLabel(edition),edition.label,window.PASCAL_I18N.ru.months[Number(edition.id.split('-')[1])-1]].some(label => label.toLocaleLowerCase(language).includes(search))));
    $('#archive-count').textContent = editionCount(editions.length);
    $('#reset-archive').hidden = !id && !search;
    $('#edition-results').innerHTML = editions.length ? editions.map(editionCard).join('') : `<div class="empty-state"><h2>${t('noEditions')}</h2><p>${t('tryMonth')}</p></div>`;
  };
  $('#archive-filters').onsubmit = event => event.preventDefault();
  $('#archive-filters').oninput = update;
  $('#reset-archive').onclick = () => { $('#archive-edition').value = ''; $('#archive-search').value = ''; update(); $('#archive-search').focus(); };
  update();
}
function categorySelect(id, selected) {
  return `<div class="field"><label for="${id}">${t('category')}</label><select id="${id}" name="categorie"><option value="">${t('allCategories')}</option>${D.categories.map(category => `<option value="${category.id}" ${category.id === selected ? 'selected' : ''}>${categoryTitle(category)}</option>`).join('')}</select></div>`;
}
function practice() {
  $('#main').innerHTML = `<div class="wrap archive-page">${title(t('practice'),t('practiceIntro'))}<div class="practice-intro"><p>${t('practiceSchedule')}</p></div><form class="filter-bar" id="practice-filters">${categorySelect('practice-category',selectedCategory())}</form><div class="practice-materials">${D.editions.filter(edition => edition.practicePdf).map(edition => `<div><h2>${editionLabel(edition)}</h2>${pdfLink(edition,'practice')}</div>`).join('')}</div><div id="practice-results" class="practice-list" aria-live="polite"></div></div>`;
  const update = () => {
    const id = $('#practice-category').value;
    history.replaceState(null,'','#/antrenament' + (id ? '?categorie=' + id : ''));
    const categories = D.categories.filter(category => !id || category.id === id);
    $('#practice-results').innerHTML = categories.map(category => {
      const problems = D.practice.filter(problem => category.grades.includes(problem.grade)).map(translatedProblem);
      return `<section class="practice-group"><h2>${categoryTitle(category)}</h2>${problems.length ? problems.map(problem => `<article class="practice-problem"><h3>${escapeHTML(problem.title)}</h3><p class="problem-topic">${escapeHTML(problem.topic)}</p><p>${escapeHTML(problem.statement)}</p><details class="solution" id="solution-${problem.id}"><summary>${t('showSolution')}</summary>${problem.solution}</details></article>`).join('') : `<p class="notice">${t('practicePending')}</p>`}</section>`;
    }).join('');
  };
  $('#practice-filters').onsubmit = event => event.preventDefault();
  $('#practice-filters').oninput = update;
  update();
}

function notFound() {
  $('#main').innerHTML = `<div class="wrap archive-page">${title(t('notFound'),t('notFoundIntro'))}<a class="button" href="#/">${t('home')}</a></div>`;
}
init();
