
import { useEffect, useState } from "react";
import "./reviews.css";

interface Review {
  id: number;
  customer_name: string;
  product_name: string | null;
  rating: number;
  review_text: string | null;
  is_approved: boolean;
  created_at: string;
}

export default function Reviews() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);

  const token = localStorage.getItem("adminToken");

  const fetchReviews = async () => {
    try {
      const response = await fetch(
        `${import.meta.env.VITE_API_URL}/api/admin/reviews`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      const data = await response.json();

      if (response.ok && data.success) {
        setReviews(data.reviews);
      }
    } catch (error) {
      console.error("Reviews error:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReviews();
  }, []);

  const updateApproval = async (id: number, is_approved: boolean) => {
    const response = await fetch(
      `${import.meta.env.VITE_API_URL}/api/admin/reviews/${id}/approval`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ is_approved }),
      }
    );

    const data = await response.json();

    if (response.ok && data.success) {
      fetchReviews();
    } else {
      alert(data.message || "Unable to update review.");
    }
  };

  const deleteReview = async (id: number) => {
    if (!window.confirm("Permanently delete this review?")) return;

    const response = await fetch(
      `${import.meta.env.VITE_API_URL}/api/admin/reviews/${id}`,
      {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      }
    );

    const data = await response.json();

    if (response.ok && data.success) {
      fetchReviews();
    } else {
      alert(data.message || "Unable to delete review.");
    }
  };

  if (loading) return <p>Loading reviews...</p>;

  return (
    <div className="reviews-admin">
      <h2>Customer Reviews</h2>
      <p>Manage and approve customer feedback.</p>

      <div className="reviews-summary">
        <div>
          <span>Total Reviews</span>
          <h3>{reviews.length}</h3>
        </div>
        <div>
          <span>Approved</span>
          <h3>{reviews.filter((r) => r.is_approved).length}</h3>
        </div>
        <div>
          <span>Pending</span>
          <h3>{reviews.filter((r) => !r.is_approved).length}</h3>
        </div>
      </div>

      {reviews.length === 0 ? (
        <p>No customer reviews yet.</p>
      ) : (
        reviews.map((review) => (
          <div className="review-admin-card" key={review.id}>
            <div className="review-admin-top">
              <div>
                <h3>{review.customer_name}</h3>
                <small>{review.product_name || "General Review"}</small>
              </div>

              <span className={review.is_approved ? "review-approved" : "review-pending"}>
                {review.is_approved ? "APPROVED" : "PENDING"}
              </span>
            </div>

            <div className="review-stars">
              {"★".repeat(Math.max(0, Math.min(5, review.rating)))}
              {"☆".repeat(5 - Math.max(0, Math.min(5, review.rating)))}
            </div>

            <p>{review.review_text || "No written feedback."}</p>

            <small>
              {new Date(review.created_at).toLocaleDateString("en-IN")}
            </small>

            <div className="review-admin-actions">
              <button
                onClick={() => updateApproval(review.id, !review.is_approved)}
              >
                {review.is_approved ? "HIDE REVIEW" : "APPROVE REVIEW"}
              </button>

              <button
                className="review-delete"
                onClick={() => deleteReview(review.id)}
              >
                DELETE
              </button>
            </div>
          </div>
        ))
      )}
    </div>
  );
}
