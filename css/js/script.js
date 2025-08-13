// Utilities
function currentFile() {
  const path = location.pathname.split('/').pop() || 'index.html';
  return path.split('?')[0].split('#')[0].toLowerCase();
}
const $ = (sel, root=document)=>root.querySelector(sel);
const $$ = (sel, root=document)=>Array.from(root.querySelectorAll(sel));

// Nav active
function setActiveNav(){
  const keyMap = {
    'index.html':'home',
    'classes.html':'classes',
    'resources.html':'resources',
    'media.html':'media',
    'events.html':'events',
    'contact.html':'contact',
    'privacy.html':'home'
  };
  const key = keyMap[currentFile()] || 'home';
  const link = document.querySelector(`.site-nav a[data-nav="${key}"]`);
  if (link) link.classList.add('active');
}

// Year in footer
function setYear(){ const y = new Date().getFullYear(); const el=$('#year'); if(el) el.textContent=y; }

// Validation helpers
function showFieldError(input, msg){
  input.setAttribute('aria-invalid','true');
  const err = document.getElementById(`${input.id}-error`);
  if (err){ err.textContent = msg; err.classList.add('is-visible'); }
}
function clearFieldError(input){
  input.removeAttribute('aria-invalid');
  const err = document.getElementById(`${input.id}-error`);
  if (err){ err.textContent = ''; err.classList.remove('is-visible'); }
}
function isEmail(value){ return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value); }
function focusFirstError(form){ const first = form.querySelector('[aria-invalid="true"]'); if(first) first.focus(); }

// Contact form
function wireContactForm(){
  const form = $('#contact-form'); if(!form) return;
  const submitBtn = $('#contact-submit');
  const confirmation = $('#contact-confirmation');
  const message = $('#message');
  const counter = $('#msg-counter');

  if (message && counter){
    const max = parseInt(message.getAttribute('maxlength') || '1000', 10);
    const update = ()=> counter.textContent = `${message.value.length} / ${max}`;
    message.addEventListener('input', update); update();
  }

  // clear errors on input
  $$('#contact-form input, #contact-form textarea').forEach(el=>{
    el.addEventListener('input', ()=> clearFieldError(el));
  });

  form.addEventListener('submit', e=>{
    e.preventDefault();
    if ($('#company')?.value) return; // honeypot

    // clear previous
    $$('#contact-form [aria-invalid="true"]').forEach(clearFieldError);

    let ok = true;
    const name = $('#name');
    const email = $('#email');

    if (!name.value.trim()){ ok=false; showFieldError(name,'Please enter your name.'); }
    if (!email.value.trim()){ ok=false; showFieldError(email,'Please enter your email.'); }
    else if (!isEmail(email.value.trim())){ ok=false; showFieldError(email,'Please enter a valid email.'); }
    if (!message.value.trim()){ ok=false; showFieldError(message,'Please write a message.'); }

    if (!ok){ focusFirstError(form); return; }

    if (submitBtn){
      submitBtn.disabled = true;
      const original = submitBtn.textContent;
      submitBtn.textContent = 'Sending…';
      setTimeout(()=>{
        submitBtn.disabled = false;
        submitBtn.textContent = original;

        if (confirmation){
          confirmation.style.display = 'flex'; // force-show
          confirmation.classList.add('is-visible','fade-in');
          confirmation.scrollIntoView({behavior:'smooth', block:'nearest'});
        }
        form.reset();
        if (counter) counter.textContent = '0 / 1000';
      }, 500);
    }
  });
}

