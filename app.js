(() => {
  const cfg = window.HIKARI_PROFILE || {};
  const profile = cfg.profile || {};
  const links = cfg.links || {};
  document.querySelectorAll('[data-profile]').forEach(el => {
    const value = profile[el.dataset.profile];
    if (value) el.textContent = value;
  });
  document.querySelectorAll('[data-link]').forEach(el => {
    const value = links[el.dataset.link];
    if (value) el.href = value;
  });
  const clock = document.getElementById('clock');
  const localTime = document.getElementById('localTime');
  function tick() {
    const now = new Date();
    if (clock) clock.textContent = new Intl.DateTimeFormat('en-GB',{hour:'2-digit',minute:'2-digit',second:'2-digit',timeZone:cfg.timeZone || 'Asia/Jakarta'}).format(now);
    if (localTime) localTime.textContent = new Intl.DateTimeFormat('en-GB',{hour:'2-digit',minute:'2-digit',timeZone:cfg.timeZone || 'Asia/Jakarta'}).format(now) + ' WIB';
  }
  tick(); setInterval(tick,1000);
  document.getElementById('year').textContent = new Date().getFullYear();
  const toggle = document.getElementById('menuToggle');
  const sidebar = document.getElementById('sidebar');
  toggle?.addEventListener('click',()=>sidebar.classList.toggle('open'));
  document.querySelectorAll('.nav-link').forEach(link => link.addEventListener('click',()=>{
    document.querySelectorAll('.nav-link').forEach(item=>item.classList.remove('active'));
    link.classList.add('active'); sidebar.classList.remove('open');
  }));
  const sections = [...document.querySelectorAll('main section[id]')];
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) {
        document.querySelectorAll('.nav-link').forEach(link => link.classList.toggle('active',link.getAttribute('href') === '#' + entry.target.id));
      }
    }),{rootMargin:'-25% 0px -65% 0px'});
    sections.forEach(section=>observer.observe(section));
  }
})();