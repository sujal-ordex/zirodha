import React, { useCallback, useContext, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";
import { formatCurrency } from "../utils/portfolio";
import AddFundsModal from "./AddFundsModal";
import GeneralContext from "./GeneralContext";

const DEFAULT_FUNDS = {
  availableBalance: 0,
  usedMargin: 0,
  openingBalance: 0,
  totalPayin: 0,
  totalPayout: 0,
};

const Funds = () => {
  const { refreshVersion, notifyOrderPlaced } = useContext(GeneralContext);
  const [funds, setFunds] = useState(DEFAULT_FUNDS);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [showWithdrawForm, setShowWithdrawForm] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [withdrawError, setWithdrawError] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const [withdrawing, setWithdrawing] = useState(false);

  const loadFunds = useCallback(async () => {
    try {
      const res = await api.get("/funds");
      setFunds(res.data?.funds || DEFAULT_FUNDS);
    } catch {
      setFunds(DEFAULT_FUNDS);
    }
  }, []);

  useEffect(() => {
    loadFunds();
  }, [loadFunds, refreshVersion]);

  const handleFundsAdded = (updatedFunds, message) => {
    if (updatedFunds) setFunds(updatedFunds);
    setStatusMessage(message || "Funds added successfully.");
    setWithdrawError("");
    notifyOrderPlaced();
  };

  const handleWithdrawSubmit = async (e) => {
    e.preventDefault();
    const parsedAmount = Number(withdrawAmount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setWithdrawError("Please enter a valid withdrawal amount greater than ₹0.");
      return;
    }
    if (parsedAmount > funds.availableBalance) {
      setWithdrawError(
        `Insufficient funds to withdraw ₹${formatCurrency(
          parsedAmount
        )}. Available balance: ₹${formatCurrency(funds.availableBalance)}.`
      );
      return;
    }

    setWithdrawError("");
    setStatusMessage("");
    setWithdrawing(true);
    try {
      const res = await api.post("/funds/withdraw", {
        amount: Number(parsedAmount.toFixed(2)),
      });
      setFunds(res.data?.funds || funds);
      setWithdrawAmount("");
      setShowWithdrawForm(false);
      setStatusMessage(res.data?.message || "Withdrawal successful.");
      notifyOrderPlaced();
    } catch (err) {
      setWithdrawError(
        err.response?.data?.message ||
          "Withdrawal failed. Please verify your available balance."
      );
    } finally {
      setWithdrawing(false);
    }
  };

  return (
    <>
      <div className="funds">
        <p>Instant, zero-cost fund transfers with UPI </p>
        <button
          type="button"
          className="btn btn-green"
          style={{ border: "none", cursor: "pointer" }}
          onClick={() => {
            setStatusMessage("");
            setIsAddModalOpen(true);
          }}
        >
          Add funds
        </button>
        <button
          type="button"
          className="btn btn-blue"
          style={{ border: "none", cursor: "pointer" }}
          onClick={() => {
            setStatusMessage("");
            setWithdrawError("");
            setShowWithdrawForm((prev) => !prev);
          }}
        >
          Withdraw
        </button>
      </div>

      {statusMessage && (
        <div
          role="status"
          style={{
            marginTop: "14px",
            padding: "10px 14px",
            backgroundColor: "#e8f5e9",
            color: "#2e7d32",
            border: "1px solid #c8e6c9",
            borderRadius: "4px",
            fontSize: "0.85rem",
          }}
        >
          {statusMessage}
        </div>
      )}

      {showWithdrawForm && (
        <form
          onSubmit={handleWithdrawSubmit}
          style={{
            marginTop: "14px",
            padding: "14px 16px",
            border: "1px solid #ddd",
            borderRadius: "4px",
            backgroundColor: "#fafafa",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              flexWrap: "wrap",
            }}
          >
            <label
              htmlFor="withdraw-amount"
              style={{ fontSize: "0.85rem", color: "#555" }}
            >
              Withdraw Amount (₹):
            </label>
            <input
              id="withdraw-amount"
              type="number"
              min="1"
              step="0.01"
              placeholder="Enter amount"
              value={withdrawAmount}
              onChange={(e) => {
                setWithdrawAmount(e.target.value);
                if (withdrawError) setWithdrawError("");
              }}
              style={{
                padding: "7px 10px",
                border: "1px solid #ccc",
                borderRadius: "4px",
                fontSize: "0.9rem",
              }}
            />
            <button
              type="submit"
              disabled={withdrawing}
              className="btn btn-blue"
              style={{ border: "none", cursor: "pointer" }}
            >
              {withdrawing ? "Processing..." : "Confirm Withdraw"}
            </button>
            <button
              type="button"
              className="btn btn-grey"
              style={{ border: "none", cursor: "pointer" }}
              onClick={() => {
                setShowWithdrawForm(false);
                setWithdrawError("");
              }}
            >
              Cancel
            </button>
          </div>
          {withdrawError && (
            <div
              role="alert"
              style={{
                marginTop: "10px",
                padding: "8px 10px",
                backgroundColor: "#fdecea",
                color: "#c62828",
                border: "1px solid #f5c2c0",
                borderRadius: "4px",
                fontSize: "0.82rem",
              }}
            >
              {withdrawError}
            </div>
          )}
        </form>
      )}

      <div className="row">
        <div className="col">
          <span>
            <p>Equity</p>
          </span>

          <div className="table">
            <div className="data">
              <p>Available margin</p>
              <p className="imp colored">
                {formatCurrency(funds.availableBalance)}
              </p>
            </div>
            <div className="data">
              <p>Used margin</p>
              <p className="imp">{formatCurrency(funds.usedMargin)}</p>
            </div>
            <div className="data">
              <p>Available cash</p>
              <p className="imp">{formatCurrency(funds.availableBalance)}</p>
            </div>
            <hr />
            <div className="data">
              <p>Opening Balance</p>
              <p>{formatCurrency(funds.openingBalance)}</p>
            </div>
            <div className="data">
              <p>Payin</p>
              <p>{formatCurrency(funds.totalPayin)}</p>
            </div>
            <div className="data">
              <p>Payout</p>
              <p>{formatCurrency(funds.totalPayout)}</p>
            </div>
            <div className="data">
              <p>SPAN</p>
              <p>0.00</p>
            </div>
            <div className="data">
              <p>Delivery margin</p>
              <p>0.00</p>
            </div>
            <div className="data">
              <p>Exposure</p>
              <p>0.00</p>
            </div>
            <div className="data">
              <p>Options premium</p>
              <p>0.00</p>
            </div>
            <hr />
            <div className="data">
              <p>Collateral (Liquid funds)</p>
              <p>0.00</p>
            </div>
            <div className="data">
              <p>Collateral (Equity)</p>
              <p>0.00</p>
            </div>
            <div className="data">
              <p>Total Collateral</p>
              <p>0.00</p>
            </div>
          </div>
        </div>

        <div className="col">
          <div className="commodity">
            <p>You don't have a commodity account</p>
            <Link to="/funds" className="btn btn-blue">
              Open Account
            </Link>
          </div>
        </div>
      </div>

      <AddFundsModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        availableBalance={funds.availableBalance}
        onFundsAdded={handleFundsAdded}
      />
    </>
  );
};

export default Funds;
