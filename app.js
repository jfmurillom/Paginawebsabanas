/**
 * JavaScript principal para C&C Sábanas - VERSIÓN FUNCIONAL COMPLETA
 * Archivo: app.js
 */

// ===== CONFIGURACIÓN GLOBAL =====
const CONFIG = {
  API_BASE_URL: "http://localhost/sabanas-cc/",
  ENDPOINTS: {
    users: "users.php",
    products: "products.php",
  },
};

// ===== CLASE PARA MANEJO DE USUARIOS =====
class UserAuth {
  constructor() {
    this.currentUser = null;
    this.init();
  }

  async init() {
    await this.checkSession();
    this.bindEvents();
  }

  async checkSession() {
    try {
      // Primero verificar si hay usuario en sessionStorage
      const storedUser = sessionStorage.getItem("currentUser");
      if (storedUser) {
        this.currentUser = JSON.parse(storedUser);
        console.log(
          "👤 Usuario cargado desde sessionStorage:",
          this.currentUser.nombre_completo
        );
        this.updateUIForLoggedUser();
      }

      // Luego verificar con el servidor
      const response = await this.apiCall("users", {
        action: "check_session",
      });

      if (response.logged_in) {
        this.currentUser = response.user;
        sessionStorage.setItem("currentUser", JSON.stringify(response.user));
        console.log(
          "👤 Sesión verificada con el servidor:",
          this.currentUser.nombre_completo
        );
        this.updateUIForLoggedUser();
      } else if (!storedUser) {
        console.log("👤 No hay sesión activa");
        this.currentUser = null;
        sessionStorage.removeItem("currentUser");
      }
    } catch (error) {
      console.error("Error verificando sesión:", error);
      // Si hay error pero tenemos usuario en storage, mantenerlo
      const storedUser = sessionStorage.getItem("currentUser");
      if (storedUser) {
        this.currentUser = JSON.parse(storedUser);
        this.updateUIForLoggedUser();
      }
    }
  }

  async login(username, password) {
    try {
      console.log("📡 Enviando petición de login...");

      const response = await this.apiCall("users", {
        action: "login",
        username: username,
        password: password,
      });

      console.log("📥 Respuesta recibida:", response);

      if (response.success) {
        console.log("✅ Login exitoso:", response.user);

        this.currentUser = response.user;

        // Guardar en sessionStorage para persistencia
        sessionStorage.setItem("currentUser", JSON.stringify(response.user));

        this.showMessage(
          "¡Bienvenido " + response.user.nombre_completo + "!",
          "success"
        );

        // Redirigir después de 1.5 segundos
        setTimeout(() => {
          console.log("🔄 Redirigiendo a index.html...");
          window.location.href = "index.html";
        }, 1500);

        return true;
      } else {
        console.log("❌ Login fallido:", response.message);
        this.showMessage(
          response.message || "Credenciales incorrectas",
          "error"
        );
        return false;
      }
    } catch (error) {
      console.error("❌ Error en login:", error);
      this.showMessage("Error de conexión: " + error.message, "error");
      return false;
    }
  }

  async logout() {
    try {
      await this.apiCall("users", {
        action: "logout",
      });

      this.currentUser = null;
      sessionStorage.removeItem("currentUser");
      this.updateUIForLoggedOut();
      this.showMessage("Sesión cerrada correctamente", "success");

      setTimeout(() => {
        window.location.href = "iniciosesion.html";
      }, 1000);
    } catch (error) {
      console.error("Error en logout:", error);
      // Limpiar de todas formas
      this.currentUser = null;
      sessionStorage.removeItem("currentUser");
      this.updateUIForLoggedOut();
    }
  }

  updateUIForLoggedUser() {
    const loginBtn = document.querySelector(".register-btn1");
    if (loginBtn && this.currentUser) {
      // Mantener la imagen del icono
      loginBtn.innerHTML = `
                <img src="images/login-icon.png" alt="" style="width: 18px; height: 18px;">
                <span>${this.currentUser.nombre_completo}</span>
            `;

      // Cambiar el enlace para que no redirija
      const loginLink = loginBtn.closest("a");
      if (loginLink) {
        loginLink.href = "#";
        loginLink.onclick = (e) => {
          e.preventDefault();
          this.showUserMenu();
        };
      }
    }
  }

