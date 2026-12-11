import { MAPS, getMapBackground } from '../maps.js';
import { FUEL_TYPES } from '../data/fuelTypes.js';

const SECTIONS = ['About', 'Theme', 'Speakers', 'Schedule', 'Fees', 'Venue', 'FAQ'];

export function createInfoMenu(game) {
  const nav = document.createElement('nav');
  nav.className = 'star-nav';
  nav.setAttribute('aria-label', 'Star Run information');
  const modal = document.createElement('div');
  modal.className = 'star-modal-backdrop';
  modal.hidden = true;
  modal.setAttribute('role', 'presentation');
  const content = document.createElement('section');
  content.className = 'star-modal';
  content.setAttribute('role', 'dialog');
  content.setAttribute('aria-modal', 'true');
  const close = document.createElement('button');
  close.className = 'star-modal-close';
  close.type = 'button';
  close.textContent = '×';
  close.setAttribute('aria-label', 'Close information');
  const body = document.createElement('div');
  body.className = 'star-modal-content';
  content.append(close, body);
  modal.append(content);
  document.body.append(nav, modal);
  const styles = document.createElement('style');
  styles.textContent = `
    .star-nav { position: fixed; z-index: 20; inset: 8px 12px auto; display: flex; justify-content: center; gap: 5px; pointer-events: none; }
    .star-nav button { pointer-events: auto; border: 1px solid #334155; border-radius: 6px; background: rgba(15,23,42,.9); color: #e2e8f0; padding: 7px 11px; font: 600 12px system-ui,sans-serif; cursor: pointer; }
    .star-nav button:hover { border-color: #38bdf8; color: #fff; }
    .star-modal-backdrop { position: fixed; z-index: 30; inset: 0; display: grid; place-items: center; padding: 50px 16px 16px; background: rgba(2,6,23,.82); }
    .star-modal-backdrop[hidden] { display: none; }
    .star-modal { position: relative; width: min(820px, 96vw); max-height: 82vh; overflow: auto; padding: 26px; border: 1px solid #38bdf8; border-radius: 14px; background: #0f172a; color: #e2e8f0; box-shadow: 0 0 40px rgba(56,189,248,.18); font-family: system-ui,sans-serif; }
    .star-modal h2 { margin: 0 0 16px; color: #facc15; font-size: 26px; }
    .star-modal h3 { margin: 14px 0 5px; color: #67e8f9; font-size: 15px; }
    .star-modal p { margin: 4px 0 10px; color: #cbd5e1; font-size: 13px; line-height: 1.55; }
    .star-modal-close { position: absolute; top: 10px; right: 12px; border: 0; background: transparent; color: #f8fafc; font-size: 28px; cursor: pointer; }
    .star-menu-copy { display: grid; grid-template-columns: repeat(auto-fit,minmax(210px,1fr)); gap: 8px 16px; }
    .star-menu-thumbnail { display: block; width: 100%; height: 100px; object-fit: cover; border-radius: 6px; }
    .star-menu-card { border: 1px solid #334155; border-radius: 8px; padding: 8px; }
    @media (max-width: 700px) { .star-nav { flex-wrap: wrap; } .star-nav button { padding: 5px 7px; font-size: 10px; } .star-modal { padding: 20px 14px; } }
  `;
  document.head.append(styles);

  function drawNav() {
    nav.replaceChildren();
    SECTIONS.forEach((section) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = section;
      button.addEventListener('click', () => open(section));
      nav.append(button);
    });
    const mute = document.createElement('button');
    mute.type = 'button';
    mute.textContent = game.sfx.muted ? 'Sound: Off' : 'Sound: On';
    mute.addEventListener('click', () => {
      game.sfx.muted = !game.sfx.muted;
      mute.textContent = game.sfx.muted ? 'Sound: Off' : 'Sound: On';
      if (!game.sfx.muted) game.sfx.init();
    });
    nav.append(mute);
  }

  function open(section) {
    body.replaceChildren();
    const title = document.createElement('h2');
    title.textContent = section;
    body.append(title, createSectionContent(section, game));
    modal.hidden = false;
    game.menuOpen = true;
    close.focus();
  }

  function closeMenu() {
    modal.hidden = true;
    game.menuOpen = false;
  }

  close.addEventListener('click', closeMenu);
  modal.addEventListener('click', (event) => {
    if (event.target === modal) closeMenu();
  });
  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !modal.hidden) closeMenu();
  });
  drawNav();
  return { open, close: closeMenu, nav, modal, refresh: drawNav };
}

