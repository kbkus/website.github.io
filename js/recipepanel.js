/* Opening a recipe leaves its card where it is and slides a full-width
   drawer out underneath the card's whole row, so the card reads as a tab
   and nothing in the grid jumps around. */
(function () {
	var open = null;    /* { card, panel } */

	function columnCount(grid) {
		var tracks = getComputedStyle(grid).gridTemplateColumns;
		if (!tracks || tracks === 'none') return 1;
		return tracks.split(' ').filter(Boolean).length;
	}

	/* The drawer goes after the last card sharing this card's row, so the
	   row stays intact instead of being split by a full-width item. */
	function rowEndCard(card) {
		var grid = card.parentNode;
		var visible = [].filter.call(grid.children, function (el) {
			return el.classList && el.classList.contains('card') && !el.hidden;
		});
		var cols = columnCount(grid);
		var i = visible.indexOf(card);
		if (i === -1) return card;
		var last = Math.floor(i / cols) * cols + cols - 1;
		return visible[Math.min(last, visible.length - 1)];
	}

	/* Point the drawer's notch at the card that opened it. */
	function placeNotch(card, panel) {
		var c = card.getBoundingClientRect();
		var p = panel.getBoundingClientRect();
		panel.style.setProperty('--notch', (c.left - p.left + c.width / 2) + 'px');
	}

	function build(card) {
		var panel = document.createElement('div');
		panel.className = 'recipe-panel';

		var inner = document.createElement('div');
		inner.className = 'panel-inner';

		var img = card.querySelector('img');
		if (img) {
			var fig = document.createElement('div');
			fig.className = 'panel-photo';
			var copy = document.createElement('img');
			copy.src = img.getAttribute('src');
			copy.alt = '';
			if (img.style.objectPosition) copy.style.objectPosition = img.style.objectPosition;
			fig.appendChild(copy);
			inner.appendChild(fig);
		}

		var body = document.createElement('div');
		body.className = 'panel-body';

		var head = document.createElement('div');
		head.className = 'panel-head';

		var titles = document.createElement('div');
		var h = document.createElement('h3');
		h.textContent = card.querySelector('h3').textContent;
		titles.appendChild(h);
		var meta = card.querySelector('.meta');
		if (meta) {
			var m = document.createElement('p');
			m.className = 'meta';
			m.textContent = meta.textContent;
			titles.appendChild(m);
		}
		head.appendChild(titles);

		var close = document.createElement('button');
		close.type = 'button';
		close.className = 'panel-close';
		close.innerHTML = '<span aria-hidden="true">×</span>';
		close.setAttribute('aria-label', 'Close recipe');
		close.addEventListener('click', function () { closePanel(); });
		head.appendChild(close);

		body.appendChild(head);

		var cols = card.querySelector('.recipe-cols');
		if (cols) body.appendChild(cols.cloneNode(true));

		inner.appendChild(body);
		panel.appendChild(inner);
		return panel;
	}

	function closePanel() {
		if (!open) return;
		open.panel.remove();
		open.card.classList.remove('is-open');
		var det = open.card.querySelector('details');
		if (det) det.open = false;
		open = null;
	}

	function openFor(card) {
		var wasSame = open && open.card === card;
		closePanel();
		if (wasSame) return;

		var panel = build(card);
		var anchor = rowEndCard(card);
		anchor.parentNode.insertBefore(panel, anchor.nextSibling);
		card.classList.add('is-open');
		open = { card: card, panel: panel };
		placeNotch(card, panel);
	}

	/* The <summary> drives the drawer rather than opening the card itself. */
	[].forEach.call(document.querySelectorAll('.card details'), function (det) {
		var card = det.closest('.card');
		var summary = det.querySelector('summary');
		if (!summary) return;
		summary.addEventListener('click', function (ev) {
			ev.preventDefault();
			openFor(card);
		});
	});

	/* Anything that reflows the grid invalidates where the drawer sits. */
	function reflow() {
		if (!open) return;
		var card = open.card;
		if (card.hidden || !card.parentNode) { closePanel(); return; }
		var anchor = rowEndCard(card);
		if (anchor.nextSibling !== open.panel) {
			anchor.parentNode.insertBefore(open.panel, anchor.nextSibling);
		}
		placeNotch(card, open.panel);
	}

	window.addEventListener('resize', reflow);

	var search = document.getElementById('recipe-search');
	if (search) search.addEventListener('input', function () { closePanel(); });

	/* pinning moves cards between grids */
	document.addEventListener('click', function (ev) {
		if (ev.target.closest && ev.target.closest('.pin-btn, .tray-drop, #pin-clear')) {
			setTimeout(reflow, 0);
		}
	});

	document.addEventListener('keydown', function (ev) {
		if (ev.key === 'Escape') closePanel();
	});
})();