  updateUIForLoggedOut() {
    const loginBtn = document.querySelector(".register-btn1");
    if (loginBtn) {
      // Mantener la imagen del icono
      loginBtn.innerHTML = `
                <img src="images/login-icon.png" alt="" style="width: 18px; height: 18px;">
                <span>Iniciar sesión</span>
            `;

      const loginLink = loginBtn.closest("a");
      if (loginLink) {
        loginLink.href = "iniciosesion.html";
        loginLink.onclick = null;
      }
    }
  }

  showUserMenu() {
    const existingMenu = document.querySelector(".user-dropdown");
    if (existingMenu) {
      existingMenu.remove();
      return;
    }

    const menu = document.createElement("div");
    menu.className = "user-dropdown";
    menu.innerHTML = `
            <div class="user-menu-header">
                <img src="images/login-icon.png" alt="" style="width: 24px; height: 24px;">
                <span>${this.currentUser.nombre_completo}</span>
            </div>
            <div class="user-menu-divider"></div>
            <div class="user-menu-item" onclick="userAuth.showProfile()">
                <span>👤</span> Mi Perfil
            </div>
            <div class="user-menu-item" onclick="userAuth.logout()">
                <span>🚪</span> Cerrar Sesión
            </div>
        `;

    menu.style.cssText = `
            position: absolute;
            top: 100%;
            right: 0;
            background: white;
            border: 1px solid #ddd;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
            z-index: 1000;
            min-width: 200px;
            margin-top: 5px;
            overflow: hidden;
        `;

    // Estilos del header del menú
    const menuHeader = menu.querySelector(".user-menu-header");
    menuHeader.style.cssText = `
            padding: 15px;
            background: linear-gradient(135deg, #8b4513, #a0522d);
            color: white;
            display: flex;
            align-items: center;
            gap: 10px;
            font-weight: 600;
        `;

    // Divisor
    const divider = menu.querySelector(".user-menu-divider");
    divider.style.cssText = `
            height: 1px;
            background: #eee;
        `;

    // Items del menú
    const menuItems = menu.querySelectorAll(".user-menu-item");
    menuItems.forEach((item) => {
      item.style.cssText = `
                padding: 12px 20px;
                cursor: pointer;
                transition: background-color 0.2s;
                display: flex;
                align-items: center;
                gap: 10px;
                color: #333;
            `;
      item.onmouseover = () => (item.style.backgroundColor = "#f5f5f5");
      item.onmouseout = () => (item.style.backgroundColor = "white");
    });

    const loginLink = document.querySelector(".register-btn1").closest("a");
    loginLink.style.position = "relative";
    loginLink.appendChild(menu);

    document.addEventListener("click", function closeMenu(e) {
      if (!menu.contains(e.target) && !loginLink.contains(e.target)) {
        menu.remove();
        document.removeEventListener("click", closeMenu);
      }
    });
  }

  showProfile() {
    this.showMessage("Funcionalidad de perfil en desarrollo", "info");
  }

  bindEvents() {
    const loginForm = document.querySelector(".login-form");
    if (loginForm) {
      console.log("✅ Formulario de login encontrado");
      loginForm.addEventListener("submit", this.handleLoginSubmit.bind(this));
    }

    const googleBtn = document.querySelector(".btn-social");
    if (googleBtn) {
      googleBtn.addEventListener("click", (e) => {
        e.preventDefault();
        this.showMessage("Login con Google próximamente disponible", "info");
      });
    }
  }

