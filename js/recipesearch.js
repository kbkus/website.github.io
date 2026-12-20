/* Filters the recipe cards as you type. Searches the title, the meta line,
   and the full ingredient and step text, which is already in the DOM inside
   each card's collapsed <details>. */
(function () {
	var input = document.getElementById('recipe-search');
	var clear = document.querySelector('.search-clear');
	var count = document.querySelector('.search-count');
	var nav = document.querySelector('.section-nav');
	if (!input) return;

	/* Cache each card's searchable text once; 130-odd cards is plenty to
	   make re-reading textContent on every keystroke noticeable. */
	var cards = [].slice.call(document.querySelectorAll('.card')).map(function (el) {
		return { el: el, text: el.textContent.toLowerCase().replace(/\s+/g, ' ') };
	});

	/* Each grid is preceded by its section heading; both hide together when
	   nothing in that section matches. */
	var sections = [].slice.call(document.querySelectorAll('.grid')).map(function (grid) {
		return { grid: grid, title: grid.previousElementSibling };
	});

	var total = cards.length;

	function apply() {
		var q = input.value.trim().toLowerCase();
		var terms = q ? q.split(/\s+/) : [];

		var shown = 0;
		cards.forEach(function (c) {
			var hit = terms.every(function (t) { return c.text.indexOf(t) !== -1; });
			c.el.hidden = !hit;
			if (hit) shown++;
		});

		sections.forEach(function (s) {
			var any = [].some.call(s.grid.children, function (el) { return !el.hidden; });
			s.grid.hidden = !any;
			if (s.title) s.title.hidden = !any;
		});

		/* the category tabs jump to headings that may now be hidden */
		if (nav) nav.hidden = terms.length > 0;
		clear.hidden = terms.length === 0;

		if (!terms.length) count.textContent = '';
		else if (shown === 0) count.textContent = 'No recipes match “' + input.value.trim() + '”';
		else count.textContent = shown + ' of ' + total + ' recipes';
	}

	input.addEventListener('input', apply);

	input.addEventListener('keydown', function (ev) {
		if (ev.key === 'Escape') { input.value = ''; apply(); }
	});

	clear.addEventListener('click', function () {
		input.value = '';
		apply();
		input.focus();
	});

	apply();
})();
