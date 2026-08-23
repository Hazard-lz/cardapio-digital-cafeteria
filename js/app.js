/**
 * app.js - Controlador do Cardápio Digital do Cliente
 * Cafeteria Supermercados Mendonça
 */

const App = {
  activeCategory: 'todos',
  searchQuery: '',
  currentTable: null,
  activeProductModalId: null,

  init() {
    this.checkTableParameter();
    this.loadStoreSettings();
    this.renderCategories();
    this.renderOffers();
    this.renderProducts();
    this.renderCart();
    this.setupEventListeners();
    this.generateClientQRCode();

    // Atualização em tempo real do status de abertura a cada 30 segundos
    setInterval(() => this.updateStoreOpeningStatus(), 30000);

    // Ouvir atualizações automáticas vindas do Admin ou Storage
    window.addEventListener('mendonca_data_updated', () => {
      this.loadStoreSettings();
      this.renderOffers();
      this.renderProducts();
      this.renderCart();
    });

    window.addEventListener('storage', () => {
      this.loadStoreSettings();
      this.renderOffers();
      this.renderProducts();
      this.renderCart();
    });
  },

  /**
   * Identifica se a URL contém o parâmetro de mesa (ex: ?mesa=04)
   */
  checkTableParameter() {
    const urlParams = new URLSearchParams(window.location.search);
    const mesaParam = urlParams.get('mesa');
    if (mesaParam) {
      this.currentTable = mesaParam;
      const indicator = document.getElementById('table-indicator-box');
      const label = document.getElementById('current-table-label');
      if (indicator && label) {
        label.textContent = `MESA ${mesaParam.padStart(2, '0')}`;
        indicator.style.display = 'block';
      }
    }
  },

  /**
   * Carrega informações institucionais da loja e calcula status de funcionamento
   */
  loadStoreSettings() {
    const settings = MendoncaDB.getSettings();
    if (!settings) return;

    const bannerTitle = document.getElementById('banner-main-title');
    const bannerSub = document.getElementById('banner-sub-title');
    const headerInfo = document.getElementById('header-store-info');
    const wifiSSID = document.getElementById('wifi-name-display');
    const wifiPass = document.getElementById('wifi-pass-display');

    if (bannerTitle && settings.dailyBannerTitle) bannerTitle.textContent = settings.dailyBannerTitle;
    if (bannerSub && settings.dailyBannerSubtitle) bannerSub.textContent = settings.dailyBannerSubtitle;
    if (headerInfo) headerInfo.textContent = `${settings.unitName || 'Loja Planejada 1'} • Atendimento no Balcão`;
    if (wifiSSID) wifiSSID.textContent = settings.wifiSSID || 'Mendonca_Cafeteria_Clientes';
    if (wifiPass) wifiPass.textContent = settings.wifiPass || 'mendonca2026';

    this.updateStoreOpeningStatus();
  },

  /**
   * Atualiza dinamicamente o status de funcionamento da Cafeteria em tempo real
   * Horários Oficiais:
   * - Segunda a Sábado: 08:00 às 00:00 (Meia-Noite)
   * - Domingo e Feriados: 08:00 às 21:00
   * - Horário de Almoço Especial: 11:00 às 15:00
   */
  updateStoreOpeningStatus() {
    const statusTextEl = document.getElementById('hero-opening-status');
    const statusDotEl = document.querySelector('.hero-status-pill .status-dot');
    if (!statusTextEl) return;

    const now = new Date();
    const day = now.getDay(); // 0 = Domingo, 1 = Segunda ... 6 = Sábado
    const currentMinutes = now.getHours() * 60 + now.getMinutes();

    let statusType = 'open'; // 'open' | 'lunch' | 'closing-soon' | 'closed'
    let message = '';

    const isSunday = (day === 0);
    const openMinutes = 8 * 60; // 08:00 -> 480
    const closeMinutes = isSunday ? 21 * 60 : 24 * 60; // Domingo 21:00 (1260) | Seg-Sáb 00:00 (1440)
    const lunchStart = 11 * 60; // 11:00 -> 660
    const lunchEnd = 15 * 60; // 15:00 -> 900
    const closingSoonThreshold = 30; // 30 minutos antes do fechamento

    if (currentMinutes >= openMinutes && currentMinutes < closeMinutes) {
      if (currentMinutes >= lunchStart && currentMinutes < lunchEnd) {
        statusType = 'lunch';
        message = 'Cafeteria Aberta • Horário de Almoço até às 15h00';
      } else if (currentMinutes >= closeMinutes - closingSoonThreshold) {
        statusType = 'closing-soon';
        const closeTimeStr = isSunday ? '21h00' : '00h00';
        message = `Encerrando em Breve • Atendimento até às ${closeTimeStr}`;
      } else {
        statusType = 'open';
        const closeTimeStr = isSunday ? '21h00' : '00h00 (Meia-Noite)';
        message = `Cafeteria Aberta • Atendimento até às ${closeTimeStr}`;
      }
    } else {
      statusType = 'closed';
      message = 'Cafeteria Fechada no Momento • Abre às 08h00';
    }

    statusTextEl.textContent = message;

    if (statusDotEl) {
      statusDotEl.className = 'status-dot';
      if (statusType === 'closed') {
        statusDotEl.classList.add('closed');
      } else if (statusType === 'closing-soon') {
        statusDotEl.classList.add('closing-soon');
      } else if (statusType === 'lunch') {
        statusDotEl.classList.add('lunch');
      }
    }
  },

  /**
   * Renderiza as abas de categorias
   */
  renderCategories() {
    const container = document.getElementById('categories-nav-list');
    if (!container) return;

    const categories = MendoncaDB.getCategories();
    container.innerHTML = categories.map(cat => `
      <button class="category-btn ${this.activeCategory === cat.id ? 'active' : ''}" data-id="${cat.id}">
        <span>${cat.icon || '☕'}</span>
        <span>${cat.name}</span>
      </button>
    `).join('');

    // Eventos de clique nas categorias
    container.querySelectorAll('.category-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const catId = btn.getAttribute('data-id');
        this.selectCategory(catId);
      });
    });
  },

  /**
   * Seleciona uma categoria e atualiza o grid
   */
  selectCategory(catId) {
    this.activeCategory = catId;
    
    // Atualizar classe active nos botões
    document.querySelectorAll('.category-btn').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-id') === catId);
    });

    const categoryTitle = document.getElementById('current-category-title');
    const categories = MendoncaDB.getCategories();
    const currentCat = categories.find(c => c.id === catId);
    if (categoryTitle && currentCat) {
      categoryTitle.innerHTML = `<span>${currentCat.name}</span>`;
    }

    this.renderProducts();
  },

  /**
   * Renderiza a seção de Ofertas do Dia no topo
   */
  renderOffers() {
    const container = document.getElementById('offers-products-grid');
    const section = document.getElementById('offers-section-container');
    if (!container || !section) return;

    const products = MendoncaDB.getProducts();
    const offers = products.filter(p => p.isOffer && p.status !== 'esgotado');

    if (offers.length === 0) {
      section.style.display = 'none';
      return;
    }

    section.style.display = 'block';
    container.innerHTML = offers.map(prod => this.createProductCardHTML(prod, true)).join('');
  },

  /**
   * Rola o carrossel de ofertas horizontalmente
   */
  scrollOffers(direction) {
    const grid = document.getElementById('offers-products-grid');
    if (!grid) return;
    const scrollAmount = direction === 'left' ? -270 : 270;
    grid.scrollBy({ left: scrollAmount, behavior: 'smooth' });
  },

  /**
   * Renderiza a lista geral de produtos
   */
  renderProducts() {
    const container = document.getElementById('products-grid');
    const emptyState = document.getElementById('search-empty-state');
    const counterBadge = document.getElementById('products-counter-badge');
    if (!container) return;

    let products = MendoncaDB.getProducts();

    // Filtro por Categoria
    if (this.activeCategory === 'ofertas') {
      products = products.filter(p => p.isOffer);
    } else if (this.activeCategory !== 'todos') {
      products = products.filter(p => p.category === this.activeCategory);
    }

    // Filtro por Busca
    if (this.searchQuery.trim() !== '') {
      const q = this.searchQuery.toLowerCase().trim();
      products = products.filter(p => 
        p.name.toLowerCase().includes(q) ||
        (p.description && p.description.toLowerCase().includes(q)) ||
        (p.ingredients && p.ingredients.toLowerCase().includes(q)) ||
        (p.allergens && p.allergens.some(a => a.toLowerCase().includes(q)))
      );
    }

    if (counterBadge) {
      counterBadge.textContent = `${products.length} ${products.length === 1 ? 'item' : 'itens'}`;
    }

    if (products.length === 0) {
      container.innerHTML = '';
      if (emptyState) emptyState.style.display = 'block';
      return;
    }

    if (emptyState) emptyState.style.display = 'none';
    container.innerHTML = products.map(prod => this.createProductCardHTML(prod, false)).join('');
  },

  /**
   * Constrói o HTML de cada card de produto
   */
  createProductCardHTML(product, isOfferHighlight = false) {
    const isPromo = product.promoPrice && product.promoPrice > 0 && product.promoPrice < product.price;
    const isEsgotado = product.status === 'esgotado';
    const isSazonal = product.status === 'sazonal';

    // Apenas 1 badge discreto por card para não cobrir a foto da comida
    let badgesHTML = '';
    if (!isOfferHighlight) {
      if (isPromo || product.isOffer) {
        badgesHTML = `<span class="badge-pill badge-offer">OFERTA</span>`;
      } else if (product.badges && Array.isArray(product.badges) && product.badges.length > 0) {
        badgesHTML = `<span class="badge-pill badge-highlight">${product.badges[0]}</span>`;
      }
    } else {
      // No carrossel de ofertas, mostra apenas o selo especial se houver (ex: 'Sem Glúten' ou 'Mais Pedido')
      if (product.badges && Array.isArray(product.badges) && product.badges.length > 0) {
        badgesHTML = `<span class="badge-pill badge-highlight">${product.badges[0]}</span>`;
      }
    }

    let statusBadgeHTML = '';
    if (isEsgotado) {
      statusBadgeHTML = `<span class="badge-status-esgotado">Esgotado</span>`;
    } else if (isSazonal) {
      statusBadgeHTML = `<span class="badge-status-sazonal">Sazonal</span>`;
    }

    // Preview resumido de alérgenos (somente no catálogo geral, oculto no carrossel de ofertas)
    let allergensHTML = '';
    if (!isOfferHighlight && product.allergens && Array.isArray(product.allergens) && product.allergens.length > 0) {
      allergensHTML = `
        <div class="card-allergens-preview">
          ${product.allergens.slice(0, 2).map(a => `<span class="allergen-tag-mini">${a}</span>`).join('')}
        </div>
      `;
    }

    return `
      <div class="product-card ${isEsgotado ? 'unavailable' : ''}" onclick="App.openProductModal('${product.id}')">
        <div class="card-image-wrap">
          <img src="${product.image || 'assets/logo.png'}" alt="${product.name}" loading="lazy" onerror="this.src='assets/logo.png'; this.classList.add('fallback-logo');">
          ${badgesHTML ? `<div class="card-badges">${badgesHTML}</div>` : ''}
          ${statusBadgeHTML}
        </div>
        <div class="card-content">
          <h4 class="card-title">${product.name}</h4>
          <p class="card-desc">${product.description || ''}</p>
          ${allergensHTML}
          <div class="card-footer">
            <div class="price-wrap">
              ${isPromo ? `<span class="old-price">${MendoncaDB.formatCurrency(product.price)}</span>` : ''}
              <span class="current-price">${MendoncaDB.formatCurrency(isPromo ? product.promoPrice : product.price)}</span>
            </div>
            ${!isEsgotado ? `
              <button class="btn-add-item" title="Adicionar à seleção" onclick="event.stopPropagation(); App.quickAddToCart('${product.id}')">
                +
              </button>
            ` : `
              <span style="font-size: 0.75rem; color: #94a3b8; font-weight: 600;">Indisponível</span>
            `}
          </div>
        </div>
      </div>
    `;
  },

  /**
   * Abre modal com detalhes completos do produto, ingredientes e alérgenos
   */
  openProductModal(productId) {
    const product = MendoncaDB.getProductById(productId);
    if (!product) return;

    this.activeProductModalId = productId;
    const modal = document.getElementById('product-detail-modal');

    document.getElementById('modal-p-img').src = product.image || 'assets/logo.png';
    document.getElementById('modal-p-title').textContent = product.name;
    document.getElementById('modal-p-desc').textContent = product.description || 'Sem descrição cadastrada.';
    document.getElementById('modal-p-ingredients').textContent = product.ingredients || 'Ingredientes não informados.';

    // Preços
    const isPromo = product.promoPrice && product.promoPrice > 0 && product.promoPrice < product.price;
    document.getElementById('modal-p-price').textContent = MendoncaDB.formatCurrency(isPromo ? product.promoPrice : product.price);
    const oldPriceElem = document.getElementById('modal-p-oldprice');
    if (isPromo) {
      oldPriceElem.textContent = MendoncaDB.formatCurrency(product.price);
      oldPriceElem.style.display = 'inline';
    } else {
      oldPriceElem.style.display = 'none';
    }

    // Status
    const statusElem = document.getElementById('modal-p-status');
    if (product.status === 'esgotado') {
      statusElem.textContent = 'Esgotado por Hoje';
      statusElem.style.background = '#1E2024';
      statusElem.style.color = '#ffffff';
    } else if (product.status === 'sazonal') {
      statusElem.textContent = 'Item Sazonal / Especial';
      statusElem.style.background = '#6366f1';
      statusElem.style.color = '#ffffff';
    } else {
      statusElem.textContent = 'Disponível na Cafeteria';
      statusElem.style.background = '#dcfce7';
      statusElem.style.color = '#15803d';
    }

    // Alérgenos
    const allergensTextElem = document.getElementById('modal-p-allergens-text');
    if (product.allergens && product.allergens.length > 0) {
      allergensTextElem.textContent = Array.isArray(product.allergens) ? product.allergens.join(' • ') : product.allergens;
      document.getElementById('modal-p-allergens-box').style.display = 'flex';
    } else {
      document.getElementById('modal-p-allergens-box').style.display = 'none';
    }

    // Botão de adicionar
    const addBtn = document.getElementById('modal-btn-add-cart');
    if (product.status === 'esgotado') {
      addBtn.disabled = true;
      addBtn.textContent = 'Item Esgotado no Momento';
      addBtn.style.opacity = '0.5';
    } else {
      addBtn.disabled = false;
      addBtn.innerHTML = `
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
        <span>Adicionar à Minha Seleção</span>
      `;
      addBtn.style.opacity = '1';
      addBtn.onclick = () => {
        this.quickAddToCart(product.id);
        this.closeModals();
      };
    }

    modal.classList.add('active');
    document.body.classList.add('modal-open');
  },

  /**
   * Adiciona item rapidamente à comanda
   */
  quickAddToCart(productId) {
    MendoncaDB.addToCart(productId, 1);
    this.renderCart();
    this.showToast('Item adicionado à sua seleção!');
  },

  /**
   * Renderiza a barra flutuante e a lista da comanda
   */
  renderCart() {
    const cart = MendoncaDB.getCart();
    const floatingBar = document.getElementById('cart-floating-bar');
    const badgeCount = document.getElementById('cart-badge-count');
    const barTotal = document.getElementById('cart-bar-total');

    const totalQty = cart.reduce((sum, item) => sum + item.quantity, 0);
    const totalPrice = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);

    if (totalQty > 0) {
      floatingBar.classList.add('active');
      badgeCount.textContent = totalQty;
      barTotal.textContent = MendoncaDB.formatCurrency(totalPrice);
    } else {
      floatingBar.classList.remove('active');
    }

    // Atualiza modal da comanda
    const itemsContainer = document.getElementById('cart-items-container');
    const emptyMsg = document.getElementById('cart-empty-msg');
    const totalSection = document.getElementById('cart-total-section');
    const modalTotalValue = document.getElementById('cart-modal-total-value');

    if (!itemsContainer) return;

    if (cart.length === 0) {
      itemsContainer.innerHTML = '';
      emptyMsg.style.display = 'block';
      totalSection.style.display = 'none';
      return;
    }

    emptyMsg.style.display = 'none';
    totalSection.style.display = 'flex';
    modalTotalValue.textContent = MendoncaDB.formatCurrency(totalPrice);

    itemsContainer.innerHTML = cart.map(item => `
      <div class="cart-item-row">
        <div class="cart-item-info">
          <div class="cart-item-name">${item.name}</div>
          <div class="cart-item-price">${MendoncaDB.formatCurrency(item.price)} cada</div>
        </div>
        <div class="cart-qty-ctrl">
          <button class="cart-qty-btn" onclick="MendoncaDB.updateCartQuantity('${item.id}', ${item.quantity - 1}); App.renderCart();">−</button>
          <span class="cart-qty-val">${item.quantity}</span>
          <button class="cart-qty-btn" onclick="MendoncaDB.updateCartQuantity('${item.id}', ${item.quantity + 1}); App.renderCart();">＋</button>
        </div>
      </div>
    `).join('');
  },

  openCartModal() {
    this.renderCart();
    document.getElementById('cart-modal').classList.add('active');
    document.body.classList.add('modal-open');
  },

  /**
   * Tela de resumo em alto contraste para mostrar à atendente
   */
  showOrderSummaryScreen() {
    this.closeModals();
    const cart = MendoncaDB.getCart();
    if (cart.length === 0) {
      alert('Sua seleção está vazia.');
      return;
    }

    const summaryTable = document.getElementById('summary-table-display');
    const summaryList = document.getElementById('summary-items-list');
    const summaryTotal = document.getElementById('summary-total-display');

    if (this.currentTable) {
      summaryTable.textContent = `MESA ${this.currentTable.padStart(2, '0')}`;
    } else {
      summaryTable.textContent = `PEDIDO NO BALCÃO`;
    }

    summaryList.innerHTML = cart.map(i => `
      <div class="summary-item-card">
        <div class="summary-item-left">
          <div class="summary-item-qty">${i.quantity}x</div>
          <div class="summary-item-name">${i.name}</div>
        </div>
        <div class="summary-item-subtotal">${MendoncaDB.formatCurrency(i.price * i.quantity)}</div>
      </div>
    `).join('');

    const totalPrice = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    summaryTotal.textContent = MendoncaDB.formatCurrency(totalPrice);

    document.getElementById('order-summary-modal').classList.add('active');
    document.body.classList.add('modal-open');
  },

  /**
   * Utilitário universal para copiar texto com suporte a HTTPS e fallback para HTTP/Mobile
   */
  async copyToClipboard(text) {
    if (!text) return false;

    // Tentativa 1: API moderna navigator.clipboard (contextos seguros: HTTPS ou localhost)
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (err) {
        console.warn('Falha no navigator.clipboard, executando fallback:', err);
      }
    }

    // Tentativa 2: Fallback com elemento textarea temporário (funciona em HTTP no celular e navegadores antigos)
    try {
      const textArea = document.createElement('textarea');
      textArea.value = text;
      textArea.style.position = 'fixed';
      textArea.style.top = '-9999px';
      textArea.style.left = '-9999px';
      textArea.style.opacity = '0';
      textArea.setAttribute('readonly', '');
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      textArea.setSelectionRange(0, 99999);

      const successful = document.execCommand('copy');
      document.body.removeChild(textArea);
      return successful;
    } catch (err) {
      console.error('Erro no fallback de cópia:', err);
      return false;
    }
  },

  /**
   * Copia a senha do Wi-Fi com feedback visual suave e compatibilidade universal
   */
  async copyWifiPassword(btn) {
    const settings = MendoncaDB.getSettings();
    const pass = settings.wifiPass || 'mendonca2026';
    
    const success = await this.copyToClipboard(pass);
    if (btn) {
      const originalHtml = btn.innerHTML;
      btn.innerHTML = success ? '✓ Senha Copiada!' : 'Senha: ' + pass;
      btn.style.background = '#10B981';
      btn.style.borderColor = '#10B981';
      btn.style.color = '#ffffff';
      
      setTimeout(() => {
        btn.innerHTML = originalHtml;
        btn.style.background = '';
        btn.style.borderColor = '';
        btn.style.color = '';
      }, 2200);
    }
  },

  /**
   * Copia o link do cardápio com feedback visual e fallback
   */
  async copyMenuLink(btn) {
    const success = await this.copyToClipboard(window.location.href);
    if (btn) {
      const originalHtml = btn.innerHTML;
      btn.innerHTML = success ? '✓ Link Copiado!' : 'Link Selecionado!';
      btn.style.background = '#10B981';
      btn.style.borderColor = '#10B981';
      btn.style.color = '#ffffff';
      
      setTimeout(() => {
        btn.innerHTML = originalHtml;
        btn.style.background = '';
        btn.style.borderColor = '';
        btn.style.color = '';
      }, 2000);
    }
  },

  /**
   * Modal de Horários & Contato
   */
  openStoreInfoModal() {
    const settings = MendoncaDB.getSettings();
    alert(`Cafeteria Supermercados Mendonça (${settings.unitName})\n\n📍 ${settings.address}\n⏰ ${settings.openingHours}\n🍽️ ${settings.lunchHours}\n📞 ${settings.phone}`);
  },

  /**
   * Gera QR Code do link do cardápio atual
   */
  generateClientQRCode() {
    const canvasHolder = document.getElementById('client-qrcode-canvas');
    if (!canvasHolder || typeof QRCode === 'undefined') return;

    canvasHolder.innerHTML = '';
    new QRCode(canvasHolder, {
      text: window.location.href,
      width: 180,
      height: 180,
      colorDark: '#1E2024',
      colorLight: '#FFFFFF'
    });
  },

  openQRModal() {
    this.generateClientQRCode();
    document.getElementById('qr-modal').classList.add('active');
    document.body.classList.add('modal-open');
  },

  closeModals() {
    document.querySelectorAll('.modal-backdrop').forEach(modal => {
      modal.classList.remove('active');
    });
    document.body.classList.remove('modal-open');
  },

  showToast(message) {
    // Toast simples e não-intrusivo
    const existing = document.getElementById('mendonca-toast');
    if (existing) existing.remove();

    const toast = document.createElement('div');
    toast.id = 'mendonca-toast';
    toast.style.cssText = `
      position: fixed;
      top: 20px;
      left: 50%;
      transform: translateX(-50%);
      background: #1E2024;
      color: #ffffff;
      padding: 10px 20px;
      border-radius: 9999px;
      font-size: 0.85rem;
      font-weight: 700;
      z-index: 2000;
      box-shadow: 0 4px 15px rgba(0,0,0,0.3);
      animation: fadeIn 0.2s ease;
    `;
    toast.textContent = message;
    document.body.appendChild(toast);
    setTimeout(() => {
      toast.remove();
    }, 2000);
  },

  /**
   * Modal informativo com dados da loja física dos Supermercados Mendonça
   */
  openStoreInfoModal() {
    const s = MendoncaDB.getSettings();
    alert(`🏪 ${s.storeName}\n📍 ${s.unitName}\n\n🏢 Endereço:\n${s.address}\n\n⏰ Horários de Atendimento:\n${s.openingHours}\n${s.lunchHours}\n\n📞 Central: ${s.phone}\n📱 WhatsApp Ofertas: ${s.whatsapp || '(11) 99986-8423'}`);
  },

  setupEventListeners() {
    // Busca em tempo real
    const searchInput = document.getElementById('search-input');
    const clearBtn = document.getElementById('clear-search-btn');

    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        this.searchQuery = e.target.value;
        if (clearBtn) {
          clearBtn.style.display = this.searchQuery ? 'flex' : 'none';
        }
        this.renderProducts();
      });
    }

    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        if (searchInput) searchInput.value = '';
        this.searchQuery = '';
        clearBtn.style.display = 'none';
        this.renderProducts();
      });
    }

    // Botão do QR Code da Mesa
    const qrBtn = document.getElementById('btn-open-qr-modal');
    if (qrBtn) {
      qrBtn.addEventListener('click', () => this.openQRModal());
    }

    // Fechar modais ao clicar no backdrop escuro
    document.querySelectorAll('.modal-backdrop').forEach(modal => {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) this.closeModals();
      });
    });

    // Tecla ESC para fechar modais
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') this.closeModals();
    });

    // Deslizar com o ponteiro do mouse (Drag-to-Scroll)
    const offersGrid = document.getElementById('offers-products-grid');
    const categoriesScroll = document.querySelector('.categories-scroll-wrapper');
    this.enableMouseDragScroll(offersGrid);
    this.enableMouseDragScroll(categoriesScroll);
  },

  /**
   * Habilita arrastar com o ponteiro do mouse (drag to scroll) em containers horizontais
   */
  enableMouseDragScroll(slider) {
    if (!slider) return;

    let isDown = false;
    let startX = 0;
    let scrollLeft = 0;
    let hasMoved = false;

    slider.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return; // Apenas clique com botão principal
      isDown = true;
      hasMoved = false;
      slider.classList.add('is-dragging');
      startX = e.pageX - slider.offsetLeft;
      scrollLeft = slider.scrollLeft;
    });

    slider.addEventListener('mousemove', (e) => {
      if (!isDown) return;
      const x = e.pageX - slider.offsetLeft;
      const walk = (x - startX);
      if (Math.abs(walk) > 5) {
        hasMoved = true;
        e.preventDefault();
        slider.scrollLeft = scrollLeft - walk;
      }
    });

    const stopDragging = () => {
      if (isDown) {
        isDown = false;
        slider.classList.remove('is-dragging');
        setTimeout(() => {
          hasMoved = false;
        }, 60);
      }
    };

    slider.addEventListener('mouseup', stopDragging);
    slider.addEventListener('mouseleave', stopDragging);
    document.addEventListener('mouseup', stopDragging);

    // Previne arrasto de imagem nativo do navegador
    slider.addEventListener('dragstart', (e) => e.preventDefault());

    // Impede o clique acidental em itens internos caso o usuário estivesse apenas arrastando
    slider.addEventListener('click', (e) => {
      if (hasMoved) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
      }
    }, true);
  }
};

// Inicialização ao carregar a página
document.addEventListener('DOMContentLoaded', () => {
  App.init();
});
