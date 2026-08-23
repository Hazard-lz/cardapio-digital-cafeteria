/**
 * db.js - Camada de Dados e Persistência Local (LocalStorage)
 * Cafeteria Supermercados Mendonça
 */

const STORAGE_KEYS = {
  VERSION: 'mendonca_cafeteria_version',
  PRODUCTS: 'mendonca_cafeteria_products',
  CATEGORIES: 'mendonca_cafeteria_categories',
  SETTINGS: 'mendonca_cafeteria_settings',
  CART: 'mendonca_cafeteria_cart',
  LOGS: 'mendonca_cafeteria_logs'
};

const CURRENT_DB_VERSION = 'v2.4_admin_user_pass';

const MendoncaDB = {
  /**
   * Inicializa o banco de dados local com catálogo oficial e imagens reais
   */
  init() {
    try {
      const storedVersion = localStorage.getItem(STORAGE_KEYS.VERSION);
      if (storedVersion !== CURRENT_DB_VERSION) {
        // Atualiza para o catálogo oficial da Cafeteria Mendonça
        localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(INITIAL_PRODUCTS));
        localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(INITIAL_CATEGORIES));
        localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(INITIAL_SETTINGS));
        localStorage.setItem(STORAGE_KEYS.VERSION, CURRENT_DB_VERSION);
      } else {
        if (!localStorage.getItem(STORAGE_KEYS.PRODUCTS)) {
          localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(INITIAL_PRODUCTS));
        }
        if (!localStorage.getItem(STORAGE_KEYS.CATEGORIES)) {
          localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(INITIAL_CATEGORIES));
        }
        if (!localStorage.getItem(STORAGE_KEYS.SETTINGS)) {
          localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(INITIAL_SETTINGS));
        }
      }
      if (!localStorage.getItem(STORAGE_KEYS.LOGS)) {
        localStorage.setItem(STORAGE_KEYS.LOGS, JSON.stringify([
          { date: new Date().toISOString(), action: 'Catálogo oficial da Cafeteria Mendonça sincronizado com sucesso.' }
        ]));
      }
    } catch (e) {
      console.error('Erro ao inicializar localStorage:', e);
    }
  },

  // ==================== PRODUTOS ====================
  getProducts() {
    this.init();
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.PRODUCTS)) || [];
    } catch (e) {
      return INITIAL_PRODUCTS;
    }
  },

  getProductById(id) {
    const products = this.getProducts();
    return products.find(p => p.id === id) || null;
  },

  saveProducts(products) {
    localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(products));
    window.dispatchEvent(new Event('mendonca_data_updated'));
  },

  addProduct(productData) {
    const products = this.getProducts();
    const newProduct = {
      id: 'prod_' + Date.now(),
      name: productData.name || 'Novo Produto',
      category: productData.category || 'salgados',
      price: parseFloat(productData.price) || 0,
      promoPrice: productData.promoPrice ? parseFloat(productData.promoPrice) : null,
      isOffer: Boolean(productData.isOffer),
      status: productData.status || 'disponivel',
      image: productData.image || 'assets/logo.png',
      description: productData.description || '',
      ingredients: productData.ingredients || '',
      allergens: Array.isArray(productData.allergens) ? productData.allergens : (productData.allergens ? productData.allergens.split(',').map(s => s.trim()) : []),
      badges: Array.isArray(productData.badges) ? productData.badges : (productData.badges ? productData.badges.split(',').map(s => s.trim()) : []),
      prepTime: productData.prepTime || 'Pronto'
    };

    products.unshift(newProduct);
    this.saveProducts(products);
    this.logAction(`Produto adicionado: ${newProduct.name}`);
    return newProduct;
  },

  updateProduct(id, productData) {
    const products = this.getProducts();
    const index = products.findIndex(p => p.id === id);
    if (index === -1) return false;

    products[index] = {
      ...products[index],
      name: productData.name !== undefined ? productData.name : products[index].name,
      category: productData.category !== undefined ? productData.category : products[index].category,
      price: productData.price !== undefined ? parseFloat(productData.price) : products[index].price,
      promoPrice: productData.promoPrice !== undefined ? (productData.promoPrice ? parseFloat(productData.promoPrice) : null) : products[index].promoPrice,
      isOffer: productData.isOffer !== undefined ? Boolean(productData.isOffer) : products[index].isOffer,
      status: productData.status !== undefined ? productData.status : products[index].status,
      image: productData.image !== undefined ? productData.image : products[index].image,
      description: productData.description !== undefined ? productData.description : products[index].description,
      ingredients: productData.ingredients !== undefined ? productData.ingredients : products[index].ingredients,
      allergens: Array.isArray(productData.allergens) ? productData.allergens : (productData.allergens !== undefined ? productData.allergens.split(',').map(s => s.trim()).filter(Boolean) : products[index].allergens),
      badges: Array.isArray(productData.badges) ? productData.badges : (productData.badges !== undefined ? productData.badges.split(',').map(s => s.trim()).filter(Boolean) : products[index].badges),
      prepTime: productData.prepTime !== undefined ? productData.prepTime : products[index].prepTime
    };

    this.saveProducts(products);
    this.logAction(`Produto atualizado: ${products[index].name}`);
    return products[index];
  },

  deleteProduct(id) {
    let products = this.getProducts();
    const prod = products.find(p => p.id === id);
    products = products.filter(p => p.id !== id);
    this.saveProducts(products);
    if (prod) this.logAction(`Produto excluído: ${prod.name}`);
    return true;
  },

  quickUpdatePrice(id, newPrice, newPromoPrice) {
    const products = this.getProducts();
    const item = products.find(p => p.id === id);
    if (!item) return false;

    item.price = parseFloat(newPrice) || 0;
    if (newPromoPrice !== undefined && newPromoPrice !== '') {
      item.promoPrice = parseFloat(newPromoPrice) || null;
    } else if (newPromoPrice === '') {
      item.promoPrice = null;
    }

    this.saveProducts(products);
    this.logAction(`Preço alterado rapidamente: ${item.name} -> R$ ${item.price.toFixed(2)}`);
    return true;
  },

  toggleProductStatus(id, newStatus) {
    const products = this.getProducts();
    const item = products.find(p => p.id === id);
    if (!item) return false;

    item.status = newStatus; // 'disponivel' | 'esgotado' | 'sazonal'
    this.saveProducts(products);
    this.logAction(`Status alterado: ${item.name} -> ${newStatus}`);
    return true;
  },

  toggleProductOffer(id, isOffer) {
    const products = this.getProducts();
    const item = products.find(p => p.id === id);
    if (!item) return false;

    item.isOffer = isOffer;
    this.saveProducts(products);
    this.logAction(`Oferta do dia alterada: ${item.name} -> ${isOffer ? 'Sim' : 'Não'}`);
    return true;
  },

  // ==================== CATEGORIAS ====================
  getCategories() {
    this.init();
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.CATEGORIES)) || INITIAL_CATEGORIES;
    } catch (e) {
      return INITIAL_CATEGORIES;
    }
  },

  saveCategories(categories) {
    localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(categories));
    window.dispatchEvent(new Event('mendonca_data_updated'));
  },

  addCategory(categoryData) {
    const categories = this.getCategories();
    const newCat = {
      id: categoryData.id || 'cat_' + Date.now(),
      name: categoryData.name,
      icon: categoryData.icon || '☕',
      description: categoryData.description || ''
    };
    categories.push(newCat);
    this.saveCategories(categories);
    this.logAction(`Categoria criada: ${newCat.name}`);
    return newCat;
  },

  // ==================== CONFIGURAÇÕES & ADMIN ====================
  getSettings() {
    this.init();
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.SETTINGS)) || INITIAL_SETTINGS;
    } catch (e) {
      return INITIAL_SETTINGS;
    }
  },

  saveSettings(settings) {
    const current = this.getSettings();
    const updated = { ...current, ...settings };
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(updated));
    window.dispatchEvent(new Event('mendonca_data_updated'));
    this.logAction('Configurações da loja atualizadas.');
    return updated;
  },

  verifyAdminLogin(username, password) {
    const settings = this.getSettings();
    const correctUser = (settings.adminUser || 'admin').trim().toLowerCase();
    const correctPass = (settings.adminPass || 'admin123').trim();
    const inputUser = String(username || '').trim().toLowerCase();
    const inputPass = String(password || '').trim();
    
    return inputUser === correctUser && inputPass === correctPass;
  },

  setAdminCredentials(newUser, newPass) {
    const update = {};
    if (newUser && newUser.trim()) update.adminUser = newUser.trim();
    if (newPass && newPass.trim()) update.adminPass = newPass.trim();
    return this.saveSettings(update);
  },

  // ==================== COMANDA DO CLIENTE (SIMULADOR) ====================
  getCart() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.CART)) || [];
    } catch (e) {
      return [];
    }
  },

  saveCart(cart) {
    localStorage.setItem(STORAGE_KEYS.CART, JSON.stringify(cart));
    window.dispatchEvent(new Event('mendonca_cart_updated'));
  },

  addToCart(productId, quantity = 1, notes = '') {
    const cart = this.getCart();
    const product = this.getProductById(productId);
    if (!product) return cart;

    const existingIndex = cart.findIndex(item => item.id === productId && item.notes === notes);
    if (existingIndex > -1) {
      cart[existingIndex].quantity += quantity;
    } else {
      cart.push({
        id: product.id,
        name: product.name,
        price: (product.promoPrice && product.promoPrice > 0) ? product.promoPrice : product.price,
        quantity: quantity,
        image: product.image,
        notes: notes
      });
    }

    this.saveCart(cart);
    return cart;
  },

  removeFromCart(productId) {
    let cart = this.getCart();
    cart = cart.filter(item => item.id !== productId);
    this.saveCart(cart);
    return cart;
  },

  updateCartQuantity(productId, quantity) {
    let cart = this.getCart();
    const item = cart.find(i => i.id === productId);
    if (item) {
      item.quantity = quantity;
      if (item.quantity <= 0) {
        cart = cart.filter(i => i.id !== productId);
      }
    }
    this.saveCart(cart);
    return cart;
  },

  clearCart() {
    this.saveCart([]);
  },

  // ==================== BACKUP & RESTAURAÇÃO ====================
  resetToDefault() {
    localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(INITIAL_PRODUCTS));
    localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(INITIAL_CATEGORIES));
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(INITIAL_SETTINGS));
    this.clearCart();
    this.logAction('Dados restaurados para o padrão original da Cafeteria.');
    window.dispatchEvent(new Event('mendonca_data_updated'));
    return true;
  },

  exportBackupJSON() {
    const data = {
      exportedAt: new Date().toISOString(),
      store: this.getSettings(),
      categories: this.getCategories(),
      products: this.getProducts()
    };
    return JSON.stringify(data, null, 2);
  },

  importBackupJSON(jsonStr) {
    try {
      const parsed = JSON.parse(jsonStr);
      if (parsed.products && Array.isArray(parsed.products)) {
        localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(parsed.products));
      }
      if (parsed.categories && Array.isArray(parsed.categories)) {
        localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(parsed.categories));
      }
      if (parsed.store && typeof parsed.store === 'object') {
        localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(parsed.store));
      }
      this.logAction('Backup de dados importado com sucesso.');
      window.dispatchEvent(new Event('mendonca_data_updated'));
      return { success: true };
    } catch (e) {
      return { success: false, error: e.message };
    }
  },

  logAction(action) {
    try {
      const logs = JSON.parse(localStorage.getItem(STORAGE_KEYS.LOGS)) || [];
      logs.unshift({ date: new Date().toISOString(), action });
      if (logs.length > 50) logs.pop();
      localStorage.setItem(STORAGE_KEYS.LOGS, JSON.stringify(logs));
    } catch (e) {}
  },

  getLogs() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.LOGS)) || [];
    } catch (e) {
      return [];
    }
  },

  // ==================== HELPERS ====================
  formatCurrency(value) {
    const num = parseFloat(value) || 0;
    return num.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }
};

// Inicializa automaticamente ao carregar o script
MendoncaDB.init();
