/*
  Motion and interaction for the portfolio page. No libraries.

  The page works without this file: styles only hide things when <html> has the "js" class,
  the inline script in the page shows everything after a few seconds if this file never runs,
  and any error below removes the "js" class so nothing can stay hidden.
*/
(function () {
  var root = document.documentElement;
  var slice = Array.prototype.slice;

  function showEverything() {
    root.classList.remove('js');
    root.classList.add('loaded', 'ready');
  }

  try {
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var finePointer = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    var hasIO = 'IntersectionObserver' in window;

    /* 1. Opening: a short curtain with a counter, then the hero comes in. */

    var skipIntro = reduce || root.classList.contains('skip-intro');
    var fontsIn = false;
    var countDone = skipIntro;
    var begun = false;

    function begin() {
      if (begun || !fontsIn || !countDone) return;
      begun = true;
      root.classList.add('loaded');
      window.setTimeout(function () {
        root.classList.add('ready');
      }, skipIntro ? 0 : 450);
      try {
        sessionStorage.setItem('intro-seen', '1');
      } catch (e) { /* private mode: the intro just plays again next time */ }
    }

    function fontsReady() {
      fontsIn = true;
      begin();
    }
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(fontsReady, fontsReady);
    }
    window.setTimeout(fontsReady, 1500);

    if (!skipIntro) {
      var loader = document.querySelector('.loader');
      var counter = document.querySelector('[data-count]');
      var t0 = null;
      var DURATION = 1350;
      var tick = function (now) {
        if (t0 === null) t0 = now;
        var t = Math.min(1, (now - t0) / DURATION);
        var eased = 1 - Math.pow(1 - t, 3);
        if (counter) counter.textContent = String(Math.round(eased * 100));
        if (loader) loader.style.setProperty('--load', eased.toFixed(3));
        if (t < 1) {
          window.requestAnimationFrame(tick);
        } else {
          countDone = true;
          begin();
        }
      };
      window.requestAnimationFrame(tick);
    }

    /* 2. About: split the lead paragraph into words that switch on as it scrolls by. */

    var lede = document.querySelector('.about-lede');
    var scrollTimelines = window.CSS && CSS.supports && CSS.supports('animation-timeline: view()');
    if (lede && !reduce && scrollTimelines) {
      var words = lede.textContent.trim().split(/\s+/);
      lede.textContent = '';
      words.forEach(function (word, i) {
        var span = document.createElement('span');
        var from = 22 + i * (30 / words.length);
        span.className = 'lw';
        span.textContent = word;
        span.style.setProperty('--a', from.toFixed(2) + '%');
        span.style.setProperty('--b', (from + 7).toFixed(2) + '%');
        lede.appendChild(span);
        lede.appendChild(document.createTextNode(' '));
      });
    }

    /* 3. Contact: split the email address into letters so they can swing in. */

    var mail = document.querySelector('.contact-email a');
    if (mail && !reduce) {
      var address = mail.textContent;
      var letter = 0;
      var pieces = document.createDocumentFragment();
      slice.call(mail.childNodes).forEach(function (node) {
        if (node.nodeType === 3) {
          var part = document.createElement('span');
          part.className = 'part';
          node.textContent.split('').forEach(function (ch) {
            var s = document.createElement('span');
            s.className = 'ch';
            s.textContent = ch;
            s.style.setProperty('--c', String(letter));
            letter += 1;
            part.appendChild(s);
          });
          pieces.appendChild(part);
        } else {
          pieces.appendChild(node.cloneNode(true));
        }
      });
      mail.setAttribute('aria-label', address);
      mail.textContent = '';
      mail.appendChild(pieces);
    }

    /* 4. Things arrive as they are scrolled to. */

    var revealSelector = [
      '.section > h2',
      '.about-lede',
      '.about-side > *',
      '.school',
      '.sub-head',
      '.cert',
      '.bento > .card',
      '.project',
      '.contact-inner > h2',
      '.contact-email',
      '.contact-row',
      '.foot'
    ].join(',');
    var items = slice.call(document.querySelectorAll(revealSelector));

    function settle(el, delay) {
      // Once it is in, hand the element back to its normal styles so hover effects stay quick.
      window.setTimeout(function () {
        el.classList.remove('reveal', 'is-in');
        el.style.removeProperty('--d');
      }, delay + 1300);
    }

    items.forEach(function (el) {
      el.classList.add('reveal');
    });

    if (reduce || !hasIO) {
      items.forEach(function (el) {
        el.classList.add('is-in', 'seen');
        settle(el, 0);
      });
    } else {
      var revealer = new IntersectionObserver(function (entries) {
        var order = 0;
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          var delay = order * 90;
          order += 1;
          entry.target.style.setProperty('--d', delay + 'ms');
          entry.target.classList.add('is-in', 'seen');
          settle(entry.target, delay);
          revealer.unobserve(entry.target);
        });
      }, { rootMargin: '0px', threshold: 0.08 });

      items.forEach(function (el) {
        revealer.observe(el);
      });
    }

    /* 5. Soft light on cards that follows the pointer. */

    if (finePointer) {
      slice.call(document.querySelectorAll('.card, .project')).forEach(function (card) {
        card.addEventListener('pointermove', function (e) {
          var r = card.getBoundingClientRect();
          card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
          card.style.setProperty('--my', (e.clientY - r.top) + 'px');
        });
      });
    }

    if (finePointer && !reduce) {
      /* 6. Buttons lean toward the pointer. */
      slice.call(document.querySelectorAll('.btn')).forEach(function (btn) {
        btn.addEventListener('pointermove', function (e) {
          var r = btn.getBoundingClientRect();
          btn.style.setProperty('--tx', ((e.clientX - (r.left + r.width / 2)) * 0.28).toFixed(1) + 'px');
          btn.style.setProperty('--ty', ((e.clientY - (r.top + r.height / 2)) * 0.4).toFixed(1) + 'px');
        });
        btn.addEventListener('pointerleave', function () {
          btn.style.setProperty('--tx', '0px');
          btn.style.setProperty('--ty', '0px');
        });
      });

      /* 7. Hero photo, backing block and badge drift with the pointer. */
      var hero = document.querySelector('.hero');
      var visual = document.querySelector('.hero-visual');
      if (hero && visual) {
        hero.addEventListener('pointermove', function (e) {
          var r = hero.getBoundingClientRect();
          visual.style.setProperty('--px', ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
          visual.style.setProperty('--py', ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
        });
        hero.addEventListener('pointerleave', function () {
          visual.style.setProperty('--px', '0');
          visual.style.setProperty('--py', '0');
        });
      }

      /* 8. A dot that trails the pointer and grows over links and cards. */
      var dot = document.createElement('div');
      dot.className = 'cursor';
      dot.setAttribute('aria-hidden', 'true');
      document.body.appendChild(dot);
      var x = window.innerWidth / 2;
      var y = window.innerHeight / 2;
      var targetX = x;
      var targetY = y;
      var following = false;

      var follow = function () {
        x += (targetX - x) * 0.2;
        y += (targetY - y) * 0.2;
        dot.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)';
        if (Math.abs(targetX - x) + Math.abs(targetY - y) > 0.2) {
          window.requestAnimationFrame(follow);
        } else {
          following = false;
        }
      };

      window.addEventListener('pointermove', function (e) {
        targetX = e.clientX;
        targetY = e.clientY;
        dot.classList.add('is-on');
        if (!following) {
          following = true;
          window.requestAnimationFrame(follow);
        }
      }, { passive: true });

      document.addEventListener('pointerover', function (e) {
        var el = e.target instanceof Element ? e.target : null;
        var overLink = !!(el && el.closest('a, button'));
        var overCard = !!(el && el.closest('.card, .project, .pills li'));
        dot.classList.toggle('is-link', overLink);
        dot.classList.toggle('is-card', !overLink && overCard);
      });

      document.addEventListener('pointerleave', function () {
        dot.classList.remove('is-on');
      });
    }

    if (!hasIO) return;

    /* 9. Navigation bar gets a frosted background once the page has moved. */

    var bar = document.querySelector('.nav');
    var sentinel = document.querySelector('.sentinel');
    if (bar && sentinel) {
      new IntersectionObserver(function (entries) {
        bar.classList.toggle('is-scrolled', !entries[0].isIntersecting);
      }, { threshold: 0 }).observe(sentinel);
    }

    /* 10. Navigation bar marks the section being read. */

    var links = {};
    slice.call(document.querySelectorAll('.nav-links a')).forEach(function (a) {
      links[a.getAttribute('href').slice(1)] = a;
    });
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var key = entry.target.getAttribute('data-nav');
        Object.keys(links).forEach(function (id) {
          if (id === key) {
            links[id].setAttribute('aria-current', 'true');
          } else {
            links[id].removeAttribute('aria-current');
          }
        });
      });
    }, { rootMargin: '-35% 0px -60% 0px', threshold: 0 });
    slice.call(document.querySelectorAll('[data-nav]')).forEach(function (section) {
      spy.observe(section);
    });

    /* 11. The page turns navy once the projects reach the middle of the screen. */

    var projects = document.querySelector('#projects');
    if (projects) {
      new IntersectionObserver(function (entries) {
        var entry = entries[0];
        var dark = entry.isIntersecting || entry.boundingClientRect.top < 0;
        document.body.classList.toggle('is-dark', dark);
      }, { rootMargin: '0px 0px -55% 0px', threshold: 0 }).observe(projects);
    }

    /* 12. Project cards: the one being covered shrinks and dims a little. */

    var stack = document.querySelector('.stack');
    var cards = stack ? slice.call(stack.querySelectorAll('.project')) : [];
    if (cards.length > 1 && !reduce) {
      var running = false;
      var frame = function () {
        if (!running) return;
        var sticky = window.getComputedStyle(cards[0]).position === 'sticky';
        for (var i = 0; i < cards.length - 1; i += 1) {
          var p = 0;
          if (sticky) {
            var a = cards[i].getBoundingClientRect();
            var b = cards[i + 1].getBoundingClientRect();
            p = Math.max(0, Math.min(1, (a.bottom - b.top) / a.height));
          }
          cards[i].style.setProperty('--p', p.toFixed(3));
        }
        window.requestAnimationFrame(frame);
      };
      new IntersectionObserver(function (entries) {
        running = entries[0].isIntersecting;
        if (running) window.requestAnimationFrame(frame);
      }, { threshold: 0 }).observe(stack);
    }
  } catch (err) {
    showEverything();
  }
})();
