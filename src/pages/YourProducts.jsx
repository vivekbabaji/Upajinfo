
import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import "./ProductPages.css";

const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

export default function YourProducts() {
  const [products, setProducts] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const location = useLocation();
  
const handleDelete = async (productId) => {
  const confirmDelete = window.confirm(
    "Kya aap sach mein ye fasal delete karna chahte hain?"
  );

  if (!confirmDelete) return;

  try {
    const token = localStorage.getItem("access_token");

    const response = await fetch(`${API_BASE_URL}/api/products/${productId}`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json"
      }
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Product delete nahi hua.");
    }

    // UI se bhi product remove karo
    setProducts((prevProducts) =>
      prevProducts.filter((product) => product.id !== productId)
    );

  } catch (error) {
    alert(error.message);
  }
};

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        setLoading(true);
        setError("");

        // Get logged-in user's access token
        const token = localStorage.getItem("access_token");

        if (!token) {
          throw new Error("Please login first.");
        }

        // API request
        const response = await fetch(`${API_BASE_URL}/api/products`, {
          method: "GET",
          headers: {
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json"
          }
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Products load nahi hue.");
        }

        setProducts(data);

      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, []);

  return (
    <main className="product-page">

      <header className="product-page-header">
        <div>
          <Link className="product-brand" to="/">UpajInfo</Link>
          <h1>Your Products</h1>
          <p>आपके द्वारा upload किए गए products।</p>
        </div>

        <Link
          className="product-primary-button product-upload-link"
          to="/products/new"
        >
          + Upload New Product
        </Link>
      </header>

      {location.state?.notice && (
        <p className="product-notice" role="status">
          {location.state.notice}
        </p>
      )}

      {loading ? (
        <p>Loading products...</p>
      ) : error ? (
        <p className="product-error" role="alert">{error}</p>
      ) : products.length === 0 ? (
        <section className="product-empty">
          <h2>अभी कोई product upload नहीं किया है</h2>
          <p>अपनी फसल की जानकारी जोड़ें और उसे यहाँ देखें।</p>
          <Link className="product-primary-button" to="/products/new">
            Upload Your First Product
          </Link>
        </section>
      ) : (
     
<section className="product-grid" aria-label="Your uploaded products">

  {products.map((product) => (
    <article className="product-listing-card" key={product.id}>

      <div className="product-listing-heading">
        <h2>{product.name}</h2>
        <strong>₹{product.price}/kg</strong>
      </div>

      <p><span>Location:</span> {product.location}</p>
      <p><span>Quantity:</span> {product.quantity} kg</p>

      {product.description && (
        <p>{product.description}</p>
      )}

      <small>
        Uploaded {new Date(product.createdAt).toLocaleDateString()}
      </small>

      <button
        className="product-delete-button"
        onClick={() => handleDelete(product.id)}
        type="button"
      >
        <span>🗑</span> Delete Product
      </button>

    </article>
  ))}

</section>

      )}

    </main>
  );
}