// Booking form
function wireBookingForm(){
  const form = $('#booking-form'); if(!form) return;
  const submitBtn = $('#booking-submit');
  const confirmBox = $('#confirmation');
  const successText = $('#bk-success-text');
  const eventSel = $('#event');
  const dateInput = $('#event-date');

  const eventDates = {
    'Monthly Zen Retreat': { start: '2025-08-15', end: '2025-08-15' },
    'Mindful Walking Workshop': { start: '2025-09-05', end: '2025-09-05' },
    'Weekend Immersion': { start: '2025-10-20', end: '2025-10-22' }
  };

  function applyDateLimits(){
    const limits = eventDates[eventSel.value];
    if (!limits){ dateInput.value=''; dateInput.disabled=true; dateInput.min=''; dateInput.max=''; return; }
    dateInput.disabled=false; dateInput.min=limits.start; dateInput.max=limits.end;
    if (limits.start === limits.end) dateInput.value = limits.start;
    else if (!dateInput.value || dateInput.value < limits.start || dateInput.value > limits.end) dateInput.value = limits.start;
  }

  eventSel.addEventListener('change', ()=>{ clearFieldError(eventSel); applyDateLimits(); });
  dateInput.addEventListener('input', ()=> clearFieldError(dateInput));
  $$('#booking-form input').forEach(el=> el.addEventListener('input', ()=> clearFieldError(el)));

  applyDateLimits();

  form.addEventListener('submit', e=>{
    e.preventDefault();
    if ($('#fax')?.value) return; // honeypot

    $$('#booking-form [aria-invalid="true"]').forEach(clearFieldError);

    let ok = true;
    const name = $('#name');
    const email = $('#email');

    if (!eventSel.value){ ok=false; showFieldError(eventSel,'Please select an event.'); }
    if (dateInput.disabled || !dateInput.value){ ok=false; showFieldError(dateInput,'Please choose a valid date.'); }
    if (!name.value.trim()){ ok=false; showFieldError(name,'Please enter your name.'); }
    if (!email.value.trim()){ ok=false; showFieldError(email,'Please enter your email.'); }
    else if (!isEmail(email.value.trim())){ ok=false; showFieldError(email,'Please enter a valid email.'); }

    if (!ok){ focusFirstError(form); return; }

    if (submitBtn){
      submitBtn.disabled = true;
      const original = submitBtn.textContent;
      submitBtn.textContent = 'Booking…';
      setTimeout(()=>{
        submitBtn.disabled = false;
        submitBtn.textContent = original;

        if (confirmBox){
          const when = dateInput.value;
          const which = eventSel.value;
          successText.innerHTML = `<strong>✅ Your booking is confirmed for “${which}” on ${when}.</strong>`;
          confirmBox.style.display = 'flex';
          confirmBox.classList.add('is-visible','fade-in');
          confirmBox.scrollIntoView({behavior:'smooth', block:'nearest'});
        }
        form.reset();
        applyDateLimits();
      }, 600);
    }
  });
}

// Lightbox (Media)
function wireLightbox(){
  const grid = $('#gallery'); if(!grid) return;
  const lb = $('#lightbox');
  const content = $('#lb-content');
  const closeBtns = $$('[data-close]', lb);
  const prevBtn = $('[data-prev]', lb);
  const nextBtn = $('[data-next]', lb);
  let items = [];
  let index = 0;
  let lastFocus = null;

  items = $$('.thumb', grid);

  function open(i){
    index = i;
    lastFocus = document.activeElement;
    render();
    lb.setAttribute('aria-hidden','false');
    lb.style.display = 'block';
    lb.classList.add('fade-in');
    // focus trap start
    $('[data-close]', lb).focus();
    document.addEventListener('keydown', onKey);
  }
  function close(){
    lb.setAttribute('aria-hidden','true');
    lb.style.display = 'none';
    content.innerHTML = '';
    document.removeEventListener('keydown', onKey);
    if (lastFocus) lastFocus.focus();
  }
  function onKey(e){
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowRight') next();
    if (e.key === 'ArrowLeft') prev();
  }
  function next(){ index = (index+1) % items.length; render(); }
  function prev(){ index = (index-1+items.length) % items.length; render(); }

  function render(){
    const el = items[index];
    const full = el.getAttribute('data-full');
    const vid = el.getAttribute('data-video');
    content.innerHTML = '';
    if (vid){
      const iframe = document.createElement('iframe');
      iframe.width = '1280'; iframe.height = '720';
      iframe.src = vid; iframe.title = 'Video player';
      iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
      iframe.allowFullscreen = true;
      content.appendChild(iframe);
    } else if (full){
      const img = document.createElement('img');
      img.src = full; img.alt = el.querySelector('img')?.alt || '';
      content.appendChild(img);
    }
  }

  // click handlers
  items.forEach((btn,i)=> btn.addEventListener('click', ()=> open(i)));
  closeBtns.forEach(b=> b.addEventListener('click', close));
  $('[data-prev]', lb).addEventListener('click', prev);
  $('[data-next]', lb).addEventListener('click', next);
  $('.lightbox-backdrop', lb).addEventListener('click', close);
}

// Boot
document.addEventListener('DOMContentLoaded', () => {
  setActiveNav();
  setYear();
  wireContactForm();
  wireBookingForm();
  wireLightbox();
});
