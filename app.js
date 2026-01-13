/* =============================================
   LifeTime — Main Application v0.0.1
   ============================================= */

// =============================================
// Motivational Quotes
// =============================================
const QUOTES = [
    "Время — единственная валюта, которую нельзя заработать",
    "Каждый день — это подарок, поэтому он называется настоящим",
    "Не откладывай на завтра то, чем можешь жить сегодня",
    "Время течёт как река — его не остановить",
    "Жизнь измеряется не вдохами, а моментами",
    "Ваше время ограничено — не тратьте его на чужую жизнь",
    "Лучшее время для начала — сейчас",
    "Вчера — история, завтра — тайна, сегодня — дар",
    "Время — лучший учитель, но убивает своих учеников",
    "Каждая секунда — это шанс изменить свою жизнь"
];

// =============================================
// Person Types Configuration
// =============================================
const PERSON_TYPES = {
    me: { label: '👤 Я', color: 'person-me' },
    spouse: { label: '💑 Супруг(а)', color: 'person-spouse' },
    child: { label: '👶 Ребёнок', color: 'person-child' },
    parent: { label: '👨‍👩‍👦 Родитель', color: 'person-parent' }
};

// =============================================
// Pluralization Helper (Russian)
// =============================================
function pluralizeAge(age) {
    if (age < 0) return 'ещё не родился';

    const absAge = Math.abs(age);
    const lastTwo = absAge % 100;
    const lastOne = absAge % 10;

    let word;
    if (lastTwo >= 11 && lastTwo <= 19) {
        word = 'лет';
    } else if (lastOne === 1) {
        word = 'год';
    } else if (lastOne >= 2 && lastOne <= 4) {
        word = 'года';
    } else {
        word = 'лет';
    }

    return `${age} ${word}`;
}

// =============================================
// Application State
// =============================================
class AppState {
    constructor() {
        this.persons = [];
        this.currentYear = new Date().getFullYear();
        this.viewYear = this.currentYear;
        this.theme = 'cosmic';
        this.vizMode = 'line';
        this.yearRange = { start: 1920, end: 2100 };
    }

    addPerson(person) {
        person.id = Date.now().toString(36) + Math.random().toString(36).substr(2);
        this.persons.push(person);
        return person;
    }

    updatePerson(id, updates) {
        const index = this.persons.findIndex(p => p.id === id);
        if (index !== -1) {
            this.persons[index] = { ...this.persons[index], ...updates };
            return this.persons[index];
        }
        return null;
    }

    removePerson(id) {
        this.persons = this.persons.filter(p => p.id !== id);
    }

    getPerson(id) {
        return this.persons.find(p => p.id === id);
    }

    // Calculate age for a person in a given year
    getAge(person, year) {
        const birthYear = new Date(person.birthdate).getFullYear();
        const birthMonth = new Date(person.birthdate).getMonth();
        const currentMonth = new Date().getMonth();

        let age = year - birthYear;

        // If checking current year and birthday hasn't occurred yet
        if (year === this.currentYear && currentMonth < birthMonth) {
            age--;
        }

        return age;
    }

    // Encode state to URL hash
    toHash() {
        const data = {
            p: this.persons.map(p => ({
                n: p.name,
                b: p.birthdate,
                t: p.type
            })),
            t: this.theme,
            v: this.vizMode,
            y: this.viewYear
        };

        try {
            const json = JSON.stringify(data);
            const base64 = btoa(unescape(encodeURIComponent(json)));
            return base64;
        } catch (e) {
            console.error('Failed to encode state:', e);
            return '';
        }
    }

    // Decode state from URL hash
    fromHash(hash) {
        if (!hash) return false;

        try {
            const json = decodeURIComponent(escape(atob(hash)));
            const data = JSON.parse(json);

            if (data.p && Array.isArray(data.p)) {
                this.persons = data.p.map(p => ({
                    id: Date.now().toString(36) + Math.random().toString(36).substr(2),
                    name: p.n,
                    birthdate: p.b,
                    type: p.t
                }));
            }

            if (data.t) this.theme = data.t;
            if (data.v) this.vizMode = data.v;
            if (data.y) this.viewYear = data.y;

            return true;
        } catch (e) {
            console.error('Failed to decode hash:', e);
            return false;
        }
    }
}

