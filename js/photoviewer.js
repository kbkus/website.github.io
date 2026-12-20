/* Click a photo to open it large. The sidebar offers two views: the original
   photo, and a size guide showing every print size to scale in a room. */
(function () {
	/* The staged room, in inches, so prints can be judged against furniture. */
	var WALL_W = 120;        /* 10 ft of wall */
	var WALL_H = 90;         /* floor to ceiling-ish */
	var SOFA_W = 84;         /* a standard three-seat sofa */
	var SOFA_H = 33;
	var HANG_BOTTOM = 46;    /* bottom edge of a print, above the floor */
	var GUIDE_GAP = 3;       /* spacing between prints in the size guide */

	/* Common print sizes, small to large. Dimensions are the paper, in inches,
	   landscape; they flip for portrait photos. */
	var SIZES = [
		{ long: 10, short: 8 },
		{ long: 14, short: 11 },
		{ long: 20, short: 16 },
		{ long: 24, short: 18 },
		{ long: 36, short: 24 }
	];

	var photos = [].slice.call(document.querySelectorAll('.body-main .box img'));
	if (!photos.length) return;

	var current = 0;       /* which photo */
	var guideOn = false;   /* size guide showing, or the bare photo */
	var portrait = false;

	var lb = document.createElement('div');
	lb.className = 'lightbox';
	lb.setAttribute('hidden', '');
	lb.innerHTML =
		'<button class="lb-btn lb-close" aria-label="Close">×</button>' +
		'<button class="lb-btn lb-prev" aria-label="Previous photo">‹</button>' +
		'<button class="lb-btn lb-next" aria-label="Next photo">›</button>' +
		'<div class="lb-stage">' +
			'<div class="lb-photo">' +
				'<img class="lb-img" alt="">' +
				'<span class="lb-watermark">© KACI KUS</span>' +
			'</div>' +
			'<div class="lb-wall" hidden><div class="lb-room"></div></div>' +
			'<p class="lb-caption" hidden></p>' +
		'</div>' +
		'<aside class="lb-sidebar">' +
			'<h3>Print sizes</h3>' +
			'<p class="lb-note">See the photo on its own, or every print size to scale in a room.</p>' +
			'<div class="lb-mockups"></div>' +
		'</aside>';
	document.body.appendChild(lb);

	var stage = lb.querySelector('.lb-stage');
	var stageImg = lb.querySelector('.lb-img');
	var photoWrap = lb.querySelector('.lb-photo');
	var wall = lb.querySelector('.lb-wall');
	var room = lb.querySelector('.lb-room');
	var caption = lb.querySelector('.lb-caption');
	var mockWrap = lb.querySelector('.lb-mockups');

	function dims(size) {
		return portrait ? { w: size.short, h: size.long }
		                : { w: size.long, h: size.short };
	}

	function sizeLabel(size) {
		var d = dims(size);
		return d.w + '" × ' + d.h + '"';
	}

	/* A flat sofa silhouette, drawn in inches so it scales with the prints.
	   Purely a size reference. */
	function sofaSVG() {
		return '<svg viewBox="0 0 ' + SOFA_W + ' ' + SOFA_H + '" ' +
			'preserveAspectRatio="none" aria-hidden="true">' +
			'<rect x="0" y="2" width="' + SOFA_W + '" height="19" rx="2.5" fill="#c6c0b6"/>' +
			'<rect x="7" y="5" width="23" height="14" rx="1.5" fill="#d3cdc4"/>' +
			'<rect x="31" y="5" width="22" height="14" rx="1.5" fill="#d3cdc4"/>' +
			'<rect x="54" y="5" width="23" height="14" rx="1.5" fill="#d3cdc4"/>' +
			'<rect x="3" y="17" width="78" height="11" rx="2" fill="#cdc7bd"/>' +
			'<rect x="0" y="8" width="7.5" height="20" rx="2.5" fill="#bbb4aa"/>' +
			'<rect x="76.5" y="8" width="7.5" height="20" rx="2.5" fill="#bbb4aa"/>' +
			'<rect x="6" y="28" width="3" height="4" fill="#9a9188"/>' +
			'<rect x="75" y="28" width="3" height="4" fill="#9a9188"/>' +
			'</svg>';
	}

	function frameEl(src, wIn, hIn, ppi, label) {
		var hold = document.createElement('div');
		hold.className = 'lb-hang';
		hold.style.width = (wIn * ppi) + 'px';
		hold.style.bottom = (HANG_BOTTOM * ppi) + 'px';

		var tag = document.createElement('span');
		tag.className = 'lb-hang-label';
		tag.textContent = label;
		hold.appendChild(tag);

		var frame = document.createElement('div');
		frame.className = 'lb-frame';
		frame.style.width = (wIn * ppi) + 'px';
		frame.style.height = (hIn * ppi) + 'px';

		var mat = document.createElement('div');
		mat.className = 'lb-mat';
		var img = document.createElement('img');
		img.src = src;
		img.alt = '';
		mat.appendChild(img);
		frame.appendChild(mat);
		hold.appendChild(frame);
		return hold;
	}

	/* Lay out the room: sofa on the floor, every print size hung above it,
	   bottom edges aligned and all at one scale. */
	function drawScene() {
		var box = stage.getBoundingClientRect();
		var wallW = Math.min(box.width - 80, (box.height - 90) * (WALL_W / WALL_H));
		var ppi = wallW / WALL_W;

		wall.style.width = wallW + 'px';
		wall.style.height = (WALL_H * ppi) + 'px';

		var src = photos[current].getAttribute('src');
		room.innerHTML = '';

		var hangs = SIZES.map(function (size) {
			var d = dims(size);
			return { el: frameEl(src, d.w, d.h, ppi, sizeLabel(size)), w: d.w };
		});

		var total = hangs.reduce(function (acc, h) { return acc + h.w; }, 0) +
		            GUIDE_GAP * (hangs.length - 1);
		var x = (WALL_W - total) / 2;
		hangs.forEach(function (h) {
			h.el.style.left = (x * ppi) + 'px';
			room.appendChild(h.el);
			x += h.w + GUIDE_GAP;
		});

		var sofa = document.createElement('div');
		sofa.className = 'lb-furniture';
		sofa.style.width = (SOFA_W * ppi) + 'px';
		sofa.style.height = (SOFA_H * ppi) + 'px';
		sofa.style.left = ((WALL_W - SOFA_W) / 2 * ppi) + 'px';
		sofa.innerHTML = sofaSVG();
		room.appendChild(sofa);

		caption.textContent = 'Print sizes to scale, above an 84" sofa';
	}

	function showGuide() {
		guideOn = true;
		photoWrap.setAttribute('hidden', '');
		wall.removeAttribute('hidden');
		caption.removeAttribute('hidden');
		drawScene();
		markActive();
	}

	function showPhoto() {
		guideOn = false;
		wall.setAttribute('hidden', '');
		caption.setAttribute('hidden', '');
		photoWrap.removeAttribute('hidden');
		markActive();
	}

	function markActive() {
		[].forEach.call(mockWrap.children, function (el) {
			el.classList.toggle('active', el.getAttribute('data-key') ===
				(guideOn ? 'guide' : 'photo'));
		});
	}

	function buildSidebar(src) {
		mockWrap.innerHTML = '';

		/* the original photo, uncropped and unframed */
		var plain = document.createElement('button');
		plain.className = 'mock mock-plain';
		plain.type = 'button';
		plain.setAttribute('data-key', 'photo');
		plain.innerHTML = '<span class="mock-orig"><img src="' + src + '" alt=""></span>' +
			'<span class="mock-label">Original photo</span>';
		plain.addEventListener('click', showPhoto);
		mockWrap.appendChild(plain);

		/* every size at once, staged in a room */
		var guide = document.createElement('button');
		guide.className = 'mock mock-guide';
		guide.type = 'button';
		guide.setAttribute('data-key', 'guide');
		guide.innerHTML =
			'<span class="mock-guide-art">' +
				'<span style="width:16%;height:26%"></span>' +
				'<span style="width:22%;height:36%"></span>' +
				'<span style="width:30%;height:48%"></span>' +
			'</span>' +
			'<span class="mock-label">Size guide — in a room</span>';
		guide.addEventListener('click', showGuide);
		mockWrap.appendChild(guide);

		markActive();
	}

	function show(i) {
		current = (i + photos.length) % photos.length;
		var src = photos[current].getAttribute('src');
		stageImg.src = src;

		/* Wait for the real dimensions so portrait photos get portrait frames. */
		var probe = new Image();
		probe.onload = function () {
			portrait = probe.naturalHeight > probe.naturalWidth;
			buildSidebar(src);
			if (guideOn) showGuide();
		};
		probe.src = src;
	}

	function open(i) {
		showPhoto();
		show(i);
		lb.removeAttribute('hidden');
		document.body.classList.add('lb-open');
	}

	function close() {
		lb.setAttribute('hidden', '');
		document.body.classList.remove('lb-open');
		stageImg.src = '';
		room.innerHTML = '';
		mockWrap.innerHTML = '';
	}

	photos.forEach(function (img, i) {
		img.classList.add('clickable');
		img.addEventListener('click', function () { open(i); });
	});

	lb.querySelector('.lb-close').addEventListener('click', close);
	lb.querySelector('.lb-prev').addEventListener('click', function () { show(current - 1); });
	lb.querySelector('.lb-next').addEventListener('click', function () { show(current + 1); });

	/* Clicking the backdrop closes; clicking the photo, wall or sidebar does not. */
	lb.addEventListener('click', function (ev) {
		if (ev.target === lb || ev.target === stage) close();
	});

	document.addEventListener('keydown', function (ev) {
		if (lb.hasAttribute('hidden')) return;
		if (ev.key === 'Escape') close();
		else if (ev.key === 'ArrowLeft') show(current - 1);
		else if (ev.key === 'ArrowRight') show(current + 1);
	});

	window.addEventListener('resize', function () {
		if (!lb.hasAttribute('hidden') && guideOn) drawScene();
	});
})();
