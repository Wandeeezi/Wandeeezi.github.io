import { achievements, education, experience, locations, profile, projects, skills } from './data.js';
import { drawIcon } from './world.js';

function element(tag, content, className) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (typeof content === 'string') node.textContent = content;
  else if (content) node.append(...content);
  return node;
}

function link(label, href, className) {
  const node = element('a', label, className);
  node.href = href;
  return node;
}

function icon(kind, color = '#edc57d') {
  const wrapper = element('span', [], 'pixel-icon');
  wrapper.setAttribute('aria-hidden', 'true');
  const canvas = element('canvas');
  canvas.width = canvas.height = 10;
  drawIcon(canvas.getContext('2d'), kind, 1, 1, color);
  wrapper.append(canvas);
  return wrapper;
}

function list(items) {
  return element('ul', items.map(item => element('li', item)));
}

function entry({ title, meta, label, description, items, url }) {
  const item = element('div', [], 'entry');
  if (label) item.append(element('p', label, 'entry-label'));
  item.append(element('h4', title));
  if (meta) item.append(element('p', meta, 'entry-meta'));
  if (description) item.append(element('p', description));
  if (items?.length) item.append(list(items));
  if (url) item.append(link('View project', url));
  return item;
}

let cvAvailable = false;

async function checkCV() {
  if (!profile.cv) return;
  try {
    const url = new URL(profile.cv, document.baseURI);
    if (url.origin !== location.origin) return;
    const response = await fetch(url, { method: 'HEAD' });
    if (!response.ok || (response.headers.get('Content-Type') || '').includes('text/html')) return;
    cvAvailable = true;
    for (const block of document.querySelectorAll('.socials')) block.append(cvLink());
  } catch {
    // Keep the CV link hidden if the file cannot be reached.
  }
}

function cvLink() {
  const download = link('Download CV', profile.cv, 'secondary');
  download.download = '';
  return download;
}

const content = {
  about: () => [
    element('p', profile.name + ' · ' + profile.role + ' at ' + profile.company, 'entry-label'),
    element('p', profile.department, 'entry-meta'),
    ...profile.introduction.map(line => element('p', line)),
  ],
  experience: () => experience.map(chapter => entry({
    title: chapter.title,
    meta: chapter.company + ' · ' + chapter.period,
    label: chapter.chapter,
    description: chapter.description,
    items: chapter.details,
  })),
  education: () => education.map(qualification => entry({
    title: qualification.title,
    meta: qualification.institution,
    label: qualification.upcoming ? 'Future milestone · ' + qualification.period : qualification.period,
  })),
  skills: () => [element('div', skills.map(category => element('div', [
    icon(category.icon), element('h4', category.title), list(category.items),
  ], 'skill-branch')), 'skill-tree')],
  projects: () => [...projects.map(entry), element('p', [link('Browse Wanda’s GitHub profile', profile.github)])],
  achievements: () => [element('ul', achievements.map(achievement => element('li', [
    icon(achievement.icon), element('span', achievement.title),
  ])), 'achievement-list')],
  contact: () => {
    const social = element('div', [], 'socials');
    if (profile.github) social.append(link('GitHub', profile.github, 'secondary'));
    if (profile.linkedin) social.append(link('LinkedIn', profile.linkedin, 'secondary'));
    if (profile.email) social.append(link(profile.email, 'mailto:' + profile.email, 'secondary'));
    if (cvAvailable) social.append(cvLink());
    return [social];
  },
};

export function preparePortfolio() {
  const directory = document.querySelector('#landmarks');
  const sections = document.querySelector('#portfolio-sections');
  const navigation = document.querySelector('#portfolio-nav');
  for (const spot of locations) {
    const anchor = link('', '#' + spot.id, 'landmark');
    const mark = element('span', '›', 'landmark-mark');
    mark.setAttribute('aria-hidden', 'true');
    anchor.append(
      icon(spot.icon, spot.color),
      element('span', [element('strong', spot.name), element('small', spot.section)]),
      mark,
    );
    directory.append(anchor);
    navigation.append(link(spot.section, '#' + spot.id));

    const article = element('article', [
      element('h3', [icon(spot.icon, spot.color), document.createTextNode(spot.section)]),
      element('div', content[spot.id](), 'copy'),
    ], 'portfolio-card');
    article.id = spot.id;
    article.tabIndex = -1;
    sections.append(article);
  }
  checkCV();

  function focusHash() {
    const target = document.getElementById(location.hash.slice(1));
    if (!target?.matches('.portfolio-card, #portfolio')) return;
    const heading = target.id === 'portfolio' ? target.querySelector('h2') : target;
    heading.focus({ preventScroll: true });
  }
  addEventListener('hashchange', focusHash);
  if (location.hash) {
    focusHash();
    document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' });
  }
}

function button(text, className, action) {
  const node = element('button', text, className);
  node.type = 'button';
  node.addEventListener('click', action);
  return node;
}

export function createDialogue(onClose) {
  const dialog = document.querySelector('#dialogue');
  const title = document.querySelector('#dialogue-title');
  const label = document.querySelector('#dialogue-label');
  const body = document.querySelector('#dialogue-body');
  const footer = document.querySelector('#dialogue-footer');

  dialog.addEventListener('close', onClose);
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
  });

  function open(heading, category, fragments, actions) {
    title.textContent = heading;
    label.textContent = category;
    body.replaceChildren(...fragments);
    footer.replaceChildren(...actions);
    dialog.returnValue = '';
    dialog.showModal();
    title.focus();
  }

  function portfolioLink(href, text) {
    const anchor = link(text, href, 'secondary');
    anchor.addEventListener('click', async event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      dialog.close('navigate');
      if (document.fullscreenElement) await document.exitFullscreen().catch(() => {});
      const target = document.getElementById(href.slice(1));
      location.hash = href;
      const focus = target.id === 'portfolio' ? target.querySelector('h2') : target;
      focus.focus({ preventScroll: true });
      target.scrollIntoView();
    });
    return anchor;
  }

  return {
    get open() { return dialog.open; },
    location(spot) {
      const line = element('span', spot.dialogue);
      line.style.setProperty('--characters', spot.dialogue.length);
      open(spot.name, 'LANDMARK', [
        element('p', [line], 'dialogue-line'),
        element('div', content[spot.id](), 'copy'),
      ], [
        button('Continue Exploring', 'primary', () => dialog.close()),
        portfolioLink('#' + spot.id, 'Open in Portfolio'),
      ]);
    },
    pause(game) {
      const sound = button('Sound Effects', 'secondary', () => {
        const enabled = game.toggleSound();
        sound.setAttribute('aria-pressed', String(enabled));
        sound.textContent = enabled ? 'Sound Effects · On' : 'Sound Effects · Off';
      });
      sound.setAttribute('aria-pressed', String(game.sound));
      sound.textContent = game.sound ? 'Sound Effects · On' : 'Sound Effects · Off';
      const reset = button('Return to Spawn', 'secondary', () => {
        game.reset();
        dialog.close();
      });
      open('Game Paused', 'QUESTWOOD', [
        element('p', 'Move with WASD or the arrow keys. Press E when you approach a landmark.'),
        element('div', [sound, reset], 'pause-options'),
      ], [
        button('Resume Game', 'primary', () => dialog.close()),
        portfolioLink('#portfolio', 'Quick Portfolio'),
      ]);
    },
  };
}