// =============================================
// DOM Elements Cache
// =============================================
const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => document.querySelectorAll(selector);

const elements = {
    // Screens
    introScreen: $('#introScreen'),
    inputScreen: $('#inputScreen'),
    vizScreen: $('#vizScreen'),

    // Intro
    introQuote: $('#introQuote'),

    // Input
    personsList: $('#personsList'),
    addPersonBtn: $('#addPersonBtn'),
    showTimelineBtn: $('#showTimelineBtn'),
    vizToggle: $('#vizToggle'),
    themePicker: $('#themePicker'),

    // Visualization
    vizContainer: $('#vizContainer'),
    currentYearDisplay: $('#currentYearDisplay'),
    backBtn: $('#backBtn'),
    shareBtn: $('#shareBtn'),
    settingsPanel: $('#settingsPanel'),
    settingsPanelToggle: $('#settingsPanelToggle'),
    settingsPanelClose: $('#settingsPanelClose'),
    themePickerViz: $('#themePickerViz'),
    peopleListViz: $('#peopleListViz'),
    addPersonVizBtn: $('#addPersonVizBtn'),

    // Share Menu
    shareMenu: $('#shareMenu'),
    closeShareBtn: $('#closeShareBtn'),

    // Modal
    personModal: $('#personModal'),
    personForm: $('#personForm'),
    modalTitle: $('#modalTitle'),
    personId: $('#personId'),
    personName: $('#personName'),
    personBirthdate: $('#personBirthdate'),
    typePicker: $('#typePicker'),
    cancelPersonBtn: $('#cancelPersonBtn'),

    // Background
    bgAnimation: $('#bgAnimation')
};

// =============================================
// Application Controller
// =============================================
class LifeTimeApp {
    constructor() {
        this.state = new AppState();
        this.visualization = null;
        this.editingPersonId = null;

        this.init();
    }

    init() {
        // Check for hash data first
        const hash = window.location.hash.slice(1);
        if (hash && this.state.fromHash(hash)) {
            this.applyTheme(this.state.theme);
            this.bindEvents();
            this.showScreen('viz');
            this.initVisualization(false); // Don't reset year, use restored value
            return;
        }

        // Normal flow: show intro
        this.bindEvents();
        this.showIntro();
    }

