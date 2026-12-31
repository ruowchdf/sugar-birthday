(function () {
  "use strict";
  const data = window.birthdayGift;
  const el = id => document.getElementById(id);
  const song = el("birthdaySong");
  const music = el("musicBtn");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const simpleMode = () => reduce || document.documentElement.classList.contains("webview-lite") ||
    document.documentElement.classList.contains("low-power") ||
    document.documentElement.classList.contains("canvas-fallback");
  // Opening the gift starts music unless the visitor has explicitly turned it off.
  let muted = false;
  let cameraTimer = 0;

  function updateMusic() {
    const on = !song.paused;
    music.classList.toggle("is-playing", on);
    music.setAttribute("aria-pressed", String(on));
    music.setAttribute("aria-label", on ? "关闭音乐" : "开启音乐");
    music.querySelector("span").textContent = on ? "音乐开" : "音乐关";
  }
  function playSong() {
    song.play().catch(() => {
      updateMusic();
      if (!muted && song.paused) music.querySelector("span").textContent = "点此开启音乐";
    });
  }
  song.addEventListener("play", updateMusic);
  song.addEventListener("pause", updateMusic);
  music.onclick = () => {
    if (song.paused) {
      muted = false;
      playSong();
    } else {
      muted = true;
      song.pause();
    }
  };

  data.letter.forEach(text => {
    const line = document.createElement("p");
    line.textContent = text;
    el("letter").append(line);
  });
  document.querySelectorAll("[data-sign]").forEach(e => e.textContent = data.signature);
  const ending = el("ending");
  ending.setAttribute("aria-label", data.ending);
  Array.from(data.ending).forEach((glyph, i) => {
    const letter = document.createElement("span");
    letter.textContent = glyph;
    letter.setAttribute("aria-hidden", "true");
    letter.style.setProperty("--delay", (i * 95) + "ms");
    letter.style.setProperty("--x", (i - 3) * 6 + "vw");
    letter.style.setProperty("--y", (i % 2 ? -1 : 1) * (12 + i * 2) + "vh");
    ending.append(letter);
  });
  el("lastTitle").textContent = data.lastWish.title;
  el("lastText").textContent = data.lastWish.text;
  const stage = () => document.body.dataset.scene;
  function scene(id) {
    el(stage()).hidden = true;
    const destination = el(id);
    document.body.dataset.scene = id;
    document.body.classList.remove("camera-push");
    if (cameraTimer) { clearTimeout(cameraTimer); cameraTimer = 0; }
    const simple = simpleMode();
    if (!simple) {
      void document.body.offsetWidth;
      document.body.classList.add("camera-push");
      cameraTimer = setTimeout(() => { document.body.classList.remove("camera-push"); cameraTimer = 0; }, 680);
    }
    destination.hidden = false;
    destination.classList.remove("scene-entering");
    if (!reduce) {
      void destination.offsetWidth;
      destination.classList.add("scene-entering");
      destination.addEventListener("animationend", () => destination.classList.remove("scene-entering"), {once:true});
    }
    window.scrollTo(0, 0);
    el(id).tabIndex = -1;
    el(id).focus({preventScroll:true});
  }

  const gift = el("openGift");
  const box = gift.querySelector("img");
  const enter = el("beginWishes");
  gift.onclick = () => {
    if (gift.disabled) return;
    gift.disabled = true;
    if (!muted && song.paused) playSong();
    box.src = "gift.svg#open";
    gift.closest(".cover-inner").classList.add("opening");
    const giftRect = gift.getBoundingClientRect();
    window.effects.giftBurst(giftRect.left + giftRect.width * .5, giftRect.top + giftRect.height * .39);
    window.effects.confetti();
    setTimeout(() => {
      scene("birthday");
      gift.disabled = false;
      gift.closest(".cover-inner").classList.remove("opening");
    }, reduce ? 0 : simpleMode() ? 560 : 880);
  };

  const list = data.wishes;
  const sprites = ["stickers.svg","stickers-day.svg","stickers-night.svg"];
  const stars = el("wishStars");
  const pause = el("pauseWishes");
  const next = el("nextWish");
  const prev = el("prevWish");
  const trail = el("wishTimer");
  for (let n=0; n<=list.length; n++) {
    const star = document.createElement("button");
    star.type = "button";
    star.className = "star-dot";
    star.setAttribute("aria-label", n < list.length ? `回看第${n+1}个愿望：${list[n].title}` : "前往第十九个愿望");
    stars.append(star);
  }

  // Keep one cancellable frame clock; hidden tabs and pauses don't spend reading time.
  const duration = 7500;
  let index = 0, elapsed = 0, lastTick = 0, paused = false, raf = 0;
  function syncReader() {
    prev.disabled = index === 0;
    next.disabled = false;
    pause.classList.toggle("paused", paused);
    pause.querySelector("strong").textContent = paused ? "继续翻页" : "暂停翻页";
    next.firstChild.textContent = index === list.length - 1 ? "许愿 " : "下一张 ";
    trail.style.transform = "scaleX(" + (elapsed / duration) + ")";
  }
  function clock() {
    cancelAnimationFrame(raf);
    if (stage() !== "wishes" || document.hidden || paused) return;
    lastTick = performance.now();
    raf = requestAnimationFrame(tick);
  }
  function tick(now) {
    if (stage() !== "wishes" || paused || document.hidden) return;
    elapsed += Math.max(0, now - lastTick);
    lastTick = now;
    if (elapsed >= duration) {
      turn(index + 1);
      return;
    }
    trail.style.transform = "scaleX(" + (elapsed / duration) + ")";
    raf = requestAnimationFrame(tick);
  }
  function turn(n) {
    if (n < 0) return;
    cancelAnimationFrame(raf);
    if (n === list.length) {
      Array.from(stars.children).forEach((star,i) => {
        const current = i === list.length;
        star.classList.toggle("lit", i < list.length);
        star.classList.toggle("active", current);
        if (current) star.setAttribute("aria-current", "step");
        else star.removeAttribute("aria-current");
      });
      window.effects.formNineteen();
      scene("wishMoment");
      return;
    }
    if (n > list.length) return;
    const previousIndex = index;
    index = n;
    elapsed = 0;
    const item = list[n];
    const chapter = Math.floor(n / 6);
    document.body.dataset.chapter = chapter;
    el("chapter").textContent = data.chapters[chapter];
    el("wishCount").textContent = String(n+1).padStart(2,"0");
    el("wishTitle").textContent = item.title;
    el("wishText").textContent = item.text;
    const sticker = el("wishSticker");
    sticker.style.backgroundImage = 'url("' + sprites[Math.floor(item.art / 6)] + '")';
    sticker.style.backgroundPosition = (item.art % 6 * 20) + "% 50%";
    Array.from(stars.children).forEach((star,i) => {
      star.classList.toggle("lit", i < n);
      star.classList.toggle("active", i === n);
      if (i === n) star.setAttribute("aria-current", "step");
      else star.removeAttribute("aria-current");
    });
    const card = el("wishCard");
    card.style.setProperty("--flip-from", n > previousIndex ? "180deg" : "-180deg");
    card.classList.remove("wish-card-flip", "forward", "backward");
    void card.offsetWidth;
    if (!reduce) card.classList.add("wish-card-flip", n > previousIndex ? "forward" : "backward");
    syncReader();
    clock();
  }
  enter.onclick = () => {
    paused = false;
    scene("wishes");
    turn(0);
  };
  prev.onclick = () => turn(index-1);
  next.onclick = () => turn(index+1);
  stars.addEventListener("click", event => {
    const star = event.target.closest(".star-dot");
    if (!star) return;
    const n = Array.from(stars.children).indexOf(star);
    if (n === list.length) {
      window.effects.formNineteen();
      scene("wishMoment");
    }
    else turn(n);
  });
  let swipeStart = null;
  const cardArea = el("wishCard").closest(".postcard");
  cardArea.addEventListener("pointerdown", event => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    swipeStart = {x:event.clientX, y:event.clientY};
  }, {passive:true});
  cardArea.addEventListener("pointerup", event => {
    if (!swipeStart) return;
    const dx = event.clientX - swipeStart.x, dy = event.clientY - swipeStart.y;
    swipeStart = null;
    if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy) * 1.25) return;
    turn(index + (dx < 0 ? 1 : -1));
  }, {passive:true});
  cardArea.addEventListener("pointercancel", () => { swipeStart = null; }, {passive:true});
  pause.onclick = () => {
    paused = !paused;
    syncReader();
    clock();
  };
  document.addEventListener("visibilitychange", clock);
  el("review").onclick = () => {
    paused = true;
    scene("wishes");
    turn(list.length - 1);
  };

  const blow = el("blowCandles");
  const review = el("review");
  blow.onclick = () => {
    blow.disabled = review.disabled = true;
    el("lastCake").classList.add("extinguished");
    setTimeout(() => {
      scene("final");
      window.effects.fireworks();
    }, reduce ? 0 : simpleMode() ? 560 : 720);
  };

  el("replay").onclick = () => {
    window.effects.clear();
    el("lastCake").classList.remove("extinguished");
    blow.disabled = review.disabled = false;
    document.body.dataset.chapter = "0";
    box.src = "gift.svg";
    song.pause();
    song.currentTime = 0;
    scene("cover");
  };

  function makeCard() {
    const c = document.createElement("canvas");
    c.width = 900;
    c.height = 1320;
    let g = null;
    try { g = c.getContext("2d"); } catch (_) { /* Use the vector card below. */ }
    if (!g) return makeVectorCard();
    try {
    const bg = g.createLinearGradient(0,0,200,1320);
    bg.addColorStop(0,"#161637");
    bg.addColorStop(.5,"#543365");
    bg.addColorStop(1,"#161431");
    g.fillStyle = bg;
    g.fillRect(0,0,900,1320);
    g.strokeStyle = "#edd4a685";
    g.lineWidth = 2;
    g.strokeRect(29,29,842,1262);
    g.strokeRect(39,39,822,1242);
    for (let i = 0; i < 175; i++) {
      const x = 55+Math.random()*790, y = 55+Math.random()*1210;
      g.fillStyle = i%3 ? "#fff5e799" : "#f8d096";
      g.beginPath();
      g.arc(x,y,Math.random()*2.4,0,Math.PI*2);
      g.fill();
    }
    g.textAlign = "center";
    function line(y,text,font,color) {
      g.fillStyle = color;
      g.font = font;
      g.fillText(text,450,y);
    }
    line(169,"Happy Birthday","italic 49px Georgia,serif","#fedfae");
    line(295,"砂糖，19岁生日快乐","64px STKaiti,KaiTi,serif","#fff5e6");
    g.drawImage(el("lastCake").querySelector("img"),100,344,700,572);
    line(1018,"愿喜欢的事，今天有空做，","34px sans-serif","#fff8fb");
    line(1081,"明天也能接着做。","34px sans-serif","#fff8fb");
    line(1202,data.signature,"italic 46px Georgia,serif","#ffcfde");
    return c.toDataURL("image/png");
    } catch (_) {
      return makeVectorCard();
    }
  }
  function makeVectorCard() {
    const xml = value => String(value).replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&apos;"}[char]));
    const stars = [[104,118],[770,132],[177,270],[702,323],[98,514],[786,585],[163,774],[728,896],[116,1078],[790,1154],[294,102],[567,204],[343,1190]]
      .map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="${i%3===0?3:2}" fill="${i%3===0?"#f8d096":"#fff5e7"}" opacity=".78"/>`).join("");
    const signature = xml(data.signature);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="1320" viewBox="0 0 900 1320"><defs><linearGradient id="bg" x1="0" y1="0" x2=".3" y2="1"><stop stop-color="#161637"/><stop offset=".52" stop-color="#543365"/><stop offset="1" stop-color="#161431"/></linearGradient><linearGradient id="cake" x2="0" y2="1"><stop stop-color="#fff4e7"/><stop offset="1" stop-color="#eac2cc"/></linearGradient></defs><rect width="900" height="1320" fill="url(#bg)"/><rect x="29" y="29" width="842" height="1262" fill="none" stroke="#edd4a6" stroke-opacity=".65" stroke-width="2"/><rect x="39" y="39" width="822" height="1242" fill="none" stroke="#edd4a6" stroke-opacity=".3"/>${stars}<g text-anchor="middle" font-family="serif"><text x="450" y="169" fill="#fedfae" font-size="49" font-style="italic">Happy Birthday</text><text x="450" y="295" fill="#fff5e6" font-size="59">砂糖，19岁生日快乐</text><ellipse cx="450" cy="851" rx="300" ry="35" fill="#0b0a1c" opacity=".38"/><path d="M220 730 Q450 706 680 730 L654 875 Q450 904 246 875Z" fill="url(#cake)" stroke="#fff7ee" stroke-width="5"/><path d="M246 875 Q450 905 654 875 L630 982 Q450 1005 270 982Z" fill="#d8a5ba"/><path d="M270 982 Q450 1005 630 982 L612 1044 Q450 1063 288 1044Z" fill="#f4d8ce"/><path d="M220 730 Q245 700 270 730 T320 730 T370 730 T420 730 T470 730 T520 730 T570 730 T620 730 T680 730" fill="none" stroke="#fff8f2" stroke-width="17" stroke-linecap="round"/><path d="M420 725V650M480 725V650" stroke="#f7ddb0" stroke-width="9" stroke-linecap="round"/><path d="M420 642 C398 625 413 606 420 595 C429 609 442 625 420 642ZM480 642 C458 625 473 606 480 595 C489 609 502 625 480 642Z" fill="#ffd87e"/><text x="450" y="1120" fill="#fff8fb" font-size="34">愿喜欢的事，今天有空做，</text><text x="450" y="1176" fill="#fff8fb" font-size="34">明天也能接着做。</text><text x="450" y="1240" fill="#ffcfde" font-size="42" font-style="italic">${signature}</text></g></svg>`;
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  }
  const saveHint = el("saveHint");
  const downloadCard = el("downloadCard");
  el("save").onclick = () => {
    try {
      const image = makeCard();
      el("keepsake").src = image;
      downloadCard.href = image;
      const vector = image.startsWith("data:image/svg+xml");
      downloadCard.download = vector ? "砂糖-19岁生日纪念卡.svg" : "砂糖-19岁生日纪念卡.png";
      downloadCard.hidden = false;
      saveHint.textContent = vector ? "轻量纪念卡已经做好啦。手机上长按图片保存；电脑可下载 SVG。" : "纪念卡已经做好啦。手机上长按卡片图片选择保存；电脑可点下方按钮下载 PNG。";
    } catch (error) {
      saveHint.textContent = "卡片预览暂时没生成，请再点一次试试。";
      console.error("纪念卡生成失败", error);
    }
    scene("souvenir");
  };
  downloadCard.addEventListener("click", () => {
    saveHint.textContent = "已发起 PNG 保存；如果 QQ 没有弹出保存选项，长按上方卡片图片即可保存。";
  });
  el("return").onclick = () => {
    scene("final");
    window.effects.fireworks();
  };

  // A brief tactile glint gives buttons feedback without adding sound or blocking the action.
  document.addEventListener("pointerdown", event => {
    const target = event.target instanceof Element ? event.target : null;
    const button = target && target.closest("button, .simple");
    if (!button || button.matches("#openGift")) return;
    const rect = button.getBoundingClientRect();
    const glint = document.createElement("i");
    glint.className = "tap-glint";
    glint.setAttribute("aria-hidden", "true");
    glint.style.left = (event.clientX - rect.left) + "px";
    glint.style.top = (event.clientY - rect.top) + "px";
    button.append(glint);
    setTimeout(() => glint.remove(), 700);
  }, {passive:true});
  document.addEventListener("pointerdown", event => {
    if (event.pointerType !== "touch" && event.pointerType !== "pen") return;
    const target = event.target instanceof Element ? event.target : null;
    if (target && target.closest("button, a, .postcard, audio")) return;
    window.effects.ripple(event.clientX, event.clientY);
  }, {passive:true});
})();
