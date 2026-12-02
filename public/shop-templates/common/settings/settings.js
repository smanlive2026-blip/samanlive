// LOCATION: public/shop-templates/common/settings/settings.js - V26 - UNIFIED - FULL CODE
// WORLD CLASS SETTINGS JS - SHOP OWNER ONLY - FULL
// RULE: Settings = Server se hi aayega, Server pe hi save hoga. Is file me koi bhi browser storage use NAHI hoga.
// RULE 2: shopId SIRF URL se aayega. URL me nahi hai toh galat shop ki setting kabhi nahi kholega.
// RULE 3: DB me kabhi base64 nahi jayega, sirf Cloudinary URL jayega.
// FLOW: Load -> GET /api/common/settings/:shopId -> Save -> PUT /api/common/settings/:shopId -> Socket emit
// FLOW OPEN/CLOSE: Load -> GET /api/common/shop-toggle/:shopId/status -> Toggle -> POST /api/common/shop-toggle/:shopId/status/toggle
// FIX V25: Pehle is file me shopId + settings + timing browser storage se aate the, aur save bhi browser storage me hota tha. Ab FULL Server only hai.
// FIX V26: shopOpen settings ka hissa NAHI hai. Open/Close ka ek hi malik hai - shop-toggle, Shop Model ka isOpen hi sach hai.
// FIX V26: toggleShop() / isShopOpen() ab settings wale RAM route pe nahi, shop-toggle wale route pe jayenge.
// FIX V26: updateDelivery / updateNotification / updateTheme / updateLanguage ab alag-alag sahi API pe jayenge - Sab ek hi PUT pe nahi.
class SettingsCore {
  constructor(){
    // shopId SIRF URL se - kahi aur se NAHI
    this.shopId = new URLSearchParams(location.search).get('shopId') || '';
    this.settings = {
      // FIX V26: shopOpen YAHAN NAHI HAI - Open/Close sirf shop-toggle se aayega
      openingTime: '09:00',
      closingTime: '21:00',
      is24Hours: false,
      deliveryCharge: 20,
      freeDeliveryAbove: 199,
      deliveryRadius: 5,
      selfDelivery: true,
      notifications: { newOrder: true, orderSound: true, popup: true, vibration: true },
      theme: { color: '#0f172a', darkMode: false, banner: '' },
      language: 'en'
    };
    // Open/Close ka sach - shop-toggle se aayega, settings se kabhi nahi
    this.isOpen = true;
  }

  getToken(){
    try{ if(window.AuthCore && window.AuthCore.getToken) return window.AuthCore.getToken() || ''; }catch(e){}
    return window.USER_TOKEN || '';
  }
  // FIX V26: BuyerId pehle CartCore se, phir AuthCore se - Baaki sab file se match karega
  getUserId(){
    try{ if(window.CartCore && window.CartCore.getBuyerId){ var b = window.CartCore.getBuyerId(); if(b) return b; } }catch(e){}
    try{ if(window.AuthCore && window.AuthCore.getUserId) return window.AuthCore.getUserId() || ''; }catch(e){}
    if(window.currentUser && window.currentUser._id) return window.currentUser._id;
    return '';
  }
  getHeaders(){
    return { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + this.getToken(), 'x-buyer-id': this.getUserId() };
  }

  // Banner me base64 aaya toh usko hata do - DB me base64 kabhi nahi jayega
  sanitizeSettings(s){
    if(!s) return s;
    const out = { ...s };
    // FIX V26: shopOpen / isOpen settings ka kaam nahi hai - Koi purani file bhej de toh bhi nikaal do
    delete out.shopOpen;
    delete out.isOpen;
    if(out.theme){
      out.theme = { ...out.theme };
      const b = out.theme.banner || out.theme.bannerUrl || '';
      out.theme.banner = (typeof b === 'string' && b.startsWith('http')) ? b : '';
      if(out.theme.bannerUrl && !out.theme.banner.startsWith('http')) delete out.theme.bannerUrl;
    }
    if(out.banner){
      out.banner = (typeof out.banner === 'string' && out.banner.startsWith('http')) ? out.banner : '';
    }
    return out;
  }

  async init(){
    await this.loadSettings();
    await this.loadShopOpenStatus();
    this.initRealtime();
  }

