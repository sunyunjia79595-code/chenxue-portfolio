const $ = (selector) => document.querySelector(selector);
const arrow = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19 19 5M5 5h14v14"/></svg>';
const pageImage = (number, thumbnail = false) => `assets/${thumbnail ? 'thumb' : 'page'}-${String(number).padStart(2, '0')}.webp`;
const contentImageSizes = '(max-width: 700px) calc(100vw - 40px), (max-width: 1000px) calc(100vw - 60px), (min-width: 1600px) 1504px, calc(100vw - 96px)';
const cardImageSizes = '(max-width: 700px) calc(100vw - 40px), (max-width: 1000px) calc((100vw - 88px) / 2), (min-width: 1600px) 738px, calc((100vw - 124px) / 2)';

// Native lazy loading may fetch several screens ahead. Activate only nearby
// artwork so unseen full-size pages do not compete with the current artwork.
const imageObserver = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (entry.isIntersecting) {
      activateImage(entry.target);
      imageObserver.unobserve(entry.target);
    }
  }
}, { rootMargin: '200px 0px' }) : null;

function activateImage(picture) {
  for (const element of picture.querySelectorAll('[data-srcset], [data-src]')) {
    for (const attr of ['srcset', 'src']) {
      if (element.dataset[attr]) {
        element.setAttribute(attr, element.dataset[attr]);
        delete element.dataset[attr];
      }
    }
  }
}

function observeImages(root) {
  root.querySelectorAll('picture[data-deferred]').forEach(picture => {
    if (imageObserver) imageObserver.observe(picture);
    else activateImage(picture);
  });
}

function portfolioImage(number, alt, sizes, priority = 'low') {
  const stem = `assets/responsive/page-${String(number).padStart(2, '0')}`;
  const deferred = priority === 'low';
  const attr = deferred ? 'data-srcset' : 'srcset';
  const placeholder = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="1800" height="1273"/%3E'.replaceAll('"', '%22');
  return `<picture${deferred ? ' data-deferred' : ''}>
    <source type="image/avif" ${attr}="${stem}-800.avif 800w, ${stem}-1200.avif 1200w, ${stem}-1800.avif 1800w" sizes="${sizes}">
    <img src="${deferred ? placeholder : pageImage(number)}" ${deferred ? `data-src="${pageImage(number)}"` : ''} ${attr}="${pageImage(number, true)} 800w, ${stem}-1200.webp 1200w, ${pageImage(number)} 1800w" sizes="${sizes}" width="1800" height="1273" alt="${alt}" loading="eager" fetchpriority="${priority}" decoding="async">
  </picture>`;
}

const directory = $('.work-menu');
const activeProject = new URLSearchParams(location.search).get('work');
for (const [key, category] of Object.entries(categories)) {
  const section = document.createElement('section');
  const heading = document.createElement('h2');
  heading.textContent = category;
  section.append(heading);
  for (const project of projects.filter(item => item.category === key)) {
    const link = document.createElement('a');
    link.href = 'project.html?work=' + project.id;
    link.textContent = project.title;
    if (project.id === activeProject) link.setAttribute('aria-current', 'page');
    section.append(link);
  }
  directory.querySelector('.work-menu-list').append(section);
}
document.addEventListener('pointerdown', event => {
  if (!directory.contains(event.target)) directory.open = false;
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && directory.open) {
    directory.open = false;
    directory.querySelector('summary').focus();
  }
});
directory.addEventListener('focusout', event => {
  if (event.relatedTarget && !directory.contains(event.relatedTarget)) directory.open = false;
});

if ($('#project-grid')) {
  const renderProjects = (filter) => {
    const visible = projects.filter(p => filter === 'all' || p.category === filter);
    imageObserver?.disconnect();
    $('#project-grid').innerHTML = visible.map((p,i) => `
      <article class="project-card">
        <a class="project-link" href="project.html?work=${p.id}" aria-label="查看${p.title}项目">
          <div class="project-image" style="background:${p.color}">
            ${portfolioImage(p.cover, p.title + '作品展示', cardImageSizes, i < 2 ? 'auto' : 'low')}
            <span class="project-view" aria-hidden="true">查看项目${arrow}</span>
          </div>
          <div class="project-meta"><div><h3>${p.title}</h3><p lang="en">${p.en}</p></div><span class="project-category">${categories[p.category]}</span></div>
        </a>
      </article>`).join('');
    observeImages($('#project-grid'));
    $('#work-count').textContent = visible.length;
    $('#filter-status').textContent = `显示${filter === 'all'?'全部':categories[filter]} ${visible.length} 个项目`;
  };
  const requestedCategory = new URLSearchParams(location.search).get('category');
  const initialFilter = Object.hasOwn(categories,requestedCategory) ? requestedCategory : 'all';
  renderProjects(initialFilter);
  document.querySelectorAll('[data-filter]').forEach(button => {
    button.setAttribute('aria-pressed',String(button.dataset.filter === initialFilter));
    button.addEventListener('click', () => {
      document.querySelectorAll('[data-filter]').forEach(other => other.setAttribute('aria-pressed',String(button === other)));
      renderProjects(button.dataset.filter);
      const url = new URL(location.href);
      if(button.dataset.filter === 'all') url.searchParams.delete('category');
      else url.searchParams.set('category',button.dataset.filter);
      history.replaceState(null,'',url);
    });
  });

}