function createSectionContent(section, game) {
  const container = document.createElement('div');
  container.className = 'star-menu-copy';

  if (section === 'About') {
    addParagraph(container, 'Spark: Star Run is a hand-drawn, procedural space adventure about guiding one ember through a star system.');
    addParagraph(container, 'Steer with WASD, arrows or mouse hold. Collect Ember Stars for score and growth, collect cyan fuel cells, and use Space or right-click to dash through hazards.');
    addParagraph(container, 'Plan a safe route under pressure, then review the Situation, Task, Action and Result of every run. A playful practice tool for navigation, resource planning and the STAR method.');
  } else if (section === 'Theme') {
    MAPS.forEach((map) => {
      const card = document.createElement('article');
      card.className = 'star-menu-card';
      card.style.borderColor = map.accent;
      appendThumbnail(card, map);
      addHeading(card, map.name);
      addParagraph(card, `${map.act} · ${map.difficulty}. ${map.challenge}.`);
      container.append(card);
    });
  } else if (section === 'Speakers') {
    [
      ['Captain Lumen', 'Your mentor. Gives concise mission briefings and route-planning tips.'],
      ['Warden Vexa', 'Commander of the hunter drones and the voice behind the ambushes.'],
      ['Professor Orbit', 'A curious astronomer. Shares map lore and a useful post-run lesson.']
    ].forEach(([name, description]) => {
      addHeading(container, name);
      addParagraph(container, description);
    });
  } else if (section === 'Schedule') {
    addHeading(container, 'Campaign roadmap');
    MAPS.forEach((map) => addParagraph(container, `${map.act}: Levels ${map.startLevel}–${map.endLevel} · ${map.name} · ${map.difficulty}.`));
    addHeading(container, 'Weekly mutator rotation');
    addParagraph(container, 'Gale Force → Flash Frost → Glass Flame. The active mutators stay visible in the campaign and layer over the map challenges.');
  } else if (section === 'Fees') {
    addHeading(container, 'Fuel economy');
    addParagraph(container, 'Passive burn: 1.6 fuel/sec. Flare Dash: costs 10% of current fuel. Ember Star: +6 fuel, +100 score and growth. Fuel cell: +25 fuel; respawns after 12 seconds.');
    addParagraph(container, 'Solar Drift heat corona: −14 fuel/sec within 240px; solar core: −30 extra/sec. Emerald event horizon: −45/sec within 70px. Magma lava rifts: −14/sec; flare eruption hit: −18 fuel.');
    addParagraph(container, `Existing fuel sources: ${FUEL_TYPES.filter((item) => item.id !== 'star').map((item) => `${item.name}: +${item.fuel} fuel`).join(' · ')}.`);
  } else if (section === 'Venue') {
    MAPS.forEach((map) => {
      const card = document.createElement('article');
      card.className = 'star-menu-card';
      appendThumbnail(card, map);
      addHeading(card, map.name);
      addParagraph(card, `${map.droneCount} drones · ${map.asteroidCount} asteroids · ${map.fuelCellCount} fuel cells.`);
      container.append(card);
    });
  } else if (section === 'FAQ') {
    [
      ['How do I start a map?', 'Fly close to the glowing Launch Isle, then choose a card or press 1, 2 or 3.'],
      ['What does STAR mean?', 'Situation is the briefing, Task is your objective, Action is the live run, and Result is the debrief.'],
      ['How do I earn three stars?', 'Reach the map star target, finish with at least 40 fuel and take no more than two hits. Each completed challenge earns one medal star.'],
      ['How does the dash work?', 'Press Space or right-click while moving. It spends 10% current fuel, boosts speed briefly and ignores hazards during the dash.'],
      ['How is progress saved?', 'Best score and medals are stored locally in this browser for each map. Campaign unlocks remain available too.']
    ].forEach(([question, answer]) => {
      addHeading(container, question);
      addParagraph(container, answer);
    });
  }
  return container;
}

function appendThumbnail(parent, map) {
  const canvas = document.createElement('canvas');
  canvas.className = 'star-menu-thumbnail';
  canvas.width = 480;
  canvas.height = 250;
  const ctx = canvas.getContext('2d');
  const background = getMapBackground(map, canvas.width, canvas.height);
  ctx.drawImage(background, 0, 0, canvas.width, canvas.height);
  parent.append(canvas);
}

function addHeading(parent, text) {
  const heading = document.createElement('h3');
  heading.textContent = text;
  parent.append(heading);
}

function addParagraph(parent, text) {
  const paragraph = document.createElement('p');
  paragraph.textContent = text;
  parent.append(paragraph);
}