    bindEvents() {
        // Theme pickers
        $$('.theme-dot').forEach(dot => {
            dot.addEventListener('click', () => {
                const theme = dot.dataset.theme;
                this.applyTheme(theme);
            });
        });

        // Visualization toggle
        $$('#vizToggle .toggle-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                $$('#vizToggle .toggle-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.state.vizMode = btn.dataset.viz;
            });
        });

        // Add person buttons
        elements.addPersonBtn.addEventListener('click', () => this.openPersonModal());
        elements.addPersonVizBtn?.addEventListener('click', () => this.openPersonModal());

        // Show timeline button
        elements.showTimelineBtn.addEventListener('click', () => this.showTimeline());

        // Back button
        elements.backBtn.addEventListener('click', () => this.showScreen('input'));

        // Share button
        elements.shareBtn.addEventListener('click', () => this.openShareMenu());
        elements.closeShareBtn.addEventListener('click', () => this.closeShareMenu());

        // Share menu backdrop
        elements.shareMenu.querySelector('.share-menu__backdrop').addEventListener('click', () => this.closeShareMenu());

        // Share options
        $$('.share-btn').forEach(btn => {
            btn.addEventListener('click', () => this.handleShare(btn.dataset.share));
        });

        // Settings Panel toggles
        elements.settingsPanelToggle?.addEventListener('click', () => {
            elements.settingsPanel.classList.toggle('open');
        });

        elements.settingsPanelClose?.addEventListener('click', () => {
            elements.settingsPanel.classList.remove('open');
        });

        // Modal
        elements.personForm.addEventListener('submit', (e) => this.handlePersonSubmit(e));
        elements.cancelPersonBtn.addEventListener('click', () => this.closePersonModal());
        elements.personModal.querySelector('.modal__backdrop').addEventListener('click', () => this.closePersonModal());

        // Type picker
        $$('#typePicker .type-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                $$('#typePicker .type-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
            });
        });

        // Scroll for visualization
        elements.vizContainer.addEventListener('wheel', (e) => this.handleScroll(e));

        // Touch support
        let touchStartY = 0;
        elements.vizContainer.addEventListener('touchstart', (e) => {
            touchStartY = e.touches[0].clientY;
        });

        elements.vizContainer.addEventListener('touchmove', (e) => {
            const touchY = e.touches[0].clientY;
            const delta = touchStartY - touchY;
            this.handleScroll({ deltaY: delta });
            touchStartY = touchY;
        });

        // Keyboard navigation
        document.addEventListener('keydown', (e) => {
            if (elements.vizScreen.classList.contains('active')) {
                if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
                    this.navigateYear(-1);
                } else if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
                    this.navigateYear(1);
                }
            }
        });
    }

    // =============================================
    // Screen Management
    // =============================================
    showScreen(screenName) {
        $$('.screen').forEach(s => s.classList.remove('active'));

        switch (screenName) {
            case 'intro':
                elements.introScreen.classList.add('active');
                break;
            case 'input':
                elements.inputScreen.classList.add('active');
                this.renderPersonsList();
                break;
            case 'viz':
                elements.vizScreen.classList.add('active');
                break;
        }
    }

    showIntro() {
        this.showScreen('intro');

        // Show random quote
        const quote = QUOTES[Math.floor(Math.random() * QUOTES.length)];
        elements.introQuote.textContent = quote;

        // Transition to input screen after 3 seconds
        setTimeout(() => {
            this.showScreen('input');
        }, 3500);
    }

    // =============================================
    // Theme Management
    // =============================================
    applyTheme(theme) {
        document.body.dataset.theme = theme;
        this.state.theme = theme;

        // Update all theme pickers
        $$('.theme-dot').forEach(dot => {
            dot.classList.toggle('active', dot.dataset.theme === theme);
        });
    }

    // =============================================
    // Person Management
    // =============================================
    openPersonModal(personId = null) {
        this.editingPersonId = personId;

        if (personId) {
            const person = this.state.getPerson(personId);
            if (person) {
                elements.modalTitle.textContent = 'Редактировать';
                elements.personName.value = person.name;
                elements.personBirthdate.value = person.birthdate;

                $$('#typePicker .type-btn').forEach(btn => {
                    btn.classList.toggle('active', btn.dataset.type === person.type);
                });
            }
        } else {
            elements.modalTitle.textContent = 'Добавить человека';
            elements.personForm.reset();

            // Default to "me" type for first person
            const defaultType = this.state.persons.length === 0 ? 'me' : 'child';
            $$('#typePicker .type-btn').forEach(btn => {
                btn.classList.toggle('active', btn.dataset.type === defaultType);
            });
        }

        elements.personModal.classList.add('open');
        elements.personName.focus();
    }

    closePersonModal() {
        elements.personModal.classList.remove('open');
        this.editingPersonId = null;
    }

    handlePersonSubmit(e) {
        e.preventDefault();

        const name = elements.personName.value.trim();
        const birthdate = elements.personBirthdate.value;
        const type = $('#typePicker .type-btn.active')?.dataset.type || 'me';

        if (!name || !birthdate) return;

        if (this.editingPersonId) {
            this.state.updatePerson(this.editingPersonId, { name, birthdate, type });
        } else {
            this.state.addPerson({ name, birthdate, type });
        }

        this.closePersonModal();
        this.renderPersonsList();
        this.updatePeopleListViz();
        this.updateShowButton();

        // Re-render visualization if on viz screen
        if (elements.vizScreen.classList.contains('active')) {
            this.initVisualization();
        }
    }

    removePerson(personId) {
        this.state.removePerson(personId);
        this.renderPersonsList();
        this.updatePeopleListViz();
        this.updateShowButton();
    }

    renderPersonsList() {
        elements.personsList.innerHTML = '';

        this.state.persons.forEach(person => {
            const card = this.createPersonCard(person);
            elements.personsList.appendChild(card);
        });
    }

    createPersonCard(person) {
        const card = document.createElement('div');
        card.className = 'person-card';

        const age = this.state.getAge(person, this.state.currentYear);
        const ageText = pluralizeAge(age);
        const typeLabel = PERSON_TYPES[person.type]?.label || person.type;

        card.innerHTML = `
            <div class="person-card__color" style="background: var(--${PERSON_TYPES[person.type]?.color || 'accent-1'})"></div>
            <div class="person-card__info">
                <div class="person-card__name">${this.escapeHtml(person.name)}</div>
                <div class="person-card__meta">${typeLabel} · ${ageText}</div>
            </div>
            <div class="person-card__actions">
                <button class="person-card__btn" data-action="edit" title="Редактировать">✏️</button>
                <button class="person-card__btn" data-action="delete" title="Удалить">🗑️</button>
            </div>
        `;

        card.querySelector('[data-action="edit"]').addEventListener('click', () => {
            this.openPersonModal(person.id);
        });

        card.querySelector('[data-action="delete"]').addEventListener('click', () => {
            this.removePerson(person.id);
        });

        return card;
    }

    updatePeopleListViz() {
        if (!elements.peopleListViz) return;

        elements.peopleListViz.innerHTML = '';

        this.state.persons.forEach(person => {
            const item = document.createElement('div');
            item.className = 'people-list__item';
            item.innerHTML = `
                <div class="people-list__color" style="background: var(--${PERSON_TYPES[person.type]?.color || 'accent-1'})"></div>
                <span class="people-list__name">${this.escapeHtml(person.name)}</span>
            `;
            elements.peopleListViz.appendChild(item);
        });
    }

    updateShowButton() {
        elements.showTimelineBtn.disabled = this.state.persons.length === 0;
    }

    // =============================================
    // Visualization
    // =============================================
    showTimeline() {
        // Generate URL hash
        const hash = this.state.toHash();
        window.location.hash = hash;

        this.showScreen('viz');
        this.updatePeopleListViz();
        this.initVisualization();
    }

    initVisualization(resetYear = true) {
        elements.vizContainer.innerHTML = '';
        if (resetYear) {
            this.state.viewYear = this.state.currentYear;
        }

        switch (this.state.vizMode) {
            case 'line':
                this.initLineVisualization();
                break;
            case 'reel':
                this.initReelVisualization();
                break;
            case 'spiral':
                this.initSpiralVisualization();
                break;
        }

        this.updateYearDisplay();
    }

    initLineVisualization() {
        const container = document.createElement('div');
        container.className = 'timeline-line';

        const track = document.createElement('div');
        track.className = 'timeline-track';
        track.id = 'timelineTrack';

        // Generate years
        for (let year = this.state.yearRange.start; year <= this.state.yearRange.end; year++) {
            const yearEl = this.createYearElement(year);
            track.appendChild(yearEl);
        }

        container.appendChild(track);
        elements.vizContainer.appendChild(container);

        // Center on current year
        this.scrollToYear(this.state.currentYear, false);
    }

    createYearElement(year) {
        const yearEl = document.createElement('div');
        yearEl.className = 'timeline-year';
        yearEl.dataset.year = year;

        if (year === this.state.currentYear) {
            yearEl.classList.add('current');
        }

        const label = document.createElement('div');
        label.className = 'timeline-year__label';
        label.textContent = year;
        yearEl.appendChild(label);

        const ages = document.createElement('div');
        ages.className = 'timeline-ages';

        this.state.persons.forEach(person => {
            const age = this.state.getAge(person, year);
            const ageEl = document.createElement('div');
            ageEl.className = 'timeline-age';

            if (age < 0) {
                ageEl.classList.add('timeline-age--unborn');
            }

            const colorVar = PERSON_TYPES[person.type]?.color || 'accent-1';

            ageEl.innerHTML = `
                <div class="timeline-age__dot" style="background: var(--${colorVar})">
                    ${age >= 0 ? age : '–'}
                </div>
                <span class="timeline-age__name">${this.escapeHtml(person.name)}</span>
                <span class="timeline-age__value">${pluralizeAge(age)}</span>
            `;

            ages.appendChild(ageEl);
        });

        yearEl.appendChild(ages);
        return yearEl;
    }

    initReelVisualization() {
        const container = document.createElement('div');
        container.className = 'timeline-reel';
        container.innerHTML = `
            <div class="reel-track" id="reelTrack">
                <!-- Years will be generated here -->
            </div>
            <div class="reel-center-indicator"></div>
        `;

        const track = container.querySelector('#reelTrack');

        for (let year = this.state.yearRange.start; year <= this.state.yearRange.end; year++) {
            const frame = this.createReelFrame(year);
            track.appendChild(frame);
        }

        elements.vizContainer.appendChild(container);
        this.scrollToYear(this.state.currentYear, false);
    }

    createReelFrame(year) {
        const frame = document.createElement('div');
        frame.className = 'reel-frame';
        frame.dataset.year = year;

        if (year === this.state.currentYear) {
            frame.classList.add('current');
        }

        let personsHtml = '';
        this.state.persons.forEach(person => {
            const age = this.state.getAge(person, year);
            const colorVar = PERSON_TYPES[person.type]?.color || 'accent-1';

            personsHtml += `
                <div class="reel-person ${age < 0 ? 'reel-person--unborn' : ''}">
                    <div class="reel-person__avatar" style="background: var(--${colorVar})">
                        ${age >= 0 ? age : '–'}
                    </div>
                    <div class="reel-person__info">
                        <div class="reel-person__name">${this.escapeHtml(person.name)}</div>
                        <div class="reel-person__age">${pluralizeAge(age)}</div>
                    </div>
                </div>
            `;
        });

        frame.innerHTML = `
            <div class="reel-frame__year">${year}</div>
            <div class="reel-frame__persons">${personsHtml}</div>
            <div class="reel-frame__perforations">
                <span></span><span></span><span></span><span></span>
            </div>
        `;

        return frame;
    }

    initSpiralVisualization() {
        // Three.js 3D Spiral Visualization
        if (typeof THREE === 'undefined') {
            console.error('Three.js not loaded');
            return;
        }

        const width = elements.vizContainer.clientWidth;
        const height = elements.vizContainer.clientHeight;

        // Scene setup
        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(75, width / height, 0.1, 1000);
        const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });

        renderer.setSize(width, height);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        elements.vizContainer.appendChild(renderer.domElement);

        // Create labels container
        const labelsContainer = document.createElement('div');
        labelsContainer.className = 'spiral-labels';
        labelsContainer.style.cssText = 'position:absolute;top:0;left:0;width:100%;height:100%;pointer-events:none;overflow:hidden;';
        elements.vizContainer.appendChild(labelsContainer);

        // Create spiral ribbons for each person
        const spirals = [];
        const personData = [];
        const yearCount = this.state.yearRange.end - this.state.yearRange.start;
        const spiralLength = yearCount * 0.5;

        this.state.persons.forEach((person, index) => {
            const colorVar = PERSON_TYPES[person.type]?.color || 'accent-1';
            const style = getComputedStyle(document.body);
            const colorValue = style.getPropertyValue(`--${colorVar}`).trim() || '#6366f1';

            const curve = new THREE.CatmullRomCurve3([]);
            const radius = 3 + index * 0.8;
            const turns = yearCount / 10;

            for (let i = 0; i <= yearCount; i++) {
                const t = i / yearCount;
                const angle = t * turns * Math.PI * 2;
                const x = Math.cos(angle) * radius;
                const y = Math.sin(angle) * radius;
                const z = t * spiralLength;
                curve.points.push(new THREE.Vector3(x, y, z));
            }

            const geometry = new THREE.TubeGeometry(curve, yearCount * 2, 0.15, 8, false);
            const material = new THREE.MeshBasicMaterial({
                color: colorValue,
                transparent: true,
                opacity: 0.7
            });

            const spiral = new THREE.Mesh(geometry, material);
            scene.add(spiral);
            spirals.push(spiral);

            // Create HTML label for this person
            const label = document.createElement('div');
            label.className = 'spiral-label';
            label.style.cssText = `
                position: absolute;
                padding: 6px 12px;
                background: rgba(0,0,0,0.7);
                border-radius: 8px;
                color: white;
                font-size: 14px;
                font-weight: 500;
                white-space: nowrap;
                transform: translate(-50%, -50%);
                border: 2px solid ${colorValue};
                text-shadow: 0 1px 2px rgba(0,0,0,0.5);
            `;
            labelsContainer.appendChild(label);

            personData.push({
                person,
                curve,
                radius,
                turns,
                label,
                colorValue
            });
        });

        // Add year markers along the center
        const yearMarkerGeometry = new THREE.RingGeometry(0.3, 0.5, 32);
        for (let i = 0; i <= yearCount; i += 10) {
            const material = new THREE.MeshBasicMaterial({
                color: 0xffffff,
                side: THREE.DoubleSide,
                transparent: true,
                opacity: 0.3
            });
            const marker = new THREE.Mesh(yearMarkerGeometry, material);
            marker.position.z = (i / yearCount) * spiralLength;
            marker.rotation.x = Math.PI / 2;
            scene.add(marker);
        }

        // Position camera based on viewYear (not currentYear, for restored state)
        const viewYearOffset = (this.state.viewYear - this.state.yearRange.start) / yearCount;
        camera.position.z = viewYearOffset * spiralLength;

        // Store for scroll handling
        this.spiralData = {
            scene,
            camera,
            renderer,
            spirals,
            spiralLength,
            yearCount,
            personData,
            labelsContainer
        };

        const self = this;

        // Animation loop
        const animate = () => {
            requestAnimationFrame(animate);

            // Gentle rotation
            spirals.forEach((spiral, i) => {
                spiral.rotation.z += 0.001 * (i % 2 === 0 ? 1 : -1);
            });

            // Update label positions
            const viewYear = self.state.viewYear;
            personData.forEach((pd, index) => {
                const { person, radius, turns, label, colorValue } = pd;
                const age = self.state.getAge(person, viewYear);
                const yearIndex = viewYear - self.state.yearRange.start;
                const t = yearIndex / yearCount;
                const angle = t * turns * Math.PI * 2 + spirals[index].rotation.z;

                // Calculate world position on the spiral
                const x = Math.cos(angle) * radius;
                const y = Math.sin(angle) * radius;
                const z = t * spiralLength;

                // Project to screen
                const vector = new THREE.Vector3(x, y, z);
                vector.project(camera);

                const halfWidth = width / 2;
                const halfHeight = height / 2;
                const screenX = (vector.x * halfWidth) + halfWidth;
                const screenY = -(vector.y * halfHeight) + halfHeight;

                // Update label content and position
                const ageText = pluralizeAge(age);
                label.innerHTML = `<strong>${self.escapeHtml(person.name)}</strong><br>${ageText}`;
                label.style.left = `${screenX}px`;
                label.style.top = `${screenY}px`;

                // Hide if behind camera
                if (vector.z > 1) {
                    label.style.display = 'none';
                } else {
                    label.style.display = 'block';
                }
            });

            renderer.render(scene, camera);
        };

        animate();

        // Handle resize
        window.addEventListener('resize', () => {
            const w = elements.vizContainer.clientWidth;
            const h = elements.vizContainer.clientHeight;
            camera.aspect = w / h;
            camera.updateProjectionMatrix();
            renderer.setSize(w, h);
        });
    }

    // =============================================
    // Navigation
    // =============================================
    handleScroll(e) {
        const delta = e.deltaY > 0 ? 1 : -1;
        this.navigateYear(delta);
    }

    navigateYear(delta) {
        const newYear = this.state.viewYear + delta;

        if (newYear >= this.state.yearRange.start && newYear <= this.state.yearRange.end) {
            this.state.viewYear = newYear;
            this.updateYearDisplay();
            this.scrollToYear(newYear, true);
        }
    }

    scrollToYear(year, animate = true) {
        if (this.state.vizMode === 'line') {
            const track = $('#timelineTrack');
            if (track) {
                const yearWidth = 150; // matches CSS
                const containerWidth = elements.vizContainer.clientWidth;
                const yearIndex = year - this.state.yearRange.start;
                const offset = -(yearIndex * yearWidth) + (containerWidth / 2) - (yearWidth / 2);

                track.style.transition = animate ? 'transform 0.3s ease-out' : 'none';
                track.style.transform = `translateX(${offset}px)`;
            }
        } else if (this.state.vizMode === 'reel') {
            const track = $('#reelTrack');
            if (track) {
                const frameHeight = 200; // approximate
                const containerHeight = elements.vizContainer.clientHeight;
                const yearIndex = year - this.state.yearRange.start;
                const offset = -(yearIndex * frameHeight) + (containerHeight / 2) - (frameHeight / 2);

                track.style.transition = animate ? 'top 0.3s ease-out' : 'none';
                track.style.top = `${offset}px`;
            }
        } else if (this.state.vizMode === 'spiral' && this.spiralData) {
            const { camera, spiralLength, yearCount } = this.spiralData;
            const yearOffset = (year - this.state.yearRange.start) / yearCount;
            camera.position.z = yearOffset * spiralLength;
        }
    }

    updateYearDisplay() {
        elements.currentYearDisplay.textContent = this.state.viewYear;
    }

    // =============================================
    // Sharing
    // =============================================
    openShareMenu() {
        // Update hash with current state before sharing
        const hash = this.state.toHash();
        window.location.hash = hash;
        elements.shareMenu.classList.add('open');
    }

    closeShareMenu() {
        elements.shareMenu.classList.remove('open');
    }

    handleShare(platform) {
        const url = window.location.href;
        const text = 'Посмотри на мою линию жизни!';

        switch (platform) {
            case 'copy':
                navigator.clipboard.writeText(url).then(() => {
                    alert('Ссылка скопирована!');
                }).catch(() => {
                    prompt('Скопируйте ссылку:', url);
                });
                break;

            case 'whatsapp':
                window.open(`https://wa.me/?text=${encodeURIComponent(text + ' ' + url)}`, '_blank');
                break;

            case 'facebook':
                window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`, '_blank');
                break;

            case 'telegram':
                window.open(`https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`, '_blank');
                break;
        }

        this.closeShareMenu();
    }

    // =============================================
    // Utilities
    // =============================================
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

// =============================================
// Additional CSS for Reel Mode (injected)
// =============================================
const reelStyles = document.createElement('style');
reelStyles.textContent = `
    .timeline-reel {
        position: relative;
        height: 100%;
        overflow: hidden;
    }

    .reel-track {
        position: absolute;
        left: 50%;
        transform: translateX(-50%);
        display: flex;
        flex-direction: column;
        transition: top 0.3s ease-out;
        top: 0;
    }
    
    .reel-frame {
        flex-shrink: 0;
        min-height: 200px;
        padding: var(--space-xl);
        display: flex;
        align-items: center;
        gap: var(--space-xl);
        border-bottom: 2px solid var(--border-color);
        opacity: 0.6;
        transition: opacity var(--transition-normal);
    }
    
    .reel-frame.current {
        opacity: 1;
    }
    
    .reel-frame__year {
        font-size: 3rem;
        font-weight: 700;
        min-width: 120px;
        background: var(--gradient-primary);
        -webkit-background-clip: text;
        -webkit-text-fill-color: transparent;
        background-clip: text;
    }
    
    .reel-frame__persons {
        display: flex;
        flex-wrap: wrap;
        gap: var(--space-md);
        flex: 1;
    }
    
    .reel-person {
        display: flex;
        align-items: center;
        gap: var(--space-sm);
        padding: var(--space-sm) var(--space-md);
        background: var(--bg-glass);
        border-radius: var(--radius-md);
    }
    
    .reel-person--unborn {
        opacity: 0.4;
    }
    
    .reel-person__avatar {
        width: 40px;
        height: 40px;
        border-radius: var(--radius-full);
        display: flex;
        align-items: center;
        justify-content: center;
        font-weight: 600;
        color: white;
    }
    
    .reel-person__name {
        font-weight: 500;
    }
    
    .reel-person__age {
        font-size: 0.85rem;
        color: var(--text-muted);
    }
    
    .reel-frame__perforations {
        display: flex;
        flex-direction: column;
        gap: var(--space-sm);
    }
    
    .reel-frame__perforations span {
        width: 12px;
        height: 20px;
        background: var(--bg-glass);
        border-radius: var(--radius-sm);
    }
    
    .reel-center-indicator {
        position: absolute;
        left: 0;
        right: 0;
        top: 50%;
        height: 4px;
        background: var(--gradient-primary);
        pointer-events: none;
        opacity: 0.5;
    }
    
    @media (max-width: 768px) {
        .reel-frame {
            flex-direction: column;
            text-align: center;
            padding: var(--space-lg);
        }
        
        .reel-frame__year {
            font-size: 2rem;
        }
        
        .reel-frame__persons {
            justify-content: center;
        }
    }
`;
document.head.appendChild(reelStyles);

// =============================================
// Initialize Application
// =============================================
document.addEventListener('DOMContentLoaded', () => {
    window.app = new LifeTimeApp();
});
