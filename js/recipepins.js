/* Recipe pinning: open a card wide in place, pin several across a session,
   gather them at the top, and keep a running ingredient list on the side. */
(function () {
	var STORE = 'kk-pinned-recipes';

	var grid = document.getElementById('pinned-grid');
	var heading = document.getElementById('pinned-heading');
	var bar = document.querySelector('.pin-bar');
	var jumpBtn = document.getElementById('pin-jump');
	var clearBtn = document.getElementById('pin-clear');
	var trayBtn = document.getElementById('tray-toggle');
	var tray = document.querySelector('.pin-tray');
	var trayBody = document.querySelector('.pin-tray-body');
	var trayMeta = document.querySelector('.pin-tray-meta');
	var container = document.querySelector('.container');
	if (!grid || !tray) return;

	var cards = [].slice.call(document.querySelectorAll('.card'));

	/* Pins survive a reload within the session but not a new one. */
	var pinned = [];
	try {
		pinned = JSON.parse(sessionStorage.getItem(STORE) || '[]');
	} catch (e) { pinned = []; }

	function save() {
		try { sessionStorage.setItem(STORE, JSON.stringify(pinned)); } catch (e) {}
	}

	function titleOf(card) {
		var h = card.querySelector('h3');
		return h ? h.textContent.trim() : '';
	}

	/* A placeholder holds each card's spot in its section so unpinning can
	   put it back exactly where it came from. */
	cards.forEach(function (card, i) {
		var slot = document.createComment('card-slot-' + i);
		card.parentNode.insertBefore(slot, card);
		card.kkSlot = slot;
		card.kkTitle = titleOf(card);
	});

	function isPinned(card) { return pinned.indexOf(card.kkTitle) !== -1; }

	function setPinned(card, on) {
		var i = pinned.indexOf(card.kkTitle);
		if (on && i === -1) pinned.push(card.kkTitle);
		if (!on && i !== -1) pinned.splice(i, 1);
		save();
		render();
	}

	/* Ingredients live in <ul>, steps in <ol>, so this picks up ingredients
	   only — no need for extra markup. */
	function ingredientsOf(card) {
		return [].slice.call(card.querySelectorAll('details ul li'))
			.map(function (li) { return li.textContent.trim(); })
			.filter(Boolean);
	}

	function renderTray() {
		var list = pinned.map(function (t) {
			return cards.filter(function (c) { return c.kkTitle === t; })[0];
		}).filter(Boolean);

		trayBody.innerHTML = '';
		var totalItems = 0;

		list.forEach(function (card) {
			var items = ingredientsOf(card);
			totalItems += items.length;

			var group = document.createElement('div');
			group.className = 'tray-group';

			var head = document.createElement('div');
			head.className = 'tray-group-head';

			var h = document.createElement('h4');
			h.textContent = card.kkTitle;
			head.appendChild(h);

			/* drop the whole recipe from the list without hunting for its card */
			var drop = document.createElement('button');
			drop.type = 'button';
			drop.className = 'tray-drop';
			drop.innerHTML = '<span aria-hidden="true">×</span>';
			drop.title = 'Remove ' + card.kkTitle + ' from the list';
			drop.setAttribute('aria-label', 'Remove ' + card.kkTitle + ' from the list');
			drop.addEventListener('click', function () { setPinned(card, false); });
			head.appendChild(drop);

			group.appendChild(head);

			var ul = document.createElement('ul');
			items.forEach(function (text) {
				var li = document.createElement('li');
				var label = document.createElement('label');
				var box = document.createElement('input');
				box.type = 'checkbox';
				var span = document.createElement('span');
				span.textContent = text;
				box.addEventListener('change', function () {
					label.classList.toggle('got', box.checked);
				});
				label.appendChild(box);
				label.appendChild(span);
				li.appendChild(label);
				ul.appendChild(li);
			});
			group.appendChild(ul);
			trayBody.appendChild(group);
		});

		trayMeta.textContent = list.length
			? list.length + (list.length === 1 ? ' recipe · ' : ' recipes · ') +
			  totalItems + ' ingredients'
			: '';
	}

	function render() {
		cards.forEach(function (card) {
			var on = isPinned(card);
			card.classList.toggle('pinned', on);
			var btn = card.querySelector('.pin-btn');
			if (btn) {
				btn.classList.toggle('on', on);
				btn.setAttribute('aria-pressed', on ? 'true' : 'false');
				btn.title = on ? 'Unpin this recipe' : 'Pin this recipe';
			}
		});

		/* gather pinned cards at the top, in the order they were pinned */
		pinned.forEach(function (t) {
			var card = cards.filter(function (c) { return c.kkTitle === t; })[0];
			if (card && card.parentNode !== grid) grid.appendChild(card);
		});
		cards.forEach(function (card) {
			if (!isPinned(card) && card.parentNode === grid) {
				card.kkSlot.parentNode.insertBefore(card, card.kkSlot.nextSibling);
			}
		});

		var any = pinned.length > 0;
		grid.hidden = !any;
		heading.hidden = !any;
		bar.hidden = !any;
		jumpBtn.textContent = 'Jump to pinned (' + pinned.length + ')';

		renderTray();
		if (!any) showTray(false);
		else if (tray.hidden) showTray(true);
	}

	function showTray(on) {
		tray.hidden = !on;
		container.classList.toggle('tray-open', on);
		trayBtn.setAttribute('aria-expanded', on ? 'true' : 'false');
	}

	/* pin buttons, and widening a card when its recipe opens */
	cards.forEach(function (card) {
		var btn = document.createElement('button');
		btn.type = 'button';
		btn.className = 'pin-btn';
		/* a bookmark, deliberately unlike the "+" that opens the recipe */
		btn.innerHTML = '<svg viewBox="0 0 16 20" aria-hidden="true">' +
			'<path d="M3 2.4 h10 a0.6 0.6 0 0 1 0.6 0.6 v14.6 l-5.6 -3.9 l-5.6 3.9 ' +
			'V3 a0.6 0.6 0 0 1 0.6 -0.6 z"/></svg>';
		btn.setAttribute('aria-label', 'Pin ' + card.kkTitle);
		btn.addEventListener('click', function () { setPinned(card, !isPinned(card)); });
		card.insertBefore(btn, card.firstChild);

		var det = card.querySelector('details');
		if (det) {
			det.addEventListener('toggle', function () {
				card.classList.toggle('expanded', det.open);
			});
		}
	});

	jumpBtn.addEventListener('click', function () {
		heading.scrollIntoView({ behavior: 'smooth', block: 'start' });
	});

	clearBtn.addEventListener('click', function () {
		pinned = [];
		save();
		render();
	});

	trayBtn.addEventListener('click', function () { showTray(tray.hidden); });
	tray.querySelector('.tray-close').addEventListener('click', function () { showTray(false); });

	/* Checked items are things you already have, so they are left out of the
	   copied list; a recipe whose items are all checked drops out entirely. */
	tray.querySelector('.tray-copy').addEventListener('click', function (ev) {
		var btn = ev.currentTarget;
		var lines = [];

		[].forEach.call(trayBody.querySelectorAll('.tray-group'), function (g) {
			var wanted = [].filter.call(g.querySelectorAll('li'), function (li) {
				var box = li.querySelector('input');
				return box && !box.checked;
			});
			if (!wanted.length) return;
			lines.push(g.querySelector('h4').textContent);
			wanted.forEach(function (li) {
				lines.push('  - ' + li.textContent.trim());
			});
			lines.push('');
		});

		var text = lines.join('\n').trim();

		function flash(msg) {
			btn.textContent = msg;
			setTimeout(function () { btn.textContent = 'Copy list'; }, 1400);
		}

		if (!text) { flash('Nothing left to buy'); return; }
		if (!navigator.clipboard) { flash('Copy unavailable'); return; }
		navigator.clipboard.writeText(text).then(
			function () { flash('Copied'); },
			function () { flash('Copy failed'); }
		);
	});

	render();
	showTray(pinned.length > 0);
})();