  // FIX V26: Open/Close ka sach alag se load karo - settings se kabhi nahi
  async loadShopOpenStatus(){
    if (!this.shopId) return this.isOpen;
    try {
      let d = null;
      if (window.ApiCore) { try { d = await window.ApiCore.get(`/api/common/shop-toggle/${this.shopId}/status`); } catch (e) { d = null; } }
      if (!d) {
        const res = await fetch(`/api/common/shop-toggle/${this.shopId}/status`, { headers: this.getHeaders() }).then(r=>r.json()).catch(()=>null);
        if (res) d = res;
      }
      if (d) this.isOpen = d.isOpen !== false;
    } catch (e) {}
    return this.isOpen;
  }

  async loadSettings(){
    try{
      if(!this.shopId){
        // shopId URL me nahi hai toh galat shop ki setting kabhi nahi kholega - default hi rahega
        return this.settings;
      }

      let fetched = null;

      // 1. ApiCore se - HAMESHA Server se
      if(window.ApiCore){
        try{
          const data = await window.ApiCore.get(`/api/common/settings/${this.shopId}`);
          fetched = data.settings || data || null;
        }catch(e){ fetched = null; }
      }
      // 2. Direct fetch se - ApiCore na chale toh bhi Server se hi mangenge
      if(!fetched){
        try{
          const res = await fetch(`/api/common/settings/${this.shopId}`, { headers: this.getHeaders() }).then(r=>r.json()).catch(()=>null);
          if(res) fetched = res.settings || res;
        }catch(e){}
      }
      // 3. NO Browser storage fallback - Server se nahi mila toh default hi rahega, purani galat setting KABHI nahi aayegi
      if(fetched){
        fetched = this.sanitizeSettings(fetched);
        this.settings = { ...this.settings, ...fetched };
        // Nested objects ko merge karo - warna theme / notifications overwrite ho jayenge
        if(fetched.notifications) this.settings.notifications = { ...{ newOrder:true, orderSound:true, popup:true, vibration:true }, ...fetched.notifications };
        if(fetched.theme) this.settings.theme = { ...{ color:'#0f172a', darkMode:false, banner:'' }, ...fetched.theme };
      }
      return this.settings;
    }catch(e){ return this.settings; }
  }

  async saveSettings(newSettings){
    const cleanNew = this.sanitizeSettings(newSettings || {});
    this.settings = { ...this.settings, ...cleanNew };
    // Nested merge - theme / notifications ka purana data na ude
    if(cleanNew.notifications) this.settings.notifications = { ...(this.settings.notifications||{}), ...cleanNew.notifications };
    if(cleanNew.theme) this.settings.theme = { ...(this.settings.theme||{}), ...cleanNew.theme };
    this.settings = this.sanitizeSettings(this.settings);

    if(!this.shopId){
      if(window.Toast) Toast.show('Shop not found - URL me ?shopId=XXX hona chahiye', 'error');
      return { success: false, error: 'Shop not found' };
    }

    try{
      let saved = false;

      // 1. ApiCore se - HAMESHA Server pe
      if(window.ApiCore){
        try{ await window.ApiCore.put(`/api/common/settings/${this.shopId}`, { settings: this.settings, shopId: this.shopId }); saved = true; }catch(e){ saved = false; }
      }
      // 2. Direct fetch se - ApiCore na chale toh bhi Server pe hi save hoga
      if(!saved){
        const res = await fetch(`/api/common/settings/${this.shopId}`, { method:'PUT', headers: this.getHeaders(), body: JSON.stringify({ settings: this.settings, shopId: this.shopId }) }).then(r=>r.json()).catch(()=>null);
        if(res && (res.success || res.settings || !res.error)) saved = true;
      }
      // 3. Server pe save nahi hua toh dhokha nahi denge - browser storage me save karke "saved" nahi bolenge
      if(!saved){
        if(window.Toast) Toast.show('❌ Server me save nahi hua - dobara try karo', 'error');
        return { success: false, error: 'Server save failed' };
      }

      if(window.Toast) Toast.show('Settings saved ✅', 'success');

      if(window.SocketCore){
        try{ window.SocketCore.emit('settings-updated', { shopId: this.shopId, settings: this.settings }); }catch(e){}
      }

      return { success: true, settings: this.settings };

    }catch(e){
      if(window.Toast) Toast.show('Failed to save settings - Server error', 'error');
      return { success: false, error: e.message };
    }
  }

