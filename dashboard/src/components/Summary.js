import React, { useContext, useEffect, useState } from "react";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import {
  calculateHoldingsSummary,
  formatCompactCurrency,
} from "../utils/portfolio";
import GeneralContext from "./GeneralContext";

const DEFAULT_FUNDS = {
  availableBalance: 0,
  usedMargin: 0,
  openingBalance: 0,
};

const Summary = () => {
  const { user } = useAuth();
  const { refreshVersion } = useContext(GeneralContext);
  const [holdings, setHoldings] = useState([]);
  const [funds, setFunds] = useState(DEFAULT_FUNDS);

  useEffect(() => {
    api
      .get("/allHoldings")
      .then((res) => setHoldings(res.data || []))
      .catch(() => setHoldings([]));

    api
      .get("/funds")
      .then((res) => setFunds(res.data?.funds || DEFAULT_FUNDS))
      .catch(() => setFunds(DEFAULT_FUNDS));
  }, [refreshVersion]);

  const { count, totalInvestment, currentValue, pnl, pnlPercent } =
    calculateHoldingsSummary(holdings);

  const pnlClass = pnl > 0 ? "profit" : pnl < 0 ? "loss" : "";
  const pnlSign = pnl > 0 ? "+" : "";

  return (
    <>
      <div className="username">
        <h6>Hi, {user?.username || "User"}!</h6>
        <hr className="divider" />
      </div>

      <div className="section">
        <span>
          <p>Equity</p>
        </span>

        <div className="data">
          <div className="first">
            <h3>{formatCompactCurrency(funds.availableBalance)}</h3>
            <p>Margin available</p>
          </div>
          <hr />

          <div className="second">
            <p>
              Margins used <span>{formatCompactCurrency(funds.usedMargin)}</span>{" "}
            </p>
            <p>
              Opening balance{" "}
              <span>{formatCompactCurrency(funds.openingBalance)}</span>{" "}
            </p>
          </div>
        </div>
        <hr className="divider" />
      </div>

      <div className="section">
        <span>
          <p>Holdings ({count})</p>
        </span>

        <div className="data">
          <div className="first">
            <h3 className={pnlClass}>
              {formatCompactCurrency(pnl)}{" "}
              <small>
                {pnlSign}
                {pnlPercent.toFixed(2)}%
              </small>{" "}
            </h3>
            <p>P&L</p>
          </div>
          <hr />

          <div className="second">
            <p>
              Current Value <span>{formatCompactCurrency(currentValue)}</span>{" "}
            </p>
            <p>
              Investment <span>{formatCompactCurrency(totalInvestment)}</span>{" "}
            </p>
          </div>
        </div>
        <hr className="divider" />
      </div>
    </>
  );
};

export default Summary;
