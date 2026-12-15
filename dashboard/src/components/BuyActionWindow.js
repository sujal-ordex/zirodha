import React, { useContext, useEffect, useState } from "react";
import { Link } from "react-router-dom";

import api from "../api/axios";
import { watchlist } from "../Data/data";
import { formatCurrency } from "../utils/portfolio";
import GeneralContext from "./GeneralContext";

import "./BuyActionWindow.css";

const BuyActionWindow = ({ uid, mode = "BUY" }) => {
  const generalContext = useContext(GeneralContext);
  const matchedStock = watchlist.find((item) => item.name === uid);

  const [stockQuantity, setStockQuantity] = useState("1");
  const [stockPrice, setStockPrice] = useState(
    matchedStock ? String(matchedStock.price) : ""
  );
  const [availableBalance, setAvailableBalance] = useState(0);
  const [fundsLoaded, setFundsLoaded] = useState(false);
  const [error, setError] = useState("");
  const [isInsufficientFunds, setIsInsufficientFunds] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const stock = watchlist.find((item) => item.name === uid);
    setStockQuantity("1");
    setStockPrice(stock ? String(stock.price) : "");
    setError("");
    setIsInsufficientFunds(false);
  }, [uid, mode]);

  useEffect(() => {
    let active = true;
    api
      .get("/funds")
      .then((res) => {
        if (active) {
          setAvailableBalance(res.data?.funds?.availableBalance ?? 0);
          setFundsLoaded(true);
        }
      })
      .catch(() => {
        if (active) {
          setAvailableBalance(0);
          setFundsLoaded(true);
        }
      });
    return () => {
      active = false;
    };
  }, [uid, mode]);

  const parsedQty = Number(stockQuantity);
  const parsedPrice = Number(stockPrice);
  const isValidOrder =
    Number.isInteger(parsedQty) &&
    parsedQty >= 1 &&
    Number.isFinite(parsedPrice) &&
    parsedPrice > 0;
  const orderAmount = isValidOrder
    ? Number((parsedQty * parsedPrice).toFixed(2))
    : 0;
  const isSell = mode === "SELL";

  const validateInputs = () => {
    if (!Number.isInteger(parsedQty) || parsedQty < 1) {
      return { message: "Quantity must be a whole number of at least 1." };
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      return { message: "Price / amount must be greater than 0." };
    }
    if (!isSell && fundsLoaded && orderAmount > availableBalance) {
      return {
        message: `Insufficient funds: required ₹${formatCurrency(
          orderAmount
        )}, available ₹${formatCurrency(availableBalance)}.`,
        insufficient: true,
      };
    }
    return { message: "" };
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validation = validateInputs();
    if (validation.message) {
      setError(validation.message);
      setIsInsufficientFunds(Boolean(validation.insufficient));
      return;
    }

    setError("");
    setIsInsufficientFunds(false);
    setSubmitting(true);
    try {
      await api.post("/addOrder", {
        name: uid,
        qty: parsedQty,
        price: Number(parsedPrice.toFixed(2)),
        mode,
      });
      generalContext.notifyOrderPlaced();
      generalContext.closeBuyWindow();
    } catch (err) {
      const errData = err.response?.data;
      setError(
        errData?.message ||
          "Could not place order. Please check quantity, price, and available funds."
      );
      setIsInsufficientFunds(errData?.code === "INSUFFICIENT_FUNDS");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelClick = () => {
    generalContext.closeBuyWindow();
  };

  return (
    <div className="container" id="buy-window" draggable="true">
      <div
        className="header"
        style={isSell ? { background: "#ff5722" } : undefined}
      >
        <h3>
          {isSell ? "Sell" : "Buy"} {uid} <span>NSE</span>
        </h3>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="regular-order">
          <div className="inputs">
            <fieldset>
              <legend>Qty.</legend>
              <input
                type="number"
                name="qty"
                id="qty"
                min="1"
                step="1"
                required
                onChange={(e) => {
                  setStockQuantity(e.target.value);
                  if (error) {
                    setError("");
                    setIsInsufficientFunds(false);
                  }
                }}
                value={stockQuantity}
              />
            </fieldset>
            <fieldset>
              <legend>Price</legend>
              <input
                type="number"
                name="price"
                id="price"
                min="0.05"
                step="0.05"
                required
                onChange={(e) => {
                  setStockPrice(e.target.value);
                  if (error) {
                    setError("");
                    setIsInsufficientFunds(false);
                  }
                }}
                value={stockPrice}
              />
            </fieldset>
          </div>

          {error && (
            <div className="order-error" role="alert">
              <span>{error}</span>
              {isInsufficientFunds && (
                <Link
                  to="/funds"
                  onClick={handleCancelClick}
                  style={{
                    marginLeft: "6px",
                    color: "#1565c0",
                    fontWeight: 500,
                    textDecoration: "underline",
                  }}
                >
                  Add Funds
                </Link>
              )}
            </div>
          )}
        </div>

        <div className="buttons">
          <span>
            Margin required ₹{formatCurrency(orderAmount)} · Available ₹
            {formatCurrency(availableBalance)}
          </span>
          <div>
            <button
              type="submit"
              disabled={submitting}
              className={`btn ${isSell ? "btn-orange" : "btn-blue"}`}
            >
              {submitting ? "Placing..." : isSell ? "Sell" : "Buy"}
            </button>
            <button
              type="button"
              className="btn btn-grey"
              onClick={handleCancelClick}
              disabled={submitting}
            >
              Cancel
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};

export default BuyActionWindow;