  // FIX V26: Open/Close settings se NAHI hoga - shop-toggle se hoga, Shop Model ka isOpen hi sach hai
  async toggleShop(isOpen){
    if (!this.shopId) {
      if (window.Toast) Toast.show('Shop not found - URL me ?shopId=XXX hona chahiye', 'error');
      return { success: false, error: 'Shop not found' };
    }
    try {
      let result = null;
      var body = { isOpen: !!isOpen, status: isOpen ? 'open' : 'closed' };
      if (window.ApiCore && window.ApiCore.post) {
        try { result = await window.ApiCore.post(`/api/common/shop-toggle/${this.shopId}/status/toggle`, body); } catch (e) { result = null; }
      }
      if (!result) {
        const res = await fetch(`/api/common/shop-toggle/${this.shopId}/status/toggle`, { method: 'POST', headers: this.getHeaders(), body: JSON.stringify(body) }).then(r=>r.json()).catch(()=>null);
        result = res;
      }
      if (result && (result.success || result.isOpen !== undefined)) {
        this.isOpen = (result.isOpen !== undefined) ? (result.isOpen !== false) : !!isOpen;
        // Dobara Server se pakka karke lo - Jhootha status kabhi nahi dikhayenge
        await this.loadShopOpenStatus();
        if (window.SocketCore) { try { window.SocketCore.emit('shop-status-changed', { shopId: this.shopId, isOpen: this.isOpen }); } catch (e) {} }
        if (window.Toast) Toast.show(this.isOpen ? 'Shop Open 🟢' : 'Shop Closed 🔴', 'success');
        return { success: true, isOpen: this.isOpen };
      }
      if (window.Toast) Toast.show('❌ Status change nahi hua - dobara try karo', 'error');
      return { success: false, error: 'Toggle failed' };
    } catch (e) {
      if (window.Toast) Toast.show('Failed to change shop status', 'error');
      return { success: false, error: e.message };
    }
  }

  // FIX V26: Busy bhi shop-toggle se hoga - settings se nahi
  async setBusy(isBusy){
    if (!this.shopId) return { success: false, error: 'Shop not found' };
    try {
      var body = { isBusy: !!isBusy, status: isBusy ? 'busy' : 'open' };
      let result = null;
      if (window.ApiCore && window.ApiCore.post) { try { result = await window.ApiCore.post(`/api/common/shop-toggle/${this.shopId}/status/busy`, body); } catch (e) { result = null; } }
      if (!result) {
        const res = await fetch(`/api/common/shop-toggle/${this.shopId}/status/busy`, { method: 'POST', headers: this.getHeaders(), body: JSON.stringify(body) }).then(r=>r.json()).catch(()=>null);
        result = res;
      }
      await this.loadShopOpenStatus();
      return result || { success: true };
    } catch (e) { return { success: false, error: e.message }; }
  }

  // FIX V26: Delivery alag API pe jayega - PUT /:shopId/delivery - Generic PUT pe nahi, warna dusri setting ud jati thi
  async updateDeliverySettings(deliverySettings){
    deliverySettings = deliverySettings || {};
    this.settings = { ...this.settings, ...deliverySettings };
    if (!this.shopId) return { success: false, error: 'Shop not found' };
    try {
      let saved = false;
      if (window.ApiCore && window.ApiCore.put) { try { await window.ApiCore.put(`/api/common/settings/${this.shopId}/delivery`, deliverySettings); saved = true; } catch (e) { saved = false; } }
      if (!saved) {
        const res = await fetch(`/api/common/settings/${this.shopId}/delivery`, { method: 'PUT', headers: this.getHeaders(), body: JSON.stringify(deliverySettings) }).then(r=>r.json()).catch(()=>null);
        if (res && (res.success || res.settings || !res.error)) saved = true;
      }
      if (!saved) { if (window.Toast) Toast.show('❌ Delivery settings save nahi hui', 'error'); return { success: false }; }
      if (window.Toast) Toast.show('Delivery settings saved ✅', 'success');
      return { success: true, settings: this.settings };
    } catch (e) { return { success: false, error: e.message }; }
  }

