export class UI {
  constructor() {
    this.hpFill = document.getElementById('hpFill');
    this.spFill = document.getElementById('spFill');
    this.bossBar = document.getElementById('bossBar');
    this.bossFill = document.getElementById('bossFill');
    this.bossName = document.getElementById('bossName');
    this.reticle = document.getElementById('reticle');
    this.lorePopup = document.getElementById('lorePopup');
    this.loreTitle = document.getElementById('loreTitle');
    this.loreDesc = document.getElementById('loreDesc');
    this.centerMsg = document.getElementById('centerMsg');
    this.intro = document.getElementById('intro');

    this._loreTimer = null;
    this._msgTimer = null;
  }

  updateVitals(player) {
    this.hpFill.style.transform = `scaleX(${Math.max(0, player.hp / player.maxHp)})`;
    this.spFill.style.transform = `scaleX(${Math.max(0, player.stamina / player.maxStamina)})`;
  }

  updateBoss(boss, visible) {
    if (visible && boss.hp > 0) {
      this.bossBar.classList.remove('hidden');
      this.bossName.textContent = boss.name.toUpperCase();
      this.bossFill.style.transform = `scaleX(${Math.max(0, boss.hp / boss.maxHp)})`;
    } else {
      this.bossBar.classList.add('hidden');
    }
  }

  setReticle(visible) {
    this.reticle.classList.toggle('hidden', !visible);
  }

  showLore(title, desc, duration = 5000) {
    this.loreTitle.textContent = title;
    this.loreDesc.textContent = desc;
    this.lorePopup.classList.remove('hidden');
    if (this._loreTimer) clearTimeout(this._loreTimer);
    this._loreTimer = setTimeout(() => this.lorePopup.classList.add('hidden'), duration);
  }

  showCenterMessage(text, kind = '', duration = 3000) {
    this.centerMsg.textContent = text;
    this.centerMsg.className = kind;
    this.centerMsg.classList.remove('hidden');
    if (this._msgTimer) clearTimeout(this._msgTimer);
    this._msgTimer = setTimeout(() => this.centerMsg.classList.add('hidden'), duration);
  }

  hideIntro() {
    this.intro.classList.add('hidden');
  }
}