  async handleLoginSubmit(e) {
    e.preventDefault();
    console.log("🔐 Procesando login...");

    // Obtener valores de los inputs con ID
    const usernameInput =
      document.getElementById("username") ||
      e.target.querySelector('input[type="text"]');
    const passwordInput =
      document.getElementById("password") ||
      e.target.querySelector('input[type="password"]');

    const username = usernameInput ? usernameInput.value.trim() : "";
    const password = passwordInput ? passwordInput.value : "";

    console.log("Usuario:", username);

    if (!username || !password) {
      this.showMessage("Por favor completa todos los campos", "error");
      return;
    }

    const submitBtn = e.target.querySelector(".btn");
    const originalText = submitBtn.innerHTML;
    submitBtn.innerHTML = "⏳ Ingresando...";
    submitBtn.disabled = true;

    try {
      const success = await this.login(username, password);

      if (!success) {
        submitBtn.innerHTML = originalText;
        submitBtn.disabled = false;
      }
    } catch (error) {
      console.error("Error en login:", error);
      submitBtn.innerHTML = originalText;
      submitBtn.disabled = false;
      this.showMessage("Error al procesar login", "error");
    }
  }

  async apiCall(endpoint, data) {
    const url = CONFIG.API_BASE_URL + CONFIG.ENDPOINTS[endpoint];

    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      throw new Error(`Error HTTP: ${response.status}`);
    }