  // FIX V26: Notification alag API pe jayega - PUT /:shopId/notifications
  async updateNotificationSettings(notificationSettings){
    const current = this.settings.notifications || {};
    const merged = { ...current, ...(notificationSettings || {}) };
    this.settings.notifications = merged;
    if (!this.shopId) return { success: false, error: 'Shop not found' };
    try {
      let saved = false;
      if (window.ApiCore && window.ApiCore.put) { try { await window.ApiCore.put(`/api/common/settings/${this.shopId}/notifications`, merged); saved = true; } catch (e) { saved = false; } }
      if (!saved) {
        const res = await fetch(`/api/common/settings/${this.shopId}/notifications`, { method: 'PUT', headers: this.getHeaders(), body: JSON.stringify(merged) }).then(r=>r.json()).catch(()=>null);
        if (res && (res.success || res.settings || !res.error)) saved = true;
      }
      if (!saved) { if (window.Toast) Toast.show('❌ Notification settings save nahi hui', 'error'); return { success: false }; }
      if (window.Toast) Toast.show('Notification settings saved ✅', 'success');
      return { success: true, settings: this.settings };
    } catch (e) { return { success: false, error: e.message }; }
  }

  // FIX V26: Theme alag API pe jayega - PUT /:shopId/theme
  async updateTheme(themeSettings){
    const current = this.settings.theme || {};
    const merged = { ...current, ...(themeSettings || {}) };
    // Banner me base64 aaya toh hata do
    if(merged.banner && typeof merged.banner === 'string' && !merged.banner.startsWith('http')) merged.banner = '';
    this.settings.theme = merged;
    if (!this.shopId) return { success: false, error: 'Shop not found' };
    try {
      let saved = false;
      if (window.ApiCore && window.ApiCore.put) { try { await window.ApiCore.put(`/api/common/settings/${this.shopId}/theme`, merged); saved = true; } catch (e) { saved = false; } }
      if (!saved) {
        const res = await fetch(`/api/common/settings/${this.shopId}/theme`, { method: 'PUT', headers: this.getHeaders(), body: JSON.stringify(merged) }).then(r=>r.json()).catch(()=>null);
        if (res && (res.success || res.settings || !res.error)) saved = true;
      }
      if (!saved) { if (window.Toast) Toast.show('❌ Theme save nahi hua', 'error'); return { success: false }; }
      if (window.Toast) Toast.show('Theme saved ✅', 'success');
      return { success: true, settings: this.settings };
    } catch (e) { return { success: false, error: e.message }; }
  }

  // FIX V26: Language alag API pe jayega - PUT /:shopId/language
  async updateLanguage(lang){
    this.settings.language = lang;
    if (!this.shopId) return { success: false, error: 'Shop not found' };
    try {
      let saved = false;
      var body = { language: lang };
      if (window.ApiCore && window.ApiCore.put) { try { await window.ApiCore.put(`/api/common/settings/${this.shopId}/language`, body); saved = true; } catch (e) { saved = false; } }
      if (!saved) {
        const res = await fetch(`/api/common/settings/${this.shopId}/language`, { method: 'PUT', headers: this.getHeaders(), body: JSON.stringify(body) }).then(r=>r.json()).catch(()=>null);
        if (res && (res.success || res.settings || !res.error)) saved = true;
      }
      if (!saved) { if (window.Toast) Toast.show('❌ Language save nahi hui', 'error'); return { success: false }; }
      if (window.Toast) Toast.show('Language saved ✅', 'success');
      return { success: true, settings: this.settings };
    } catch (e) { return { success: false, error: e.message }; }
  }

  getSettings(){
    return this.settings;
  }

  // FIX V26: Shop khuli hai ya band - settings se nahi, shop-toggle ke isOpen se
  isShopOpen(){
    return this.isOpen !== false;
  }
  // Purana naam bhi chalega
  getShopOpenStatus(){
    return this.isOpen !== false;
  }

  initRealtime(){
    if(window.SocketCore){
      try{
        window.SocketCore.on('settings-updated', (data)=>{
          if(data && data.shopId === this.shopId){
            const incoming = this.sanitizeSettings(data.settings || {});
            this.settings = { ...this.settings, ...incoming };
            if(incoming.notifications) this.settings.notifications = { ...(this.settings.notifications||{}), ...incoming.notifications };
            if(incoming.theme) this.settings.theme = { ...(this.settings.theme||{}), ...incoming.theme };
          }
        });
        // Open/Close kahi aur se badle toh yahan bhi badle - Ek hi sach rahega
        window.SocketCore.on('shop-status-changed', (d) => {
          if (d && String(d.shopId) === String(this.shopId)) {
            this.isOpen = d.isOpen !== false;
          }
        });
      }catch(e){}
    }
  }
}

window.SettingsCoreInstance = new SettingsCore();
document.addEventListener('DOMContentLoaded', ()=> window.SettingsCoreInstance.init());