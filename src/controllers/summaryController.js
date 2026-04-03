const Record = require("../models/Record");
const mongoose = require("mongoose");

const getSummary = async (req, res) => {
  try {
    const filter = { isDeleted: false };
    if (req.user.role !== "admin") {
      filter.userId = req.user.userId;
    } else if (req.query.userId) {
      if (!mongoose.Types.ObjectId.isValid(req.query.userId)) {
        return res.status(400).json({ message: "invalid userId" });
      }
      filter.userId = req.query.userId;
    }

    const list = await Record.find(filter);
    let totalIncome = 0;
    let totalExpense = 0;
    const categoryTotals = {};

    for (const record of list) {
      if (record.type === "income") {
        totalIncome += record.amount || 0;
      } else if (record.type === "expense") {
        totalExpense += record.amount || 0;
      }

      const key = record.category || "other";
      if (!categoryTotals[key]) {
        categoryTotals[key] = { income: 0, expense: 0 };
      }
      if (record.type === "income") {
        categoryTotals[key].income += record.amount || 0;
      }
      if (record.type === "expense") {
        categoryTotals[key].expense += record.amount || 0;
      }
    }

    const balance = totalIncome - totalExpense;
    const recent = list
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .slice(0, 5);

    return res.json({
      totalIncome,
      totalExpense,
      balance,
      categoryTotals,
      recent,
    });
  } catch (error) {
    return res.status(500).json({ message: "server error" });
  }
};

module.exports = { getSummary };
