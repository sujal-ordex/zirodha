class InsufficientFundsError extends Error {
  constructor(requiredAmount, availableBalance, action = "complete this transaction") {
    const reqFormatted = Number(requiredAmount || 0).toFixed(2);
    const availFormatted = Number(availableBalance || 0).toFixed(2);
    super(
      `Insufficient funds to ${action}: required ₹${reqFormatted}, available ₹${availFormatted}. Please add funds to your account.`
    );
    this.name = "InsufficientFundsError";
    this.status = 400;
    this.code = "INSUFFICIENT_FUNDS";
    this.requiredAmount = Number(requiredAmount || 0);
    this.availableBalance = Number(availableBalance || 0);
  }
}

module.exports = { InsufficientFundsError };
