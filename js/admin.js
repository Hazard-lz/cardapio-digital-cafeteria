/**
 * admin.js - Controlador do Painel Administrativo e Gerador de QR Code
 * Cafeteria Supermercados Mendonça
 */

const Admin = {
  activeTab: 'pane-products',
  searchQuery: '',
  categoryFilter: 'all',
  statusFilter: 'all',

  init() {
    this.checkAuthentication();
    this.setupEventListeners();
  },

  // ==================== AUTENTICAÇÃO POR USUÁRIO E SENHA ====================
  checkAuthentication() {
    const isAuth = sessionStorage.getItem('mendonca_admin_auth') === 'true';
    const authScreen = document.getElementById('auth-screen');
    const adminWrapper = document.getElementById('admin-main-wrapper');

    if (isAuth) {
      if (authScreen) authScreen.style.display = 'none';
      if (adminWrapper) adminWrapper.style.display = 'flex';
      this.loadDashboard();
    } else {
      if (authScreen) authScreen.style.display = 'flex';
      if (adminWrapper) adminWrapper.style.display = 'none';
      const userField = document.getElementById('login-username');
      const passField = document.getElementById('login-password');
      if (userField) userField.value = '';
      if (passField) passField.value = '';
      const errorMsg = document.getElementById('auth-error-msg');
      if (errorMsg) errorMsg.textContent = '';
    }
  },

  handleLogin(e) {
    if (e) e.preventDefault();
    const userField = document.getElementById('login-username');
    const passField = document.getElementById('login-password');
    const errorMsg = document.getElementById('auth-error-msg');

    const username = userField ? userField.value.trim() : '';
    const password = passField ? passField.value : '';

    if (!username || !password) {
      if (errorMsg) errorMsg.textContent = 'Por favor, preencha o usuário e a senha.';
      return;
    }

    const isValid = MendoncaDB.verifyAdminLogin(username, password);
    if (isValid) {
      if (errorMsg) errorMsg.textContent = '';
      sessionStorage.setItem('mendonca_admin_auth', 'true');
      this.checkAuthentication();
    } else {
      if (errorMsg) errorMsg.textContent = 'Usuário ou senha incorretos. Tente novamente.';
      if (passField) {
        passField.value = '';
        passField.focus();
      }
    }
  },

  togglePasswordVisibility(inputId, btn) {
    const input = document.getElementById(inputId);
    if (!input) return;

    const isPassword = input.type === 'password';
    input.type = isPassword ? 'text' : 'password';

    if (btn) {
      btn.innerHTML = isPassword ? `
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path><line x1="1" y1="1" x2="23" y2="23"></line></svg>
      ` : `
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>
      `;
    }
  },

  logout() {
    sessionStorage.removeItem('mendonca_admin_auth');
    this.closeMobileSidebar();
    this.checkAuthentication();
  },

  // ==================== RESPONSIVIDADE & SIDEBAR MOBILE ====================
  toggleMobileSidebar() {
    const sidebar = document.getElementById('admin-sidebar');
    const backdrop = document.getElementById('admin-sidebar-backdrop');
    if (sidebar) sidebar.classList.toggle('mobile-open');
    if (backdrop) backdrop.classList.toggle('active');
  },

  closeMobileSidebar() {
    const sidebar = document.getElementById('admin-sidebar');
    const backdrop = document.getElementById('admin-sidebar-backdrop');
    if (sidebar) sidebar.classList.remove('mobile-open');
    if (backdrop) backdrop.classList.remove('active');
  },

  // ==================== DASHBOARD & TABS ====================
  loadDashboard() {
    this.updateStats();
    this.populateCategorySelects();
    this.renderProductsTable();
    this.renderQuickPricesTable();
    this.renderOffersTable();
    this.setupQRGenerator();
    this.loadSettingsForm();
  },

  switchTab(tabId) {
    this.activeTab = tabId;
    this.closeMobileSidebar();

    // Atualiza links da sidebar
    document.querySelectorAll('.admin-nav-item').forEach(item => {
      item.classList.toggle('active', item.getAttribute('data-tab') === tabId);
    });

    // Atualiza panes
    document.querySelectorAll('.admin-tab-pane').forEach(pane => {
      pane.classList.toggle('active', pane.id === tabId);
    });

    // Título do cabeçalho
    const titles = {
      'pane-products': 'Gestão de Produtos',
      'pane-quick-prices': 'Alteração Rápida de Preços',
      'pane-offers': 'Ofertas & Destaques',
      'pane-qr': 'Gerador de QR Code Mesas',
      'pane-settings': 'Configurações da Loja & Backup'
    };
    const titleElem = document.getElementById('admin-header-title');
    if (titleElem && titles[tabId]) {
      titleElem.textContent = titles[tabId];
    }

    if (tabId === 'pane-qr') {
      this.renderTablePlaques();
    }
  },

  updateStats() {
    const products = MendoncaDB.getProducts();
    const total = products.length;
    const active = products.filter(p => p.status === 'disponivel').length;
    const out = products.filter(p => p.status === 'esgotado').length;
    const offers = products.filter(p => p.isOffer).length;

    document.getElementById('stat-total-products').textContent = total;
    document.getElementById('stat-active-products').textContent = active;
    document.getElementById('stat-out-products').textContent = out;
    document.getElementById('stat-offer-products').textContent = offers;
  },

  populateCategorySelects() {
    const categories = MendoncaDB.getCategories().filter(c => c.id !== 'todos' && c.id !== 'ofertas');
    
    // Select de filtro na toolbar
    const filterSelect = document.getElementById('admin-category-filter');
    if (filterSelect) {
      filterSelect.innerHTML = '<option value="all">Todas as Categorias</option>' +
        categories.map(c => `<option value="${c.id}">${c.name}</option>`).join('');
    }

    // Select no formulário de produto
    const formSelect = document.getElementById('form-category');
    if (formSelect) {
      formSelect.innerHTML = categories.map(c => `<option value="${c.id}">${c.name}</option>`).join('');
    }
  },

  // ==================== TABELA DE PRODUTOS ====================
  renderProductsTable() {
    const tbody = document.getElementById('admin-products-table-body');
    if (!tbody) return;

    let products = MendoncaDB.getProducts();
    const categories = MendoncaDB.getCategories();

    // Filtros
    if (this.categoryFilter !== 'all') {
      products = products.filter(p => p.category === this.categoryFilter);
    }
    if (this.statusFilter !== 'all') {
      products = products.filter(p => p.status === this.statusFilter);
    }
    if (this.searchQuery.trim() !== '') {
      const q = this.searchQuery.toLowerCase().trim();
      products = products.filter(p =>
        p.name.toLowerCase().includes(q) ||
        (p.description && p.description.toLowerCase().includes(q))
      );
    }

    if (products.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" style="text-align: center; padding: 24px; color: var(--admin-text-muted);">Nenhum produto encontrado.</td></tr>`;
      return;
    }

    tbody.innerHTML = products.map(prod => {
      const catObj = categories.find(c => c.id === prod.category);
      const catName = catObj ? catObj.name : prod.category;
      const isPromo = prod.promoPrice && prod.promoPrice > 0;

      return `
        <tr>
          <td>
            <div class="table-product-cell">
              <img src="${prod.image || 'assets/logo.png'}" class="table-thumb" alt="${prod.name}" onerror="this.src='assets/logo.png'">
              <div>
                <strong style="color: var(--admin-dark); display: block;">${prod.name}</strong>
                <span style="font-size: 0.75rem; color: var(--admin-text-muted);">${prod.prepTime || 'Pronto'}</span>
              </div>
            </div>
          </td>
          <td>${catName}</td>
          <td><strong>${MendoncaDB.formatCurrency(prod.price)}</strong></td>
          <td>${isPromo ? `<span style="color: var(--admin-primary); font-weight: 700;">${MendoncaDB.formatCurrency(prod.promoPrice)}</span>` : '<span style="color: #cbd5e1;">-</span>'}</td>
          <td>
            <select onchange="Admin.handleStatusChange('${prod.id}', this.value)" class="form-control" style="padding: 4px 8px; font-size: 0.8rem; font-weight: 700;">
              <option value="disponivel" ${prod.status === 'disponivel' ? 'selected' : ''}>✅ Disponível</option>
              <option value="esgotado" ${prod.status === 'esgotado' ? 'selected' : ''}>❌ Esgotado</option>
              <option value="sazonal" ${prod.status === 'sazonal' ? 'selected' : ''}>📅 Sazonal</option>
            </select>
          </td>
          <td>
            <input type="checkbox" ${prod.isOffer ? 'checked' : ''} onchange="Admin.handleOfferToggle('${prod.id}', this.checked)" style="width: 18px; height: 18px; cursor: pointer; accent-color: var(--admin-primary);">
          </td>
          <td>
            <div class="action-btns" style="justify-content: flex-end;">
              <button class="btn-action-icon" title="Editar Produto" onclick="Admin.openEditProductModal('${prod.id}')">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
              </button>
              <button class="btn-action-icon delete" title="Excluir Produto" onclick="Admin.deleteProduct('${prod.id}')">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
              </button>
            </div>
          </td>
        </tr>
      `;
    }).join('');
  },

  handleStatusChange(id, newStatus) {
    MendoncaDB.toggleProductStatus(id, newStatus);
    this.updateStats();
  },

  handleOfferToggle(id, isChecked) {
    MendoncaDB.toggleProductOffer(id, isChecked);
    this.updateStats();
    this.renderOffersTable();
  },

  // ==================== ALTERAÇÃO RÁPIDA DE PREÇOS ====================
  renderQuickPricesTable() {
    const tbody = document.getElementById('admin-quick-prices-body');
    if (!tbody) return;

    const products = MendoncaDB.getProducts();
    const categories = MendoncaDB.getCategories();

    tbody.innerHTML = products.map(prod => {
      const catObj = categories.find(c => c.id === prod.category);
      const catName = catObj ? catObj.name : prod.category;

      return `
        <tr data-id="${prod.id}">
          <td>
            <div class="table-product-cell">
              <img src="${prod.image || 'assets/logo.png'}" class="table-thumb" alt="${prod.name}">
              <div>
                <strong>${prod.name}</strong>
              </div>
            </div>
          </td>
          <td>${catName}</td>
          <td>
            <input type="number" step="0.01" class="quick-input-price input-price-regular" value="${prod.price.toFixed(2)}">
          </td>
          <td>
            <input type="number" step="0.01" class="quick-input-price input-price-promo" value="${prod.promoPrice ? prod.promoPrice.toFixed(2) : ''}" placeholder="Opcional">
          </td>
          <td>
            <select class="form-control select-quick-status" style="padding: 4px 8px; font-size: 0.8rem;">
              <option value="disponivel" ${prod.status === 'disponivel' ? 'selected' : ''}>Disponível</option>
              <option value="esgotado" ${prod.status === 'esgotado' ? 'selected' : ''}>Esgotado</option>
              <option value="sazonal" ${prod.status === 'sazonal' ? 'selected' : ''}>Sazonal</option>
            </select>
          </td>
          <td>
            <button class="btn-primary" style="padding: 6px 12px; font-size: 0.8rem;" onclick="Admin.saveSingleQuickPrice('${prod.id}', this)">
              Salvar
            </button>
          </td>
        </tr>
      `;
    }).join('');
  },

  saveSingleQuickPrice(id, btnElem) {
    const tr = btnElem.closest('tr');
    const regularVal = tr.querySelector('.input-price-regular').value;
    const promoVal = tr.querySelector('.input-price-promo').value;
    const statusVal = tr.querySelector('.select-quick-status').value;

    MendoncaDB.quickUpdatePrice(id, regularVal, promoVal);
    MendoncaDB.toggleProductStatus(id, statusVal);

    btnElem.textContent = '✅ Salvo!';
    setTimeout(() => { btnElem.textContent = 'Salvar'; }, 1500);

    this.updateStats();
    this.renderProductsTable();
  },

  saveQuickPrices() {
    const rows = document.querySelectorAll('#admin-quick-prices-body tr');
    rows.forEach(tr => {
      const id = tr.getAttribute('data-id');
      const regularVal = tr.querySelector('.input-price-regular').value;
      const promoVal = tr.querySelector('.input-price-promo').value;
      const statusVal = tr.querySelector('.select-quick-status').value;

      MendoncaDB.quickUpdatePrice(id, regularVal, promoVal);
      MendoncaDB.toggleProductStatus(id, statusVal);
    });

    alert('Todos os preços e status foram atualizados com sucesso!');
    this.updateStats();
    this.renderProductsTable();
  },

  // ==================== OFERTAS DO DIA ====================
  renderOffersTable() {
    const tbody = document.getElementById('admin-offers-table-body');
    if (!tbody) return;

    const products = MendoncaDB.getProducts();

    tbody.innerHTML = products.map(prod => `
      <tr>
        <td>
          <div class="table-product-cell">
            <img src="${prod.image || 'assets/logo.png'}" class="table-thumb" alt="${prod.name}">
            <strong>${prod.name}</strong>
          </div>
        </td>
        <td>${MendoncaDB.formatCurrency(prod.price)}</td>
        <td>
          ${prod.promoPrice ? `<strong style="color: var(--admin-primary);">${MendoncaDB.formatCurrency(prod.promoPrice)}</strong>` : '<span style="color: #94a3b8;">Sem promo</span>'}
        </td>
        <td>
          <label style="display: flex; align-items: center; gap: 8px; cursor: pointer;">
            <input type="checkbox" ${prod.isOffer ? 'checked' : ''} onchange="Admin.handleOfferToggle('${prod.id}', this.checked)" style="width: 20px; height: 20px; accent-color: var(--admin-primary);">
            <span style="font-weight: 700; color: ${prod.isOffer ? 'var(--admin-primary)' : 'var(--admin-text-muted)'};">
              ${prod.isOffer ? '🔥 Destaque Ativo' : 'Inativo'}
            </span>
          </label>
        </td>
      </tr>
    `).join('');
  },

  // ==================== GERADOR DE QR CODE MESAS ====================
  setupQRGenerator() {
    const baseInput = document.getElementById('qr-base-url-input');
    if (baseInput) {
      const currentUrl = window.location.href;
      if (currentUrl.includes('localhost') || currentUrl.startsWith('file:')) {
        baseInput.value = 'http://192.168.0.58:8080/index.html';
      } else {
        const baseUrl = currentUrl.substring(0, currentUrl.lastIndexOf('/') + 1) + 'index.html';
        baseInput.value = baseUrl;
      }
    }
  },

  setQuickBaseUrl(url) {
    const baseInput = document.getElementById('qr-base-url-input');
    if (baseInput) {
      baseInput.value = url;
      this.renderTablePlaques();
    }
  },

  renderTablePlaques() {
    const container = document.getElementById('table-plaques-grid');
    const countInput = document.getElementById('qr-table-count-input');
    const baseInput = document.getElementById('qr-base-url-input');
    if (!container || !countInput || !baseInput) return;

    const count = parseInt(countInput.value) || 12;
    const baseUrl = baseInput.value;
    const settings = MendoncaDB.getSettings();

    container.innerHTML = '';

    for (let i = 1; i <= count; i++) {
      const tableNum = String(i).padStart(2, '0');
      const tableUrl = `${baseUrl}?mesa=${tableNum}`;

      const card = document.createElement('div');
      card.className = 'table-plaque-card';
      card.innerHTML = `
        <img src="assets/logo.png" class="plaque-header-logo" alt="Supermercados SM Mendonça">
        <h3 class="plaque-title">CAFETERIA MENDONÇA</h3>
        <p class="plaque-subtitle">${settings.unitName || 'Loja Planejada'}</p>
        
        <div class="plaque-table-number">MESA ${tableNum}</div>

        <div class="plaque-qr-wrap" id="plaque-qr-${tableNum}"></div>

        <div class="plaque-instructions">
          Aponte a câmera do seu celular para abrir o Cardápio Digital
        </div>

        <div class="plaque-wifi-box">
          📶 Wi-Fi: <strong>${settings.wifiSSID}</strong> | Senha: <strong>${settings.wifiPass}</strong>
        </div>
      `;

      container.appendChild(card);

      // Renderiza o QR Code autônomo
      const qrWrap = card.querySelector(`#plaque-qr-${tableNum}`);
      if (qrWrap && typeof QRCode !== 'undefined') {
        new QRCode(qrWrap, {
          text: tableUrl,
          width: 160,
          height: 160,
          colorDark: '#1E2024',
          colorLight: '#FFFFFF'
        });
      }
    }
  },

  // ==================== FORMULÁRIO PRODUTO (CRUD) ====================
  openAddProductModal() {
    document.getElementById('product-crud-form').reset();
    document.getElementById('form-product-id').value = '';
    document.getElementById('product-form-modal-title').textContent = 'Cadastrar Novo Produto';
    document.getElementById('form-image-preview').src = 'assets/logo.png';
    document.getElementById('product-form-modal').classList.add('active');
    document.body.classList.add('modal-open');
  },

  openEditProductModal(id) {
    const prod = MendoncaDB.getProductById(id);
    if (!prod) return;

    document.getElementById('form-product-id').value = prod.id;
    document.getElementById('product-form-modal-title').textContent = 'Editar Produto';
    document.getElementById('form-name').value = prod.name;
    document.getElementById('form-category').value = prod.category;
    document.getElementById('form-preptime').value = prod.prepTime || '';
    document.getElementById('form-price').value = prod.price;
    document.getElementById('form-promo-price').value = prod.promoPrice || '';
    document.getElementById('form-status').value = prod.status;
    document.getElementById('form-is-offer').checked = Boolean(prod.isOffer);
    document.getElementById('form-image-url').value = prod.image || '';
    document.getElementById('form-image-preview').src = prod.image || 'assets/logo.png';
    document.getElementById('form-description').value = prod.description || '';
    document.getElementById('form-ingredients').value = prod.ingredients || '';
    document.getElementById('form-allergens').value = Array.isArray(prod.allergens) ? prod.allergens.join(', ') : (prod.allergens || '');
    document.getElementById('form-badges').value = Array.isArray(prod.badges) ? prod.badges.join(', ') : (prod.badges || '');

    document.getElementById('product-form-modal').classList.add('active');
    document.body.classList.add('modal-open');
  },

  handleImageUpload(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      const base64 = e.target.result;
      document.getElementById('form-image-url').value = base64;
      document.getElementById('form-image-preview').src = base64;
    };
    reader.readAsDataURL(file);
  },

  handleProductFormSubmit(e) {
    e.preventDefault();
    const id = document.getElementById('form-product-id').value;
    const name = document.getElementById('form-name').value;
    const category = document.getElementById('form-category').value;
    const prepTime = document.getElementById('form-preptime').value;
    const price = document.getElementById('form-price').value;
    const promoPrice = document.getElementById('form-promo-price').value;
    const status = document.getElementById('form-status').value;
    const isOffer = document.getElementById('form-is-offer').checked;
    const image = document.getElementById('form-image-url').value || 'assets/logo.png';
    const description = document.getElementById('form-description').value;
    const ingredients = document.getElementById('form-ingredients').value;
    const allergens = document.getElementById('form-allergens').value;
    const badges = document.getElementById('form-badges').value;

    const productData = {
      name, category, prepTime, price, promoPrice, status, isOffer, image, description, ingredients, allergens, badges
    };

    if (id) {
      MendoncaDB.updateProduct(id, productData);
    } else {
      MendoncaDB.addProduct(productData);
    }

    this.closeModal();
    this.updateStats();
    this.renderProductsTable();
    this.renderQuickPricesTable();
    this.renderOffersTable();
  },

  deleteProduct(id) {
    const prod = MendoncaDB.getProductById(id);
    if (!prod) return;

    if (confirm(`Tem certeza que deseja excluir o produto "${prod.name}" do cardápio?`)) {
      MendoncaDB.deleteProduct(id);
      this.updateStats();
      this.renderProductsTable();
      this.renderQuickPricesTable();
      this.renderOffersTable();
    }
  },

  closeModal() {
    document.querySelectorAll('.modal-backdrop').forEach(m => m.classList.remove('active'));
    document.body.classList.remove('modal-open');
  },

  // ==================== CONFIGURAÇÕES & BACKUP ====================
  loadSettingsForm() {
    const s = MendoncaDB.getSettings();
    if (!s) return;

    const unitField = document.getElementById('set-unit-name');
    const phoneField = document.getElementById('set-phone');
    const addrField = document.getElementById('set-address');
    const openField = document.getElementById('set-opening-hours');
    const lunchField = document.getElementById('set-lunch-hours');
    const wifiField = document.getElementById('set-wifi-ssid');
    const wifiPassField = document.getElementById('set-wifi-pass');
    const adminUserField = document.getElementById('set-admin-user');

    if (unitField) unitField.value = s.unitName || '';
    if (phoneField) phoneField.value = s.phone || '';
    if (addrField) addrField.value = s.address || '';
    if (openField) openField.value = s.openingHours || '';
    if (lunchField) lunchField.value = s.lunchHours || '';
    if (wifiField) wifiField.value = s.wifiSSID || '';
    if (wifiPassField) wifiPassField.value = s.wifiPass || '';
    if (adminUserField) adminUserField.value = s.adminUser || 'admin';
  },

  saveStoreSettings() {
    MendoncaDB.saveSettings({
      unitName: document.getElementById('set-unit-name').value,
      phone: document.getElementById('set-phone').value,
      address: document.getElementById('set-address').value,
      openingHours: document.getElementById('set-opening-hours').value,
      lunchHours: document.getElementById('set-lunch-hours').value
    });
    alert('Informações da loja salvas com sucesso!');
  },

  saveSecuritySettings() {
    const newUsername = document.getElementById('set-admin-user').value;
    const newPassword = document.getElementById('set-admin-pass').value;

    const settings = {
      wifiSSID: document.getElementById('set-wifi-ssid').value,
      wifiPass: document.getElementById('set-wifi-pass').value
    };

    if (newUsername && newUsername.trim()) {
      settings.adminUser = newUsername.trim();
    }

    if (newPassword && newPassword.trim()) {
      settings.adminPass = newPassword.trim();
    }

    MendoncaDB.saveSettings(settings);
    alert('Configurações de Wi-Fi e Credenciais salvas com sucesso!');
    document.getElementById('set-admin-pass').value = '';
  },

  exportBackup() {
    const jsonStr = MendoncaDB.exportBackupJSON();
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `backup_cardapio_mendonca_${new Date().toISOString().slice(0,10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  },

  importBackup(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      const res = MendoncaDB.importBackupJSON(e.target.result);
      if (res.success) {
        alert('Backup importado com sucesso!');
        this.loadDashboard();
      } else {
        alert('Erro ao importar backup: ' + res.error);
      }
    };
    reader.readAsText(file);
  },

  resetCatalogToFactory() {
    if (confirm('ATENÇÃO: Deseja restaurar todos os produtos e configurações para o padrão original de fábrica da Cafeteria Mendonça?')) {
      MendoncaDB.resetToDefault();
      alert('Catálogo restaurado para o padrão original com sucesso!');
      this.loadDashboard();
    }
  },

  setupEventListeners() {
    // Tecla ESC para fechar modais ou menu lateral mobile
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        this.closeModal();
        this.closeMobileSidebar();
      }
    });

    // Busca e filtros na toolbar de produtos
    const searchInput = document.getElementById('admin-product-search');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        this.searchQuery = e.target.value;
        this.renderProductsTable();
      });
    }

    const catFilter = document.getElementById('admin-category-filter');
    if (catFilter) {
      catFilter.addEventListener('change', (e) => {
        this.categoryFilter = e.target.value;
        this.renderProductsTable();
      });
    }

    const statusFilter = document.getElementById('admin-status-filter');
    if (statusFilter) {
      statusFilter.addEventListener('change', (e) => {
        this.statusFilter = e.target.value;
        this.renderProductsTable();
      });
    }

    // Atualização de preview de URL de imagem no form
    const imgUrlInput = document.getElementById('form-image-url');
    if (imgUrlInput) {
      imgUrlInput.addEventListener('input', (e) => {
        document.getElementById('form-image-preview').src = e.target.value || 'assets/logo.png';
      });
    }
  }
};

// Inicializa o Admin ao carregar o DOM
document.addEventListener('DOMContentLoaded', () => {
  Admin.init();
});
