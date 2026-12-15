const { FundsModel } = require("../model/FundsModel");

function formatFunds(fundsDoc) {
  return {
    availableBalance: Number((fundsDoc?.availableBalance || 0).toFixed(2)),
    usedMargin: Number((fundsDoc?.usedMargin || 0).toFixed(2)),
    openingBalance: Number((fundsDoc?.openingBalance || 0).toFixed(2)),
    totalPayin: Number((fundsDoc?.totalPayin || 0).toFixed(2)),
    totalPayout: Number((fundsDoc?.totalPayout || 0).toFixed(2)),
  };
}

async function getOrCreateUserFunds(userId) {
  const existing = await FundsModel.findOne({ user: userId });
  if (existing) {
    return existing;
  }
  return new FundsModel({
    user: userId,
    availableBalance: 0,
    usedMargin: 0,
    openingBalance: 0,
    totalPayin: 0,
    totalPayout: 0,
  });
}

module.exports = { formatFunds, getOrCreateUserFunds };
