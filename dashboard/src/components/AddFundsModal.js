import React, { useState } from "react";
import api from "../api/axios";
import { formatCurrency } from "../utils/portfolio";

const QUICK_AMOUNTS = [500, 1000, 5000, 10000];

const AddFundsModal = ({
  isOpen,
  onClose,
  availableBalance = 0,
  onFundsAdded,
}) => {
  const [amount, setAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("upi");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleQuickAdd = (value) => {
    const current = Number(amount) || 0;
    setAmount(String(current + value));
    if (error) setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (paymentMethod === "razorpay") {
      setError(
        "Razorpay checkout will be enabled soon. Please choose Instant UPI / Direct Credit for now."
      );
      return;
    }

    const parsedAmount = Number(amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError("Please enter a valid amount greater than ₹0.");
      return;
    }

    setError("");
    setSubmitting(true);
    try {
      const res = await api.post("/funds/add", {
        amount: Number(parsedAmount.toFixed(2)),
        paymentMethod,
      });
      setAmount("");
      if (onFundsAdded) {
        onFundsAdded(res.data.funds, res.data.message);
      }
      onClose();
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to add funds. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-funds-title"
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "rgba(0, 0, 0, 0.45)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 1200,
        padding: "16px",
      }}
      onClick={onClose}
    >
      <div
        style={{
          width: "100%",
          maxWidth: "420px",
          backgroundColor: "#fff",
          borderRadius: "6px",
          boxShadow: "0 8px 28px rgba(0, 0, 0, 0.18)",
          overflow: "hidden",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            backgroundColor: "#4caf50",
            color: "#fff",
            padding: "16px 20px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div>
            <h4 id="add-funds-title" style={{ margin: 0, fontWeight: 500 }}>
              Add Funds
            </h4>
            <small style={{ opacity: 0.9 }}>
              Available balance: ₹{formatCurrency(availableBalance)}
            </small>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            style={{
              background: "none",
              border: "none",
              color: "#fff",
              fontSize: "1.25rem",
              cursor: "pointer",
              lineHeight: 1,
            }}
          >
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ padding: "20px" }}>
          <div style={{ marginBottom: "14px" }}>
            <label
              htmlFor="add-funds-amount"
              style={{
                display: "block",
                fontSize: "0.85rem",
                color: "#555",
                marginBottom: "6px",
              }}
            >
              Amount (₹)
            </label>
            <input
              id="add-funds-amount"
              type="number"
              min="1"
              step="0.01"
              placeholder="Enter amount (e.g. 5000)"
              value={amount}
              onChange={(e) => {
                setAmount(e.target.value);
                if (error) setError("");
              }}
              required
              style={{
                width: "100%",
                padding: "10px 12px",
                border: "1px solid #d9d9d9",
                borderRadius: "4px",
                fontSize: "1rem",
                boxSizing: "border-box",
              }}
            />
          </div>

          <div
            style={{
              display: "flex",
              gap: "8px",
              flexWrap: "wrap",
              marginBottom: "16px",
            }}
          >
            {QUICK_AMOUNTS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => handleQuickAdd(preset)}
                style={{
                  padding: "5px 10px",
                  border: "1px solid #d0d7de",
                  borderRadius: "4px",
                  backgroundColor: "#f8f9fa",
                  color: "#333",
                  fontSize: "0.8rem",
                  cursor: "pointer",
                }}
              >
                +₹{preset.toLocaleString("en-IN")}
              </button>
            ))}
          </div>

          <div style={{ marginBottom: "16px" }}>
            <p
              style={{
                margin: "0 0 8px",
                fontSize: "0.85rem",
                color: "#555",
              }}
            >
              Payment Method
            </p>

            <label
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                padding: "9px 10px",
                border:
                  paymentMethod === "upi"
                    ? "1px solid #4caf50"
                    : "1px solid #e0e0e0",
                borderRadius: "4px",
                marginBottom: "8px",
                cursor: "pointer",
                fontSize: "0.85rem",
              }}
            >
              <input
                type="radio"
                name="paymentMethod"
                value="upi"
                checked={paymentMethod === "upi"}
                onChange={() => {
                  setPaymentMethod("upi");
                  setError("");
                }}
              />
              <span>Instant UPI / Direct Wallet Credit</span>
            </label>

            <label
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "9px 10px",
                border:
                  paymentMethod === "razorpay"
                    ? "1px solid #4184f3"
                    : "1px solid #e0e0e0",
                borderRadius: "4px",
                cursor: "pointer",
                fontSize: "0.85rem",
                color: "#555",
              }}
            >
              <span style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <input
                  type="radio"
                  name="paymentMethod"
                  value="razorpay"
                  checked={paymentMethod === "razorpay"}
                  onChange={() => {
                    setPaymentMethod("razorpay");
                    setError("");
                  }}
                />
                <span>Razorpay (Cards, UPI, NetBanking)</span>
              </span>
              <span
                style={{
                  fontSize: "0.7rem",
                  backgroundColor: "#e8f0fe",
                  color: "#1a73e8",
                  padding: "2px 6px",
                  borderRadius: "3px",
                }}
              >
                Coming soon
              </span>
            </label>
          </div>

          {error && (
            <div
              role="alert"
              style={{
                backgroundColor: "#fdecea",
                color: "#c62828",
                border: "1px solid #f5c2c0",
                borderRadius: "4px",
                padding: "8px 10px",
                fontSize: "0.82rem",
                marginBottom: "14px",
              }}
            >
              {error}
            </div>
          )}

          <div
            style={{
              display: "flex",
              justifyContent: "flex-end",
              gap: "8px",
            }}
          >
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="btn btn-grey"
              style={{ border: "none", cursor: "pointer" }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || paymentMethod === "razorpay"}
              className="btn btn-green"
              style={{
                border: "none",
                cursor:
                  submitting || paymentMethod === "razorpay"
                    ? "not-allowed"
                    : "pointer",
                opacity: submitting || paymentMethod === "razorpay" ? 0.65 : 1,
              }}
            >
              {submitting ? "Adding..." : "Add Money"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddFundsModal;
