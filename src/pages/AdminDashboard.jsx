import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { getRegisteredUsers } from "../utils/registeredUserStorage";
import "./AdminDashboard.css";

const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(amount);

export default function AdminDashboard() {
  const [products, setProducts] = useState([]);
  const [users, setUsers] = useState([]);
  const [activeView, setActiveView] = useState("products");
  const [isLoadingProducts, setIsLoadingProducts] = useState(true);
  const [productsError, setProductsError] = useState("");
  const [usersError, setUsersError] = useState("");
  const [notice, setNotice] = useState("");
  const [deletingProductId, setDeletingProductId] = useState(null);

  useEffect(() => {
    let isActive = true;

    async function loadProducts() {
      try {
        const response = await fetch(`${API_BASE_URL}/api/products_all`);
        const responseText = await response.text();
        let result;

        try {
          result = responseText ? JSON.parse(responseText) : null;
        } catch {
          throw new Error(`Products API returned invalid data (HTTP ${response.status}).`);
        }

        if (!response.ok) {
          throw new Error(result?.message || `Products load failed (HTTP ${response.status}).`);
        }

        if (!Array.isArray(result)) {
          throw new Error("Products API returned an invalid list.");
        }

        if (isActive) {
          setProducts(result);
        }
      } catch (error) {
        if (isActive) {
          setProductsError(
            error instanceof Error ? error.message : "Products load failed."
          );
        }
      } finally {
        if (isActive) {
          setIsLoadingProducts(false);
        }
      }
    }

    loadProducts();

    try {
      setUsers(getRegisteredUsers());
    } catch {
      setUsersError("Registered people load नहीं हुए। Browser storage में data जाँचें।");
    }

    return () => {
      isActive = false;
    };
  }, []);

  const stats = useMemo(() => {
    const totalQuantity = products.reduce(
      (total, product) => total + (Number(product.qtyKg) || 0),
      0
    );
    const totalPrice = products.reduce(
      (total, product) => total + (Number(product.pricePerKg) || 0),
      0
    );
    const locations = new Set(
      products.map((product) => product.village?.trim().toLowerCase()).filter(Boolean)
    );

    return {
      totalProducts: products.length,
      totalQuantity,
      averagePrice: products.length ? totalPrice / products.length : 0,
      totalLocations: locations.size,
    };
  }, [products]);

  const handleRemove = async (product) => {
    if (!window.confirm(`Remove "${product.crop}" from listings?`)) {
      return;
    }

    setProductsError("");
    setNotice("");
    setDeletingProductId(product.id);

    try {
      const token = localStorage.getItem("access_token");
      if (!token) {
        throw new Error("Please log in to remove a product.");
      }

      const response = await fetch(`${API_BASE_URL}/api/products/${product.id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const responseText = await response.text();
      let result;

      try {
        result = responseText ? JSON.parse(responseText) : null;
      } catch {
        throw new Error(`Delete API returned invalid data (HTTP ${response.status}).`);
      }

      if (!response.ok) {
        throw new Error(result?.message || `Product removal failed (HTTP ${response.status}).`);
      }

      setProducts((currentProducts) =>
        currentProducts.filter((item) => item.id !== product.id)
      );
      setNotice(result?.message || "Product removed.");
    } catch (error) {
      setProductsError(
        error instanceof Error ? error.message : "Product removal failed."
      );
    } finally {
      setDeletingProductId(null);
    }
  };

  return (
    <main className="admin-page">
      <header className="admin-header">
        <div>
          <Link className="admin-brand" to="/">UpajInfo</Link>
          <h1>Admin Dashboard</h1>
          <p>Product listings का overview और management।</p>
        </div>
        <nav className="admin-nav" aria-label="Admin navigation">
          <button
            className={activeView === "products" ? "selected" : ""}
            type="button"
            aria-pressed={activeView === "products"}
            onClick={() => setActiveView("products")}
          >
            Listed Products ({products.length})
          </button>
          <button
            className={activeView === "users" ? "selected" : ""}
            type="button"
            aria-pressed={activeView === "users"}
            onClick={() => setActiveView("users")}
          >
            Registered People ({users.length})
          </button>
          <Link to="/">Home</Link>
        </nav>
      </header>

      {activeView === "products" && (
        <>
          <section className="admin-stats" aria-label="Product summary">
            <article className="admin-stat-card">
              <span>Total products</span>
              <strong>{stats.totalProducts}</strong>
            </article>
            <article className="admin-stat-card">
              <span>Quantity listed</span>
              <strong>{stats.totalQuantity.toLocaleString("en-IN")} kg</strong>
            </article>
            <article className="admin-stat-card">
              <span>Average price</span>
              <strong>{formatCurrency(stats.averagePrice)} / kg</strong>
            </article>
            <article className="admin-stat-card">
              <span>Locations</span>
              <strong>{stats.totalLocations}</strong>
            </article>
          </section>

          <section className="admin-listings">
            <div className="admin-listings-heading">
              <div>
                <h2>All listed products</h2>
                <p>सभी uploaded products यहाँ दिखाई देंगे।</p>
              </div>
              <Link className="admin-upload-link" to="/products/new">+ Add product</Link>
            </div>

            {productsError && <p className="admin-error" role="alert">{productsError}</p>}
            {notice && <p className="admin-notice" role="status">{notice}</p>}
            {isLoadingProducts ? (
              <p role="status">Products load हो रहे हैं...</p>
            ) : !productsError && products.length === 0 ? (
              <div className="admin-empty">
                <p>अभी कोई product listing नहीं है।</p>
                <Link to="/products/new">पहला product upload करें</Link>
              </div>
            ) : products.length > 0 ? (
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th scope="col">Product</th>
                      <th scope="col">Farmer</th>
                      <th scope="col">Location</th>
                      <th scope="col">Price</th>
                      <th scope="col">Quantity</th>
                      <th scope="col"><span className="visually-hidden">Actions</span></th>
                    </tr>
                  </thead>
                  <tbody>
                    {products.map((product) => (
                      <tr key={product.id}>
                        <td data-label="Product">{product.crop}</td>
                        <td data-label="Farmer">{product.farmer}</td>
                        <td data-label="Location">{product.village}</td>
                        <td data-label="Price">{formatCurrency(Number(product.pricePerKg) || 0)} / kg</td>
                        <td data-label="Quantity">{Number(product.qtyKg) || 0} kg</td>
                        <td data-label="Actions">
                          <button
                            className="admin-remove-button"
                            type="button"
                            onClick={() => handleRemove(product)}
                            disabled={deletingProductId !== null}
                            aria-label={`Remove ${product.crop}`}
                          >
                            {deletingProductId === product.id ? "Removing..." : "Remove"}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}
          </section>
        </>
      )}

      {activeView === "users" && (
        <section className="admin-listings">
          <div className="admin-listings-heading">
            <div>
              <h2>Registered People</h2>
              <p>इस browser पर register किए गए लोगों के नाम।</p>
            </div>
          </div>

          {usersError && <p className="admin-error" role="alert">{usersError}</p>}
          {!usersError && users.length === 0 ? (
            <div className="admin-empty">
              <p>अभी कोई registration नहीं है।</p>
            </div>
          ) : users.length > 0 ? (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th scope="col">Name</th>
                    <th scope="col">Occupation</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((user) => (
                    <tr key={user.id}>
                      <td data-label="Name">{user.name}</td>
                      <td data-label="Occupation">
                        {user.occupation === "farmer" ? "Farmer" : "Other"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
        </section>
      )}
    </main>
  );
}
