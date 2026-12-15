import React, { useContext, useEffect, useState } from "react";

import api from "../api/axios";
import {
  calculateHoldingsSummary,
  formatCurrency,
  splitCurrencyParts,
} from "../utils/portfolio";
import GeneralContext from "./GeneralContext";

const Holdings = () => {
  const [allHoldings, setAllHoldings] = useState([]);
  const { refreshVersion } = useContext(GeneralContext);

  useEffect(() => {
    api.get("/allHoldings").then((res) => {
      setAllHoldings(res.data || []);
    });
  }, [refreshVersion]);

  const { count, totalInvestment, currentValue, pnl, pnlPercent } =
    calculateHoldingsSummary(allHoldings);

  const investmentParts = splitCurrencyParts(totalInvestment);
  const currentValueParts = splitCurrencyParts(currentValue);
  const pnlSign = pnl > 0 ? "+" : "";
  const pnlClass = pnl > 0 ? "profit" : pnl < 0 ? "loss" : "";

  return (
    <>
      <h3 className="title">Holdings ({count})</h3>

      <div className="order-table">
        <table>
          <thead>
            <tr>
              <th>Instrument</th>
              <th>Qty.</th>
              <th>Avg. cost</th>
              <th>LTP</th>
              <th>Cur. val</th>
              <th>P&L</th>
              <th>Net chg.</th>
              <th>Day chg.</th>
            </tr>
          </thead>
          <tbody>
            {allHoldings.map((stock, index) => {
              const qty = Number(stock.qty || 0);
              const avg = Number(stock.avg || 0);
              const price = Number(stock.price || 0);
              const curValue = price * qty;
              const stockPnl = curValue - avg * qty;
              const isProfit = stockPnl >= 0.0;
              const profClass = isProfit ? "profit" : "loss";
              const dayClass = stock.isLoss ? "loss" : "profit";

              return (
                <tr key={stock._id || stock.name || index}>
                  <td>{stock.name}</td>
                  <td>{qty}</td>
                  <td>{avg.toFixed(2)}</td>
                  <td>{price.toFixed(2)}</td>
                  <td>{curValue.toFixed(2)}</td>
                  <td className={profClass}>{stockPnl.toFixed(2)}</td>
                  <td className={profClass}>{stock.net || "+0.00%"}</td>
                  <td className={dayClass}>{stock.day || "+0.00%"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="row">
        <div className="col">
          <h5>
            {investmentParts.integerPart}.<span>{investmentParts.decimalPart}</span>{" "}
          </h5>
          <p>Total investment</p>
        </div>
        <div className="col">
          <h5>
            {currentValueParts.integerPart}.<span>{currentValueParts.decimalPart}</span>{" "}
          </h5>
          <p>Current value</p>
        </div>
        <div className="col">
          <h5 className={pnlClass}>
            {formatCurrency(pnl)} ({pnlSign}
            {pnlPercent.toFixed(2)}%)
          </h5>
          <p>P&L</p>
        </div>
      </div>
    </>
  );
};

export default Holdings;