if ($('#project-gallery')) {
  const work = new URLSearchParams(location.search).get('work');
  const projectIndex = projects.findIndex(p => p.id === work);
  if (projectIndex === -1) {
    document.title = '项目未找到 — 程雪';
    $('#project-intro').innerHTML = '<h1>这个项目没有找到。</h1><p>可以回到作品目录，继续浏览其他项目。</p><a class="text-link" href="index.html#work">浏览所有作品</a>';
  } else {
    const p = projects[projectIndex];
    document.title = `${p.fullTitle || p.title} — 程雪 Cheng Xue`;
    $('meta[name="description"]').content = p.summary;
    $('#project-category').textContent = categories[p.category];
    $('.back-link').href = `index.html?category=${p.category}#work`;
    $('.back-link').lastChild.textContent = `${categories[p.category]}作品`;
    $('#project-intro').innerHTML = `<div class="project-heading"><h1>${p.fullTitle || p.title}</h1><p class="project-english" lang="en">${p.en}</p></div><div class="project-description"><p>${p.summary}</p><div class="project-tags">${p.tags.map(tag=>`<span>${tag}</span>`).join('')}</div></div>`;
    $('#project-gallery').innerHTML = p.pages.map((n,i) => `<figure><button class="gallery-image" type="button" data-image="${i}" aria-label="放大查看：${p.title}，${p.labels[i]}，第 ${i+1} 张">${portfolioImage(n, p.title + ' — ' + p.labels[i], contentImageSizes, i === 0 ? 'high' : 'low')}<span class="enlarge-hint" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/></svg>放大查看</span></button><figcaption><span>${p.labels[i]}</span><span>${String(i+1).padStart(2,'0')} / ${String(p.pages.length).padStart(2,'0')}</span></figcaption></figure>`).join('');
    const next = projects[(projectIndex+1)%projects.length];
    $('#project-next').innerHTML = `<a href="project.html?work=${next.id}"><div><span>下一个项目</span><h2>${next.title}</h2></div>${arrow}${portfolioImage(next.cover, next.title + '预览', '(max-width: 1000px) 160px, 220px')}</a>`;
    observeImages($('#project-content'));
    const dialog = $('#lightbox');
    let imageRequest = 0;
    let currentImage = 0;
    const showImage = (index) => {
      currentImage = (index + p.pages.length) % p.pages.length;
      const n = p.pages[currentImage];
      const request = ++imageRequest;
      const image = $('#lightbox-image');
      const preview = document.querySelector(`[data-image="${currentImage}"] img`);
      const original = pageImage(n);
      // Reuse the decoded artwork while its untouched original downloads.
      if (preview?.complete && preview.naturalWidth && !preview.currentSrc.startsWith('data:')) {
        image.src = preview.currentSrc;
        const full = new Image();
        full.src = original;
        full.decode().then(() => {
          if (request === imageRequest && dialog.open) image.src = original;
        }).catch(() => {}); // Keep the working preview if the original fails.
      } else image.src = original;
      $('#lightbox-image').alt = `${p.title} — ${p.labels[currentImage]}`;
      $('#lightbox-caption').textContent = `${p.labels[currentImage]} / ${currentImage+1} of ${p.pages.length}`;
      $('#lightbox-original').href = pageImage(n);
    };
    document.querySelectorAll('[data-image]').forEach(button => button.addEventListener('click',()=>{
      showImage(Number(button.dataset.image));
      dialog.showModal();
      document.body.classList.add('image-open');
    }));
    $('.lightbox-close').addEventListener('click',()=>dialog.close());
    $('.lightbox-prev').addEventListener('click',()=>showImage(currentImage-1));
    $('.lightbox-next').addEventListener('click',()=>showImage(currentImage+1));
    if(p.pages.length === 1) {$('.lightbox-prev').hidden=true;$('.lightbox-next').hidden=true;}
    dialog.addEventListener('close',()=>{imageRequest++;document.body.classList.remove('image-open');});
    dialog.addEventListener('click',event=>{if(event.target === dialog || event.target.classList.contains('lightbox-stage'))dialog.close();});
    dialog.addEventListener('keydown',event=>{
      if(event.key === 'ArrowRight'){event.preventDefault();showImage(currentImage+1);}
      if(event.key === 'ArrowLeft'){event.preventDefault();showImage(currentImage-1);}
    });
  }
}