    return await response.json();
  }

  showMessage(message, type = "info") {
    const existingAlert = document.querySelector(".custom-alert");
    if (existingAlert) {
      existingAlert.remove();
    }

    const alert = document.createElement("div");
    alert.className = "custom-alert";
    alert.innerHTML = message;

    const colors = {
      success: "#d4edda",
      error: "#f8d7da",
      info: "#d1ecf1",
      warning: "#fff3cd",
    };

    const textColors = {
      success: "#155724",
      error: "#721c24",
      info: "#0c5460",
      warning: "#856404",
    };

    alert.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background-color: ${colors[type]};
            color: ${textColors[type]};
            padding: 15px 20px;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
            z-index: 10000;
            max-width: 400px;
            font-size: 14px;
            line-height: 1.4;
            animation: slideIn 0.3s ease;
        `;

    document.body.appendChild(alert);

    setTimeout(() => {
      if (alert.parentElement) {
        alert.style.animation = "slideOut 0.3s ease";
        setTimeout(() => alert.remove(), 300);
      }
    }, 5000);
  }
}

// ===== CLASE PARA MANEJO DE PRODUCTOS =====
class ProductManager {
  constructor() {
    this.products = [];
    this.filters = {};
    this.currentFilters = {};
    this.init();
  }

  async init() {
    await this.loadFilters();
    this.bindEvents();
    // Cargar productos inicialmente si estamos en la página principal
    const searchForm = document.querySelector(".search-form");
    if (searchForm) {
      await this.loadProducts();
    }
  }

  async loadProducts(filters = {}) {
    try {
      const params = new URLSearchParams({ action: "list", ...filters });
      const response = await fetch(
        CONFIG.API_BASE_URL + CONFIG.ENDPOINTS.products + "?" + params
      );
      const data = await response.json();

      if (data.success) {
        this.products = data.products;
        this.displayProducts();
        return data;
      } else {
        console.error("Error cargando productos:", data.message);
        return null;
      }
    } catch (error) {
      console.error("Error de conexión:", error);
      return null;
    }
  }

  async loadFilters() {
    try {
      const response = await fetch(
        CONFIG.API_BASE_URL + CONFIG.ENDPOINTS.products + "?action=filters"
      );
      const data = await response.json();

      if (data.success) {
        this.filters = data.filters;
        this.populateFilterOptions();
      }
    } catch (error) {
      console.error("Error cargando filtros:", error);
    }
  }

  populateFilterOptions() {
    const selects = document.querySelectorAll(".form-select");

    if (selects.length === 0) return;

    const filterData = [
      { options: this.filters.marcas || [], placeholder: "Marca" },
      { options: this.filters.tamanos || [], placeholder: "Tamaño" },
      { options: this.filters.materiales || [], placeholder: "Material" },
      { options: this.filters.colores || [], placeholder: "Color" },
    ];

    selects.forEach((select, index) => {
      if (index >= filterData.length) return;

      const { options, placeholder } = filterData[index];

      // Limpiar opciones actuales excepto la primera
      while (select.children.length > 1) {
        select.removeChild(select.lastChild);
      }

      // Actualizar placeholder
      select.firstElementChild.textContent = placeholder;

      // Añadir nuevas opciones
      options.forEach((option) => {
        const optionElement = document.createElement("option");
        optionElement.value = option;
        optionElement.textContent =
          option.charAt(0).toUpperCase() + option.slice(1);
        select.appendChild(optionElement);
      });
    });
  }

  displayProducts() {
    console.log("📦 Productos cargados:", this.products.length);

    // Mostrar en consola para debugging
    if (this.products.length > 0) {
      console.table(
        this.products.map((p) => ({
          Nombre: p.nombre,
          Marca: p.marca,
          Precio: "$" + p.precio_final_formatted,
          Stock: p.stock,
        }))
      );
    }

    // Si hay un contenedor de productos, mostrarlos
    const productContainer = document.querySelector(".products-container");
    if (productContainer) {
      productContainer.innerHTML = this.generateProductsHTML();

      // Mostrar la sección de productos
      const productsSection = document.querySelector(".products-section");
      if (productsSection) {
        productsSection.style.display = "block";
      }
    }
  }

  generateProductsHTML() {
    if (!this.products || this.products.length === 0) {
      return `
                <div style="text-align: center; padding: 40px; color: white;">
                    <h3>No se encontraron productos</h3>
                    <p>Intenta con otros filtros</p>
                </div>
            `;
    }

    return this.products
      .map(
        (product) => `
            <div class="product-card" style="
                background: rgba(255, 255, 255, 0.95);
                border-radius: 15px;
                padding: 20px;
                margin: 15px;
                box-shadow: 0 4px 15px rgba(0,0,0,0.1);
                transition: transform 0.3s ease;
            " onmouseover="this.style.transform='translateY(-5px)'" onmouseout="this.style.transform='translateY(0)'">
                <div style="text-align: center;">
                    <div style="
                        width: 100%;
                        height: 200px;
                        background: linear-gradient(135deg, #f5f7fa, #c3cfe2);
                        border-radius: 10px;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        margin-bottom: 15px;
                        position: relative;
                    ">
                        ${
                          product.porcentaje_descuento > 0
                            ? `
                            <span style="
                                position: absolute;
                                top: 10px;
                                right: 10px;
                                background: #e74c3c;
                                color: white;
                                padding: 5px 10px;
                                border-radius: 5px;
                                font-weight: bold;
                                font-size: 14px;
                            ">-${product.porcentaje_descuento}%</span>
                        `
                            : ""
                        }
                        <span style="font-size: 60px;">🛏️</span>
                    </div>
                    <h3 style="color: #333; margin: 10px 0;">${
                      product.nombre
                    }</h3>
                    <p style="color: #8b4513; font-weight: bold; margin: 5px 0;">${
                      product.marca
                    }</p>
                    <p style="color: #666; font-size: 14px; margin: 5px 0;">
                        ${product.tamano} | ${product.material} | ${
          product.color
        }
                    </p>
                    <div style="margin: 15px 0;">
                        ${
                          product.precio_descuento
                            ? `
                            <span style="
                                text-decoration: line-through;
                                color: #999;
                                font-size: 14px;
                                margin-right: 10px;
                            ">$${product.precio_formatted}</span>
                        `
                            : ""
                        }
                        <span style="
                            color: #8b4513;
                            font-size: 24px;
                            font-weight: bold;
                        ">$${product.precio_final_formatted}</span>
                    </div>
                    <p style="color: #666; font-size: 13px; margin: 10px 0;">
                        📦 Stock disponible: ${product.stock}
                    </p>
                    <button onclick="window.productManager.addToCart(${
                      product.id
                    })" style="
                        background: linear-gradient(135deg, #8b4513, #a0522d);
                        color: white;
                        border: none;
                        padding: 12px 30px;
                        border-radius: 25px;
                        font-size: 16px;
                        font-weight: 600;
                        cursor: pointer;
                        transition: all 0.3s ease;
                        width: 100%;
                    " onmouseover="this.style.transform='scale(1.05)'" onmouseout="this.style.transform='scale(1)'">
                        🛒 Añadir al Carrito
                    </button>
                </div>
            </div>
        `
      )
      .join("");
  }

  addToCart(productId) {
    const product = this.products.find((p) => p.id === productId);
    if (product) {
      window.userAuth.showMessage(
        `"${product.nombre}" añadido al carrito`,
        "success"
      );
      console.log("🛒 Producto añadido:", product);
    }
  }

  bindEvents() {
    const searchForm = document.querySelector(".search-form");
    if (searchForm) {
      searchForm.addEventListener("submit", this.handleSearchSubmit.bind(this));
    }

    const filterSelects = document.querySelectorAll(".form-select");
    filterSelects.forEach((select) => {
      select.addEventListener("change", () => {
        console.log("🔄 Filtro cambiado");
      });
    });
  }

  async handleSearchSubmit(e) {
    e.preventDefault();

    console.log("🔍 Iniciando búsqueda...");

    const selects = e.target.querySelectorAll(".form-select");
    const filters = {};

    const filterNames = ["marca", "tamano", "material", "color"];
    selects.forEach((select, index) => {
      if (select.value) {
        filters[filterNames[index]] = select.value;
        console.log(`Filtro ${filterNames[index]}:`, select.value);
      }
    });

    const submitBtn = e.target.querySelector(".search-btn");
    if (submitBtn) {
      const originalHTML = submitBtn.innerHTML;
      submitBtn.innerHTML = "<span>🔄 Buscando...</span>";
      submitBtn.disabled = true;

      const result = await this.loadProducts(filters);

      submitBtn.innerHTML = originalHTML;
      submitBtn.disabled = false;

      if (result) {
        window.userAuth.showMessage(
          `✅ Se encontraron ${result.count} producto(s)`,
          "success"
        );

        // Scroll a la sección de productos
        const productsSection = document.querySelector(".products-section");
        if (productsSection) {
          productsSection.scrollIntoView({
            behavior: "smooth",
            block: "start",
          });
        }
      }
    }
  }
}

// ===== INICIALIZACIÓN =====
document.addEventListener("DOMContentLoaded", function () {
  console.log("🚀 Inicializando aplicación C&C...");

  // Inicializar autenticación
  window.userAuth = new UserAuth();

  // Inicializar productos
  window.productManager = new ProductManager();

  // Mejoras de UI
  initializeUIEnhancements();

  console.log("✅ Aplicación lista");
});

// ===== MEJORAS DE INTERFAZ =====
function initializeUIEnhancements() {
  // Animaciones CSS
  const style = document.createElement("style");
  style.textContent = `
        @keyframes slideIn {
            from {
                transform: translateX(100%);
                opacity: 0;
            }
            to {
                transform: translateX(0);
                opacity: 1;
            }
        }
        @keyframes slideOut {
            from {
                transform: translateX(0);
                opacity: 1;
            }
            to {
                transform: translateX(100%);
                opacity: 0;
            }
        }
        .products-section {
            padding: 40px 5%;
            display: none;
        }
        .products-section h2 {
            color: white;
            text-align: center;
            font-size: 2.5rem;
            margin-bottom: 30px;
            text-shadow: 2px 2px 4px rgba(0,0,0,0.3);
        }
        .products-container {
            display: grid;
            grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
            gap: 25px;
            max-width: 1400px;
            margin: 0 auto;
        }
    `;
  document.head.appendChild(style);

  // Validación de inputs
  const inputs = document.querySelectorAll("input[required]");
  inputs.forEach((input) => {
    input.addEventListener("blur", function () {
      if (this.value.trim() === "") {
        this.style.borderColor = "#e74c3c";
      } else {
        this.style.borderColor = "";
      }
    });

    input.addEventListener("input", function () {
      if (this.value.trim() !== "") {
        this.style.borderColor = "";
      }
    });
  });
}

// ===== UTILIDADES GLOBALES =====
window.utils = {
  formatPrice: (price) => {
    return new Intl.NumberFormat("es-CO", {
      style: "currency",
      currency: "COP",
      minimumFractionDigits: 0,
    }).format(price);
  },
};

console.log("📦 app.js cargado correctamente");
