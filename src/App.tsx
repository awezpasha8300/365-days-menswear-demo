
import { motion } from "framer-motion";
import { useState, useEffect, useRef } from "react";
import {
  ShoppingBag,
  Search,
  Menu,
  ArrowUpRight,
  X,
} from "lucide-react";
import "./App.css";
import FashionExperience from "./FashionExperience";
import AdminApp from "./admin/AdminApp";

interface Product {
  id: number;
  name: string;
  category: string;
  product_type: "retail" | "wholesale";
  description: string;
  retail_price: number;
  wholesale_price: number;
  price: number;
  images: { url: string; publicId?: string }[];
  image: string;
  sizes: string[];
}


type CartItem = Product & {
  selectedSize: string;
  quantity: number;
};

function App() {
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [isShopOpen, setIsShopOpen] = useState(false);

  const [selectedSizes, setSelectedSizes] = useState<Record<number, string>>({});

  const [categories, setCategories] = useState<
    { name: string; sub: string; image: string }[]
  >([]);

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const response = await fetch(`${import.meta.env.VITE_API_URL}/api/categories`);
        const data = await response.json();

        if (response.ok && data.success) {
          const subtitles: Record<string, string> = {
            SHIRTS: "The art of looking sharp",
            "T-SHIRTS": "Everyday, elevated",
            JEANS: "Made for every move",
            JACKETS: "Own the moment",
            FORMALS: "Confidence, tailored",
            KURTAS: "Tradition, redefined",
            HOODIES: "Comfort meets attitude",
            OTHERS: "Explore our collection",
          };

          setCategories(
            data.categories.map((item: any) => ({
              name: item.name.toUpperCase(),
              sub: subtitles[item.name.toUpperCase()] || "Discover the collection",
              image: item.image_url || "",
            }))
          );
        }
      } catch (error) {
        console.error("Categories fetch error:", error);
      }
    };

    fetchCategories();
  }, []);


  const analyticsStarted = useRef(false);

  useEffect(() => {
    if (analyticsStarted.current) return;
    analyticsStarted.current = true;

    let visitorId = localStorage.getItem("365_visitor_id");

    if (!visitorId) {
      visitorId = crypto.randomUUID();
      localStorage.setItem("365_visitor_id", visitorId);
    }

    fetch(`${import.meta.env.VITE_API_URL}/api/analytics/track`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        event_type: "page_view",
        session_id: visitorId,
        metadata: {
          page: window.location.pathname,
        },
      }),
    }).catch((error) => {
      console.error("Analytics tracking error:", error);
    });
  }, []);


  const trackEvent = (
    event_type: string,
    details: {
      product_id?: number;
      category?: string;
      metadata?: Record<string, unknown>;
    } = {}
  ) => {
    const visitorId = localStorage.getItem("365_visitor_id");

    if (!visitorId) return;

    fetch(`${import.meta.env.VITE_API_URL}/api/analytics/track`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        event_type,
        session_id: visitorId,
        ...details,
      }),
    }).catch((error) => {
      console.error("Analytics error:", error);
    });
  };


  const [selectedProduct, setSelectedProduct] = useState<
    (typeof products)[number] | null
  >(null);

  useEffect(() => {
    if (isShopOpen) {
      requestAnimationFrame(() => {
        document.getElementById("shop-section")?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      });
    }
  }, [isShopOpen]);

  useEffect(() => {
    const loadProducts = async () => {
      setProductsLoading(true);

      try {
        const response = await fetch(`${import.meta.env.VITE_API_URL}/api/products`);
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Products could not load");
        }

        const formattedProducts = (data.products || []).map((item: any) => ({
          ...item,
          id: Number(item.id),
          price: Number(
            item.product_type === "retail"
              ? item.retail_price
              : item.wholesale_price
          ),
          image: item.images?.[0]?.url || "",
          sizes: item.sizes || [],
        }));

        setProducts(formattedProducts);
      } catch (error) {
        console.error("Products loading error:", error);
      } finally {
        setProductsLoading(false);
      }
    };

    loadProducts();
  }, []);

  const [detailSize, setDetailSize] = useState("");
  const [detailQuantity, setDetailQuantity] = useState(1);
  const [activePhoto, setActivePhoto] = useState(0);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [zoomScale, setZoomScale] = useState(1);
  const pinchDistance = useRef(0);
  const pinchStartScale = useRef(1);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewName, setReviewName] = useState("");
  const [reviewText, setReviewText] = useState("");
  const [customerReviews, setCustomerReviews] = useState<
    { name: string; rating: number; text: string }[]
  >([]);
  const [deliveryPincode, setDeliveryPincode] = useState("");
  const [communityName, setCommunityName] = useState("");
  const [communityPhone, setCommunityPhone] = useState("");
  const [communityConsent, setCommunityConsent] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [productType, setProductType] = useState<"retail" | "wholesale">("retail");
  const [productsLoading, setProductsLoading] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [, setIsZoomed] = useState(false);

  const cartCount = cartItems.reduce(
    (total, item) => total + item.quantity,
    0
  );

  const cartSubtotal = cartItems.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  );

  const addToCart = (product: (typeof products)[number]) => {
    const size = selectedSize || selectedSizes[product.id];

    if (!size) {
      alert("Please select a size first.");
      return;
    }

    setCartItems((currentItems) => {
      const existingItem = currentItems.find(
        (item) => item.id === product.id && item.selectedSize === size
      );

      if (existingItem) {
        return currentItems.map((item) =>
          item.id === product.id && item.selectedSize === size
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }

      return [...currentItems, { ...product, selectedSize: size, quantity: 1 }];
    });

    setIsCartOpen(true);
  };

  const [heroContent, setHeroContent] = useState<any>(null);

  useEffect(() => {
    const fetchHeroContent = async () => {
      try {
        const response = await fetch(`${import.meta.env.VITE_API_URL}/api/homepage`);
        const data = await response.json();

        if (response.ok && data.success) {
          const hero = data.sections.find(
            (section: any) =>
              section.section_name.toLowerCase() === "hero"
          );

          if (hero) setHeroContent(hero);
        }
      } catch (error) {
        console.error("Hero content error:", error);
      }
    };

    fetchHeroContent();
  }, []);

  const updateQuantity = (id: number, size: string, change: number) => {
    setCartItems((items) =>
      items
        .map((item) =>
          item.id === id && item.selectedSize === size
            ? { ...item, quantity: item.quantity + change }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const [storeSettings, setStoreSettings] = useState<any>(null);

  useEffect(() => {
    const fetchStoreSettings = async () => {
      try {
        const response = await fetch(
          `${import.meta.env.VITE_API_URL}/api/store-settings`
        );

        const data = await response.json();

        if (response.ok && data.success) {
          setStoreSettings(data.settings);
        }
      } catch (error) {
        console.error("Store settings error:", error);
      }
    };

    fetchStoreSettings();
  }, []);

  const removeFromCart = (id: number, size: string) => {
    setCartItems((items) =>
      items.filter(
        (item) => !(item.id === id && item.selectedSize === size)
      )
    );
  };

  const filteredProducts = products
    .filter((product) => product.product_type === productType)
    .filter((product) => {
      if (!selectedCategory) return true;

      const categoryMap: Record<string, string> = {
        SHIRTS: "SHIRTS",
        "T-SHIRTS": "T-SHIRTS",
        DENIM: "JEANS",
        JEANS: "JEANS",
        JACKETS: "JACKETS",
        FORMALS: "FORMALS",
        KURTAS: "KURTAS",
        HOODIES: "HOODIES",
        OTHERS: "OTHERS",
      };

      return (
        product.category.toUpperCase() ===
        (categoryMap[selectedCategory] || selectedCategory.toUpperCase())
      );
    })
    .filter(product => selectedSize === null || product.sizes.includes(selectedSize))
    .filter((product) => {
      const term = searchTerm.trim().toLowerCase();

      if (!term) return true;

      return (
        product.name.toLowerCase().includes(term) ||
        product.category.toLowerCase().includes(term) ||
        (product.description || "").toLowerCase().includes(term)
      );
    });

  const detailImages = selectedProduct
    ? selectedProduct.images?.length
      ? selectedProduct.images.map((image) => image.url)
      : selectedProduct.image
        ? [selectedProduct.image]
        : []
    : [];

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const productId = params.get("product");

    if (productId) {
      const product = products.find(
        (item) => item.id === Number(productId)
      );

      if (product) {
        setSelectedProduct(product);
        setDetailSize(product.sizes[0]);
        setDetailQuantity(1);
        setActivePhoto(0);
      }
    }
  }, []);

  if (window.location.pathname.startsWith("/admin")) {
    return <AdminApp />;
  }


  return (
    <main>

      <div className="site-header">
        <div className="announcement">
          <span>{storeSettings?.store_name || "365 DAYS"}</span>
          <span>
            {storeSettings?.announcement_text || "STYLE WITHOUT SEASON"}
          </span>
          <span>RETAIL & WHOLESALE</span>
        </div>

        <header className="navbar">
          <button
            className="icon-btn mobile-menu"
            aria-label="Toggle menu"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          >
            {isMobileMenuOpen ? <X size={21} /> : <Menu size={21} />}
          </button>

          <a href="#" className="logo">
            365<span>.</span>
            <small>DAYS MENSWEAR</small>
          </a>
          <nav className={`nav-links ${isMobileMenuOpen ? "mobile-menu-open" : ""}`}>
            <a href="#collections" onClick={() => setIsMobileMenuOpen(false)}>COLLECTIONS</a>
            <a href="#new-arrivals" onClick={() => setIsMobileMenuOpen(false)}>NEW ARRIVALS</a>
            <a href="#wholesale" onClick={() => setIsMobileMenuOpen(false)}>WHOLESALE</a>
            <a href="#about" onClick={() => setIsMobileMenuOpen(false)}>OUR STORY</a>
          </nav>

          <div className="nav-actions">
            <button
              className="icon-btn"
              aria-label="Search"
              onClick={() => setIsSearchOpen(!isSearchOpen)}
            >
              {isSearchOpen ? <X size={20} /> : <Search size={20} />}
            </button>

            <button
              className="icon-btn cart-button"
              aria-label="Shopping bag"
              onClick={() => setIsCartOpen(true)}
            >
              <ShoppingBag size={20} />
              <span className="cart-count">{cartCount}</span>
            </button>
          </div>
        </header>


        {isSearchOpen && (
          <form
            className="header-search"
            onSubmit={(e) => {
              e.preventDefault();
              document.getElementById("collections")?.scrollIntoView({
                behavior: "smooth",
              });
              setIsSearchOpen(false);
            }}
          >
            <Search size={19} />

            <input
              type="text"
              placeholder="Search shirts, jeans, jackets..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              autoFocus
            />

            <button type="submit" className="search-submit">
              SEARCH
            </button>

            <button
              type="button"
              className="search-close"
              onClick={() => {
                setSearchTerm("");
                setIsSearchOpen(false);
              }}
            >
              <X size={18} />
            </button>
          </form>
        )}
      </div>



      <section className="hero">
        <div
          className="hero-image"
          style={
            heroContent?.image_url
              ? { backgroundImage: `url("${heroContent.image_url}")` }
              : undefined
          }
        />
        <div className="hero-shade" />

        <motion.div
          className="hero-content"
          initial={{ opacity: 0, y: 35 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, ease: "easeOut" }}
        >
          <div className="hero-kicker">
            <span />
            THE 365 DAYS EDIT
          </div>

          <h1>
            {heroContent?.heading ? (
              heroContent.heading.split("\n").map((line: string, index: number) => (
                <span key={index}>
                  {index === 2 ? <em>{line}</em> : line}
                  {index !== heroContent.heading.split("\n").length - 1 && <br />}
                </span>
              ))
            ) : (
              <>
                DRESS
                <br />
                LIKE YOU
                <br />
                <em>MEAN IT.</em>
              </>
            )}
          </h1>

          <p>
            {heroContent?.description ||
              "Modern menswear for every version of you. Discover the pieces that define your everyday."}
          </p>

          <a
            href={heroContent?.button_link || "#collections"}
            className="hero-button"
          >
            {heroContent?.button_text || "EXPLORE THE COLLECTION"}
            <ArrowUpRight size={18} />
          </a>
        </motion.div>

        <div className="hero-side-note">CONFIDENCE. EVERY SINGLE DAY.</div>

        <div className="hero-footer">
          <span>01 / THE MENSWEAR COLLECTION</span>
          <span>EST. 365 DAYS</span>
        </div>
      </section>


      {/* 365 DAYS SIGNATURE FASHION EXPERIENCE */}
      <FashionExperience />


      <section className="brand-intro" id="about">
        <div className="brand-intro-inner">
          <span className="eyebrow">365 DAYS — THE ART OF MENSWEAR</span>

          <h2>
            YOUR EVERYDAY.
            <br />
            <em>YOUR SIGNATURE.</em>
          </h2>

          <p className="intro-copy">
            From effortless casuals to refined formals, discover menswear
            that keeps up with your life. Every day. All year.
          </p>

          <div className="intro-line" />

          <span className="brand-intro-footer">
            STYLE IS A STATEMENT. MAKE YOURS.
          </span>
        </div>
      </section>


      <section className="collections" id="collections">
        <div className="section-heading">
          <div>
            <p className="eyebrow">FIND YOUR LOOK</p>
            <h2>
              THE <em>COLLECTIONS</em>
            </h2>
          </div>
          <a href="#collections" className="text-link">
            DISCOVER ALL <ArrowUpRight size={17} />
          </a>
        </div>

        <div className="category-grid">
          {categories.map((item, index) => (
            <motion.a
              href="#"
              onClick={(e) => {
                e.preventDefault();
                setSelectedCategory(item.name);
                setSelectedSize(null);
                setIsShopOpen(true);
              }}

              className={`category-card category-${index + 1}`}
              key={item.name}
              initial={{ opacity: 0, y: 35 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.65, delay: index * 0.08 }}
            >
              {item.image && (
                <img
                  src={item.image}
                  alt={`365 Days ${item.name} menswear`}
                />
              )}
              <div className="category-shade" />
              <div className="category-info">
                <p>{item.sub}</p>
                <h3>{item.name}</h3>
                <span>
                  EXPLORE <ArrowUpRight size={16} />
                </span>
              </div>
              <span className="category-number">
                0{index + 1}
              </span>
            </motion.a>
          ))}
        </div>
      </section>

      <section className="new-arrivals" id="new-arrivals">
        <div className="new-arrivals-image">
          <span className="new-arrivals-image-label">
            365 DAYS — NEW COLLECTION
          </span>
        </div>

        <div className="new-arrivals-content">
          <p className="eyebrow">FRESH FROM 365</p>

          <h2>
            NEW SEASON.
            <br />
            <em>NEW ENERGY.</em>
          </h2>

          <p>
            Discover new styles, fresh fits and everyday essentials
            made to become your favourites.
          </p>

          <a href="#collections" className="outline-button">
            EXPLORE NEW ARRIVALS <ArrowUpRight size={17} />
          </a>

          <span className="new-arrivals-index">01 — 365</span>
        </div>
      </section>



      <section className="wholesale" id="wholesale">
        <div className="wholesale-inner">
          <span className="wholesale-number">365 / BUSINESS</span>

          <p className="eyebrow">FOR RETAILERS & BUSINESS OWNERS</p>

          <h2>
            RETAIL MEETS
            <br />
            <em>WHOLESALE.</em>
          </h2>

          <p className="wholesale-copy">
            From individual style to bulk business requirements,
            discover quality menswear backed by the 365 DAYS experience.
          </p>

          <a href="https://wa.me/" className="hero-button">
            DISCUSS WHOLESALE <ArrowUpRight size={18} />
          </a>

          <span className="wholesale-footer">
            BUILT FOR STYLE. READY FOR BUSINESS.
          </span>
        </div>
      </section>



      <footer className="footer">
        <div className="footer-community">
          <div className="community-content">
            <p className="community-eyebrow">STAY CONNECTED WITH 365 DAYS</p>

            <h2>NEVER MISS A NEW STYLE.</h2>

            <p>
              Get updates on exclusive collections, new arrivals
              and special offers from 365 DAYS.
            </p>

            <p className="community-invite">
              Want to stay connected? Leave your details below.
            </p>

            <div className="community-inputs">
              <input
                type="text"
                placeholder="YOUR NAME (OPTIONAL)"
                className="community-input"
                value={communityName}
                onChange={(e) => setCommunityName(e.target.value)}
              />

              <input
                type="tel"
                placeholder="WHATSAPP NUMBER (OPTIONAL)"
                className="community-input"
                maxLength={10}
                value={communityPhone}
                onChange={(e) =>
                  setCommunityPhone(e.target.value.replace(/\D/g, ""))
                }
              />
            </div>

            <label className="community-consent">
              <input
                type="checkbox"
                checked={communityConsent}
                onChange={(e) => setCommunityConsent(e.target.checked)}
              />
              <span>
                I agree to receive promotional updates from 365 DAYS on WhatsApp.
              </span>
            </label>

            <button
              type="button"
              className="community-join-btn"
              onClick={() => {
                if (!communityConsent) {
                  alert("Please agree to receive promotional updates first.");
                  return;
                }

                if (communityPhone && !/^[6-9]\d{9}$/.test(communityPhone)) {
                  alert("Please enter a valid 10-digit WhatsApp number.");
                  return;
                }

                if (communityPhone && !communityName.trim()) {
                  alert("Please enter your name along with your WhatsApp number.");
                  return;
                }

                trackEvent("community_signup", {
                  metadata: {
                    customer_name: communityName,
                    whatsapp_number: communityPhone,
                  },
                });

                alert(
                  "Thank you for your interest! Community registration will be available soon."
                );
              }}
            >
              JOIN THE 365 DAYS COMMUNITY
              <ArrowUpRight size={17} />
            </button>

            <span className="community-note">
              Registration preview — database connection coming soon.
            </span>
          </div>
        </div>
        <div className="footer-main">

          <div className="footer-brand">
            <a href="#" className="logo">
              365<span>.</span>
              <small>DAYS MENSWEAR</small>
            </a>
            <p>STYLE WITHOUT SEASON.</p>
            <span className="footer-tagline">
              DEFINE YOUR OWN PRESENCE.
            </span>
          </div>

          <div className="footer-links">
            <h4>EXPLORE</h4>
            <a href="#about">Our Story</a>
            <a href="#collections">Collections</a>
            <a href="#new-arrivals">New Arrivals</a>
            <a href="#wholesale">Wholesale</a>
          </div>

          <div className="footer-links">
            <h4>GET IN TOUCH</h4>
            <a href="#wholesale">Business Enquiries</a>
            <a href="#wholesale">Bulk Orders</a>
            <a href="#collections">Shop Menswear</a>
          </div>

          <div className="footer-social">
            <h4>FOLLOW OUR EDIT</h4>
            <a href="#about" aria-label="Instagram" className="instagram-link">
              IG <ArrowUpRight size={16} />
            </a>
            <span>FOLLOW THE 365 EDIT</span>
          </div>

        </div>

        <div className="footer-bottom">
          <span>© 2026 365 DAYS. ALL RIGHTS RESERVED.</span>
          <span>CRAFTED FOR EVERY DAY.</span>
          <a href="#home">BACK TO TOP ↑</a>
        </div>
      </footer>

      {
        isShopOpen && (
          <div className="shop-screen">

            <header className="shop-topbar">
              <button
                className="shop-back"
                onClick={() => setIsShopOpen(false)}
              >
                ← BACK TO HOME
              </button>

              <div className="shop-logo">365 DAYS</div>

              <div className="shop-header-actions">
                <button className="shop-header-icon" aria-label="Menu">
                  <Menu size={20} />
                </button>

                <button className="shop-header-icon" aria-label="Search">
                  <Search size={20} />
                </button>

                <button
                  className="shop-header-icon shop-cart-icon"
                  aria-label="Shopping cart"
                  onClick={() => setIsCartOpen(true)}
                >
                  <ShoppingBag size={20} />
                  <span>{cartCount}</span>
                </button>
              </div>
            </header>

            <div className="shop-layout">

              {/* CATEGORY SIDEBAR */}
              <aside className="shop-categories">
                <p className="shop-sidebar-title">CATEGORIES</p>

                {["SHIRTS", "T-SHIRTS", "DENIM", "JACKETS", "FORMALS"].map(
                  (category) => (
                    <button
                      key={category}
                      className={selectedCategory === category ? "shop-filter active" : "shop-filter"}
                      onClick={() => {
                        setSelectedCategory(category);
                        setSelectedSize(null);
                      }}
                    >
                      {category}
                    </button>
                  )
                )}
              </aside>

              {/* SIZE SIDEBAR */}
              <aside className="shop-sizes">
                <p className="shop-sidebar-title">FILTER BY SIZE</p>

                <button
                  className={selectedSize === null ? "shop-size active" : "shop-size"}
                  onClick={() => setSelectedSize(null)}
                >
                  ALL
                </button>

                {(selectedCategory === "DENIM" || selectedCategory === "FORMALS"
                  ? ["28", "30", "32", "34", "36"]
                  : ["M", "L", "XL", "XXL"]
                ).map((size) => (
                  <button
                    key={size}
                    className={selectedSize === size ? "shop-size active" : "shop-size"}
                    onClick={() => setSelectedSize(size)}
                  >
                    {size}
                  </button>
                ))}
              </aside>

              {/* PRODUCT AREA */}
              <section className="shop-products">

                <div className="shop-collection-toggle">
                  <button
                    className={productType === "retail" ? "active" : ""}
                    onClick={() => {
                      setProductType("retail");
                      setSelectedSize(null);
                    }}
                  >
                    RETAIL COLLECTION
                  </button>

                  <button
                    className={productType === "wholesale" ? "active" : ""}
                    onClick={() => {
                      setProductType("wholesale");
                      setSelectedSize(null);
                    }}
                  >
                    WHOLESALE COLLECTION
                  </button>
                </div>

                <div className="shop-products-heading">
                  <div>
                    <p className="shop-eyebrow">THE 365 COLLECTION</p>
                    <h1>{selectedCategory || "SHIRTS"}</h1>
                  </div>

                  <span>{filteredProducts.length} PRODUCTS</span>
                </div>

                <div className="shop-product-grid">
                  {productsLoading ? (
                    <p>Loading collection...</p>
                  ) : filteredProducts.length > 0 ? (
                    filteredProducts.map((product) => (
                      <article
                        className="shop-product-card"
                        key={product.id}
                        onClick={() => {
                          trackEvent("product_view", {
                            product_id: Number(product.id),
                            category: product.category,
                            metadata: {
                              product_name: product.name,
                            },
                          });

                          setSelectedProduct(product);
                          setDetailSize(product.sizes[0]);
                          setDetailQuantity(1);
                          setActivePhoto(0);
                        }}
                        style={{ cursor: "pointer" }}
                      >
                        <div className="shop-product-image">
                          {product.image ? (
                            <img src={product.image} alt={product.name} />
                          ) : (
                            <div className="shop-empty">365 DAYS</div>
                          )}
                        </div>

                        <div className="shop-product-info">
                          <div>
                            <h3>{product.name}</h3>
                            <p>{product.description}</p>
                          </div>

                          <strong>₹{Number(product.price || 0).toLocaleString("en-IN")}</strong>
                        </div>

                        {selectedSize === null && (
                          <div className="shop-product-sizes">
                            {product.sizes.map((size) => (
                              <button
                                key={size}
                                className={
                                  selectedSizes[product.id] === size ? "selected" : ""
                                }
                                onClick={() =>
                                  setSelectedSizes((current) => ({
                                    ...current,
                                    [product.id]: size,
                                  }))
                                }
                              >
                                {size}
                              </button>
                            ))}
                          </div>
                        )}

                        <button
                          className="shop-add-cart"
                          onClick={(e) => {
                            e.stopPropagation();
                            addToCart(product);
                          }}
                        >
                          ADD TO CART <ShoppingBag size={16} />
                        </button>
                      </article>
                    ))
                  ) : (
                    <div className="shop-empty">
                      <h2>COMING SOON</h2>
                      <p>No products available for this selection yet.</p>
                    </div>
                  )}
                </div>

              </section>
            </div>
          </div>
        )
      }


      {
        selectedProduct && (
          <div className="product-detail-screen">
            <header className="detail-header">
              <button onClick={() => setSelectedProduct(null)}>
                ← BACK TO COLLECTION
              </button>
              <strong>365 DAYS</strong>
              <button onClick={() => setIsCartOpen(true)}>
                <ShoppingBag size={20} /> {cartCount}
              </button>

              <button
                onClick={async () => {
                  const productLink = `${window.location.origin}${window.location.pathname}?product=${selectedProduct.id}`;

                  const shareText = `Check out ${selectedProduct.name} at 365 DAYS!
Price: ₹${selectedProduct.price.toLocaleString("en-IN")}

View Product: ${productLink}`;

                  try {
                    if (navigator.share) {
                      await navigator.share({
                        title: selectedProduct.name,
                        text: shareText,
                        url: productLink,
                      });
                    } else {
                      await navigator.clipboard.writeText(productLink);
                      alert("Product link copied successfully!");
                    }
                  } catch (error) {
                    try {
                      await navigator.clipboard.writeText(productLink);
                      alert("Product link copied successfully!");
                    } catch {
                      alert("Unable to share. Please copy this link manually:\n" + productLink);
                    }
                  }
                }}
              >
                SHARE ↗
              </button>

            </header>

            <div className="detail-main">
              <div className="detail-gallery">

                {isPreviewOpen && (
                  <div
                    className="image-preview-overlay"
                    onClick={() => {
                      setIsPreviewOpen(false);
                      setZoomScale(1);
                    }}
                  >
                    <button
                      className="preview-close"
                      onClick={() => {
                        setIsPreviewOpen(false);
                        setZoomScale(1);
                      }}
                    >
                      ×
                    </button>

                    <button
                      className="preview-prev"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActivePhoto((current) =>
                          (current - 1 + detailImages.length) % detailImages.length
                        );
                        setZoomScale(1);
                      }}
                    >
                      ‹
                    </button>

                    <img
                      src={detailImages[activePhoto]}
                      alt={selectedProduct.name}
                      style={{ transform: `scale(${zoomScale})` }}
                      onClick={(e) => e.stopPropagation()}
                      onTouchStart={(e) => {
                        if (e.touches.length === 2) {
                          const dx = e.touches[0].clientX - e.touches[1].clientX;
                          const dy = e.touches[0].clientY - e.touches[1].clientY;
                          pinchDistance.current = Math.hypot(dx, dy);
                          pinchStartScale.current = zoomScale;
                        }
                      }}
                      onTouchMove={(e) => {
                        if (e.touches.length === 2) {
                          e.preventDefault();
                          const dx = e.touches[0].clientX - e.touches[1].clientX;
                          const dy = e.touches[0].clientY - e.touches[1].clientY;
                          const distance = Math.hypot(dx, dy);

                          if (pinchDistance.current > 0) {
                            const scale =
                              pinchStartScale.current *
                              (distance / pinchDistance.current);

                            setZoomScale(Math.min(4, Math.max(1, scale)));
                          }
                        }
                      }}
                      onTouchEnd={() => {
                        pinchDistance.current = 0;
                      }}
                    />

                    <button
                      className="preview-next"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActivePhoto((current) =>
                          (current + 1) % detailImages.length
                        );
                        setZoomScale(1);
                      }}
                    >
                      ›
                    </button>
                  </div>
                )}


                <div className="detail-main-image">
                  <img
                    src={detailImages[activePhoto]}
                    alt={selectedProduct.name}
                    style={{ transform: `scale(${zoomScale})` }}
                    onClick={() => {
                      setIsPreviewOpen(true);
                      setZoomScale(1);
                    }}
                    onTouchStart={(e) => {
                      if (e.touches.length === 2) {
                        const dx = e.touches[0].clientX - e.touches[1].clientX;
                        const dy = e.touches[0].clientY - e.touches[1].clientY;
                        pinchDistance.current = Math.hypot(dx, dy);
                        pinchStartScale.current = zoomScale;
                      }
                    }}
                    onTouchMove={(e) => {
                      if (e.touches.length === 2) {
                        e.preventDefault();
                        const dx = e.touches[0].clientX - e.touches[1].clientX;
                        const dy = e.touches[0].clientY - e.touches[1].clientY;
                        const distance = Math.hypot(dx, dy);

                        if (pinchDistance.current > 0) {
                          const scale =
                            pinchStartScale.current *
                            (distance / pinchDistance.current);

                          setZoomScale(Math.min(4, Math.max(1, scale)));
                        }
                      }
                    }}
                    onTouchEnd={() => {
                      pinchDistance.current = 0;
                    }}
                  />
                </div>


                <div className="detail-thumbnails">

                  {detailImages.map((photo, index) => (
                    <button
                      key={index}
                      className={activePhoto === index ? "active" : ""}
                      onClick={() => {
                        setActivePhoto(index);
                        setIsZoomed(false);
                      }}
                    >
                      <img src={photo} alt={`Product view ${index + 1}`} />
                    </button>
                  ))}
                </div>

                <p className="detail-image-note">
                  SELECT VIEW · ZOOM TO EXPLORE
                </p>
              </div>

              <div className="detail-information">
                <p className="shop-eyebrow">
                  365 DAYS / {selectedProduct.category}
                </p>

                <h1>{selectedProduct.name}</h1>

                <p className="detail-description">
                  {selectedProduct.description}
                </p>

                <h2>
                  ₹{selectedProduct.price.toLocaleString("en-IN")}
                </h2>


                <div className="detail-delivery">
                  <p className="shop-eyebrow">DELIVERY & SHIPPING</p>

                  <h3>DELIVERED TO YOUR DOORSTEP</h3>

                  <p>
                    Fast local delivery through Porter, subject to location
                    and availability.
                  </p>

                  <div className="delivery-pincode">
                    <input
                      type="text"
                      placeholder="Enter 6-digit PIN code"
                      maxLength={6}
                      value={deliveryPincode}
                      onChange={(e) =>
                        setDeliveryPincode(e.target.value.replace(/\D/g, ""))
                      }
                    />

                    <button
                      onClick={() => {
                        if (!/^\d{6}$/.test(deliveryPincode)) {
                          alert("Please enter a valid 6-digit PIN code.");
                          return;
                        }

                        const phoneNumber = "918722856695";
                        const productLink = `${window.location.origin}${window.location.pathname}?product=${selectedProduct.id}`;

                        const message = `Hello 365 DAYS!

I want to check delivery availability.

Product: ${selectedProduct.name}
PIN Code: ${deliveryPincode}
Product Link: ${productLink}

Please confirm delivery availability and charges.`;

                        window.open(
                          `https://wa.me/${phoneNumber}?text=${encodeURIComponent(message)}`,
                          "_blank"
                        );
                      }}
                    >
                      CHECK DELIVERY ↗
                    </button>
                  </div>

                  <p className="delivery-note">
                    <span>✦</span> Delivery charges confirmed before booking.
                  </p>
                </div>


                <div className="detail-size-section">
                  <strong>AVAILABLE SIZE</strong>
                  <div className="detail-size-options">
                    {selectedProduct.sizes.map((size) => (
                      <button
                        key={size}
                        className={detailSize === size ? "active" : ""}
                        onClick={() => setDetailSize(size)}
                      >
                        {size}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="detail-quantity">
                  <strong>QUANTITY</strong>
                  <div>
                    <button onClick={() =>
                      setDetailQuantity((q) => Math.max(1, q - 1))
                    }>−</button>
                    <span>{detailQuantity}</span>
                    <button onClick={() =>
                      setDetailQuantity((q) => q + 1)
                    }>+</button>
                  </div>
                </div>

                <button
                  className="detail-add-cart"
                  onClick={() => {
                    if (!detailSize) {
                      alert("Please select a size.");
                      return;
                    }

                    trackEvent("whatsapp_click", {
                      product_id: Number(selectedProduct.id),
                      category: selectedProduct.category,
                      metadata: {
                        product_name: selectedProduct.name,
                        selected_size: detailSize,
                        quantity: detailQuantity,
                      },
                    });

                    setCartItems((currentItems) => {
                      const existing = currentItems.find(
                        (item) =>
                          item.id === selectedProduct.id &&
                          item.selectedSize === detailSize
                      );

                      if (existing) {
                        return currentItems.map((item) =>
                          item.id === selectedProduct.id &&
                            item.selectedSize === detailSize
                            ? { ...item, quantity: item.quantity + detailQuantity }
                            : item
                        );
                      }

                      return [
                        ...currentItems,
                        {
                          ...selectedProduct,
                          selectedSize: detailSize,
                          quantity: detailQuantity,
                        },
                      ];
                    });

                    setSelectedProduct(null);
                    setIsCartOpen(true);
                  }}
                >
                  ADD TO CART <ShoppingBag size={18} />
                </button>


                <button
                  className="detail-whatsapp"
                  onClick={() => {
                    if (!detailSize) {
                      alert("Please select a size.");
                      return;
                    }

                    trackEvent("whatsapp_click", {
                      product_id: Number(selectedProduct.id),
                      category: selectedProduct.category,
                      metadata: {
                        product_name: selectedProduct.name,
                        selected_size: detailSize,
                        quantity: detailQuantity,
                      },
                    });

                    const phoneNumber = "918722856695";

                    const total = selectedProduct.price * detailQuantity;


                    const productLink = `${window.location.origin}${window.location.pathname}?product=${selectedProduct.id}`;

                    const message = `Hello 365 DAYS!

I would like to book this product:

Product: ${selectedProduct.name}
Category: ${selectedProduct.category}
Price: ₹${Number(selectedProduct.price || 0).toLocaleString("en-IN")}
Size: ${detailSize}
Quantity: ${detailQuantity}
Total: ₹${Number(total || 0).toLocaleString("en-IN")}

Product Link: ${productLink}

Please confirm availability and delivery details.`;

                    const whatsappURL = `https://wa.me/${phoneNumber}?text=${encodeURIComponent(message)}`;

                    window.open(whatsappURL, "_blank");
                  }}
                >
                  BOOK DIRECTLY ON WHATSAPP
                </button>


                <p className="detail-trust">
                  365 DAYS — STYLE WITHOUT SEASON
                </p>
              </div>
            </div>


            <section className="detail-reviews">
              <p className="shop-eyebrow">CUSTOMER EXPERIENCE</p>
              <h2>SHARE YOUR EXPERIENCE</h2>

              <div className="review-summary">
                <span>★ ★ ★ ★ ★</span>
                <p>YOUR EXPERIENCE MATTERS TO US</p>
              </div>

              <div className="review-form">
                <h3>WRITE A REVIEW</h3>

                <label>Your Rating</label>
                <div className="review-stars">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setReviewRating(star)}
                      className={star <= reviewRating ? "selected" : ""}
                    >
                      ★
                    </button>
                  ))}
                </div>

                <input
                  type="text"
                  placeholder="Your name"
                  value={reviewName}
                  onChange={(e) => setReviewName(e.target.value)}
                />

                <textarea
                  placeholder="Share your experience..."
                  value={reviewText}
                  onChange={(e) => setReviewText(e.target.value)}
                />

                <button
                  className="review-submit"
                  onClick={() => {
                    if (!reviewName.trim() || !reviewText.trim()) {
                      alert("Please enter your name and review.");
                      return;
                    }

                    setCustomerReviews((reviews) => [
                      {
                        name: reviewName.trim(),
                        rating: reviewRating,
                        text: reviewText.trim(),
                      },
                      ...reviews,
                    ]);

                    setReviewName("");
                    setReviewText("");
                    setReviewRating(5);
                    alert("Thank you for sharing your experience!");
                  }}
                >
                  SUBMIT REVIEW
                </button>
              </div>

              <div className="customer-review-list">
                {customerReviews.map((review, index) => (
                  <article key={index}>
                    <h3>{review.name}</h3>
                    <p className="review-star-display">
                      {"★ ".repeat(review.rating)}
                    </p>
                    <p>{review.text}</p>
                  </article>
                ))}
              </div>
            </section>



            <section className="detail-related">
              <p className="shop-eyebrow">CURATED FOR YOU</p>
              <h2>COMPLETE YOUR LOOK</h2>
              <p className="related-subtitle">
                Explore more styles from our collection.
              </p>

              <div className="detail-related-grid">
                {products
                  .filter(
                    (item) =>
                      item.category === selectedProduct.category &&
                      item.id !== selectedProduct.id
                  )
                  .slice(0, 4)
                  .map((item) => (
                    <article
                      key={item.id}
                      onClick={() => {
                        setSelectedProduct(item);
                        setDetailSize(item.sizes[0]);
                        setDetailQuantity(1);
                        setActivePhoto(0);
                        setZoomScale(1);
                        setIsPreviewOpen(false);

                        window.history.pushState(
                          {},
                          "",
                          `?product=${item.id}`
                        );

                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                    >
                      <div className="related-image-wrap">
                        <img src={item.image} alt={item.name} />

                        <span className="related-view-label">
                          VIEW PRODUCT ↗
                        </span>
                      </div>

                      <div className="related-product-info">
                        <p>{item.category}</p>
                        <h3>{item.name}</h3>
                        <span>
                          ₹{item.price.toLocaleString("en-IN")}
                        </span>
                      </div>
                    </article>
                  ))}
              </div>
            </section>

            <section className="detail-about">
              <p className="shop-eyebrow">THE 365 DAYS EXPERIENCE</p>
              <h2>STYLE WITHOUT SEASON.</h2>
              <p>
                Discover modern menswear, from everyday essentials
                to refined styles. Made for every version of you.
              </p>
            </section>

            <section className="detail-categories">
              <p className="shop-eyebrow">EXPLORE MORE</p>
              <h2>OUR COLLECTIONS</h2>
              <div>
                {categories.map((category) => (
                  <button
                    key={category.name}
                    onClick={() => {
                      setSelectedCategory(category.name);
                      setSelectedSize(null);
                      setSelectedProduct(null);
                      setIsShopOpen(true);
                    }}
                  >
                    {category.name} ↗
                  </button>
                ))}
              </div>
            </section>
          </div>
        )
      }


      {
        isCartOpen && (
          <div
            className="cart-overlay"
            onClick={() => setIsCartOpen(false)}
          >
            <aside
              className="cart-drawer"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="cart-header">
                <div>
                  <p>365 DAYS / YOUR SELECTION</p>
                  <h2>YOUR CART ({cartCount})</h2>
                </div>

                <button
                  className="cart-close"
                  onClick={() => setIsCartOpen(false)}
                >
                  ×
                </button>
              </div>

              <div className="cart-items">
                {cartItems.length > 0 ? (
                  cartItems.map((item) => (
                    <article
                      className="cart-item"
                      key={`${item.id}-${item.selectedSize}`}
                    >
                      <img src={item.image} alt={item.name} />

                      <div className="cart-item-details">
                        <h3>{item.name}</h3>
                        <p>SIZE: {item.selectedSize}</p>
                        <strong>
                          ₹{item.price.toLocaleString("en-IN")}
                        </strong>

                        <div className="cart-item-actions">
                          <div className="quantity-control">
                            <button
                              onClick={() =>
                                updateQuantity(item.id, item.selectedSize, -1)
                              }
                            >
                              −
                            </button>

                            <span>{item.quantity}</span>

                            <button
                              onClick={() =>
                                updateQuantity(item.id, item.selectedSize, 1)
                              }
                            >
                              +
                            </button>
                          </div>

                          <button
                            className="cart-remove"
                            onClick={() =>
                              removeFromCart(item.id, item.selectedSize)
                            }
                          >
                            REMOVE
                          </button>
                        </div>
                      </div>
                    </article>
                  ))
                ) : (
                  <div className="cart-empty">
                    <ShoppingBag size={35} />
                    <h3>YOUR CART IS EMPTY</h3>
                    <p>Discover something that defines your style.</p>
                    <button onClick={() => setIsCartOpen(false)}>
                      CONTINUE SHOPPING
                    </button>
                  </div>
                )}
              </div>

              {cartItems.length > 0 && (
                <div className="cart-footer">
                  <div className="cart-subtotal">
                    <span>SUBTOTAL</span>
                    <strong>
                      ₹{Number(cartSubtotal || 0).toLocaleString("en-IN")}
                    </strong>
                  </div>

                  <p>Shipping and other charges calculated separately.</p>


                  <button
                    className="cart-checkout"
                    onClick={() => {
                      if (cartItems.length === 0) {
                        alert("Your cart is empty.");
                        return;
                      }

                      const phoneNumber = "918722856695";


                      const orderDetails = cartItems
                        .map((item, index) => {
                          const productLink = `${window.location.origin}${window.location.pathname}?product=${item.id}`;

                          return `${index + 1}. ${item.name}
Category: ${item.category}
Size: ${item.selectedSize}
Quantity: ${item.quantity}
Price: ₹${item.price.toLocaleString("en-IN")}
Subtotal: ₹${(item.price * item.quantity).toLocaleString("en-IN")}
Product Link: ${productLink}`;
                        })
                        .join("\n\n");

                      const message = `Hello 365 DAYS!

I would like to place an order.

ORDER DETAILS:

${orderDetails}

------------------------
Total Items: ${cartItems.reduce(
                        (total, item) => total + item.quantity,
                        0
                      )}
Grand Total: ₹${Number(cartSubtotal || 0).toLocaleString("en-IN")}

Please confirm availability and delivery details.

Thank you!`;

                      const whatsappURL = `https://wa.me/${phoneNumber}?text=${encodeURIComponent(message)}`;

                      window.open(whatsappURL, "_blank");
                    }}
                  >
                    PROCEED TO CHECKOUT
                    <ShoppingBag size={17} />
                  </button>


                  <button
                    className="cart-continue"
                    onClick={() => setIsCartOpen(false)}
                  >
                    CONTINUE SHOPPING
                  </button>
                </div>
              )}
            </aside>
          </div>
        )
      }

    </main >
  );
}

export default App;
