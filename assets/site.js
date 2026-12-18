// boobestie landing page: sticky-nav shade and the ghost name maker. Nothing is stored or sent.
(function () {
  var nav = document.getElementById('nav');
  var heroBtn = document.querySelector('.hero .btn');
  var navCta = document.querySelector('.nav-cta');
  function onScroll() {
    nav.classList.toggle('scrolled', window.scrollY > 8);
    // the top-bar button only shows once the hero's own button has scrolled away
    var past = heroBtn ? heroBtn.getBoundingClientRect().bottom < 60 : true;
    if (past !== nav.classList.contains('past')) {
      nav.classList.toggle('past', past);
      navCta.setAttribute('aria-hidden', past ? 'false' : 'true');
      navCta.tabIndex = past ? 0 : -1;
    }
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  var moods = ['sleepy', 'shy', 'chatty', 'moody', 'sunny', 'misty', 'lazy', 'tiny', 'spicy', 'quiet', 'filmy', 'chill', 'dreamy', 'giggly', 'cosy', 'curious'];
  var things = ['mochi', 'otter', 'mango', 'chai', 'noodle', 'comet', 'pickle', 'koala', 'dumpling', 'waffle', 'cactus', 'pebble', 'muffin', 'taco', 'moth', 'biscuit'];
  var colours = ['#BDE8D0', '#FFE48A', '#BFE0F5', '#FFC6D3', '#FFFFFF', '#FFD0A8'];

  var nameEl = document.getElementById('ghostName');
  var fills = document.querySelectorAll('.nc-fill');
  var button = document.getElementById('another');
  var last = nameEl.textContent, lastColour = '#FFE48A';

  function pick(list) { return list[Math.floor(Math.random() * list.length)]; }
  function newName() {
    var n;
    do { n = pick(moods) + '_' + pick(things) + (10 + Math.floor(Math.random() * 90)); } while (n === last);
    return n;
  }

  button.addEventListener('click', function () {
    var name = newName(), colour;
    do { colour = pick(colours); } while (colour === lastColour);
    last = name; lastColour = colour;
    nameEl.classList.add('swap');
    setTimeout(function () {
      nameEl.textContent = name;
      for (var i = 0; i < fills.length; i++) fills[i].setAttribute('fill', colour);
      nameEl.classList.remove('swap');
    }, 180);
  });
})();

// the 11:11 picker: shows how long until the visitor's next 11:11, in their own time zone
(function () {
  var buttons = document.querySelectorAll('.seg button');
  var out = document.getElementById('nextMatch');
  if (!buttons.length || !out) return;
  var hour = 11;

  function render() {
    var now = new Date();
    var next = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hour, 11, 0, 0);
    if (next <= now) next.setDate(next.getDate() + 1);
    var mins = Math.ceil((next - now) / 60000);
    var h = Math.floor(mins / 60), m = mins % 60;
    var wait = h ? h + ' h ' + m + ' min' : m + ' min';
    out.innerHTML = 'Your next 11:11 ' + (hour === 11 ? 'am' : 'pm') + ' is in <b>' + wait + '</b>.';
  }

  for (var i = 0; i < buttons.length; i++) {
    buttons[i].addEventListener('click', function () {
      hour = Number(this.getAttribute('data-h'));
      for (var j = 0; j < buttons.length; j++) {
        var on = buttons[j] === this;
        buttons[j].classList.toggle('on', on);
        buttons[j].setAttribute('aria-pressed', on ? 'true' : 'false');
      }
      render();
    });
  }
  render();
  setInterval(render, 30000);
})();
