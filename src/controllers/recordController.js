const Record = require("../models/Record");
const mongoose = require("mongoose");

const createRecord = async (req, res) => {
  try {
    const { amount, type, category, date, note } = req.body;

    if (amount === undefined || amount === null) {
      return res.status(400).json({ message: "amount is required" });
    }
    if (!type) {
      return res.status(400).json({ message: "type is required" });
    }
    if (!category) {
      return res.status(400).json({ message: "category is required" });
    }
    if (!date) {
      return res.status(400).json({ message: "date is required" });
    }
    if (!["income", "expense"].includes(type)) {
      return res.status(400).json({ message: "invalid type" });
    }
    if (typeof amount !== "number" || Number.isNaN(amount)) {
      return res.status(400).json({ message: "invalid amount" });
    }
    if (amount < 0) {
      return res.status(400).json({ message: "amount cannot be negative" });
    }

    const validDate = new Date(date);
    if (Number.isNaN(validDate.getTime())) {
      return res.status(400).json({ message: "invalid date" });
    }

    const record = new Record({
      userId: req.user.userId,
      amount,
      type,
      category: String(category).trim(),
      date: validDate,
      note: note ? String(note).trim() : "",
    });
    const data = await record.save();
    return res.status(201).json(data);
  } catch (error) {
    return res.status(500).json({ message: "server error" });
  }
};

const getRecords = async (req, res) => {
  try {
    const filter = {};
    if (req.user.role !== "admin") {
      filter.userId = req.user.userId;
    } else if (req.query.userId) {
      if (!mongoose.Types.ObjectId.isValid(req.query.userId)) {
        return res.status(400).json({ message: "invalid userId" });
      }
      filter.userId = req.query.userId;
    }

    if (req.query.includeDeleted === "true") {
      if (req.user.role !== "admin") {
        return res.status(403).json({ message: "forbidden" });
      }
    } else {
      filter.isDeleted = false;
    }

    if (req.query.type) {
      if (!["income", "expense"].includes(req.query.type)) {
        return res.status(400).json({ message: "invalid type" });
      }
      filter.type = req.query.type;
    }
    if (req.query.category) {
      filter.category = req.query.category;
    }
    if (req.query.search) {
      const search = String(req.query.search).trim();
      filter.$or = [
        { category: { $regex: search, $options: "i" } },
        { note: { $regex: search, $options: "i" } },
      ];
    }
    if (req.query.from || req.query.to) {
      filter.date = {};
      if (req.query.from) {
        const fromDate = new Date(req.query.from);
        if (Number.isNaN(fromDate.getTime())) {
          return res.status(400).json({ message: "invalid from date" });
        }
        filter.date.$gte = fromDate;
      }
      if (req.query.to) {
        const toDate = new Date(req.query.to);
        if (Number.isNaN(toDate.getTime())) {
          return res.status(400).json({ message: "invalid to date" });
        }
        filter.date.$lte = toDate;
      }
    }

    const page = Number(req.query.page || 1);
    const limit = Number(req.query.limit || 20);
    if (page < 1 || limit < 1 || limit > 100) {
      return res.status(400).json({ message: "invalid pagination" });
    }
    const skip = (page - 1) * limit;

    const total = await Record.countDocuments(filter);
    const list = await Record.find(filter).sort({ date: -1 }).skip(skip).limit(limit);
    return res.json({
      list,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    return res.status(500).json({ message: "server error" });
  }
};

const updateRecord = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "invalid id" });
    }

    const { type } = req.body;
    if (type && !["income", "expense"].includes(type)) {
      return res.status(400).json({ message: "invalid type" });
    }
    if (req.body.amount !== undefined) {
      if (typeof req.body.amount !== "number" || Number.isNaN(req.body.amount)) {
        return res.status(400).json({ message: "invalid amount" });
      }
      if (req.body.amount < 0) {
        return res.status(400).json({ message: "amount cannot be negative" });
      }
    }
    if (req.body.date) {
      const validDate = new Date(req.body.date);
      if (Number.isNaN(validDate.getTime())) {
        return res.status(400).json({ message: "invalid date" });
      }
    }

    const record = await Record.findById(req.params.id);
    if (!record || record.isDeleted) {
      return res.status(404).json({ message: "record not found" });
    }
    if (req.user.role !== "admin" && String(record.userId) !== String(req.user.userId)) {
      return res.status(403).json({ message: "forbidden" });
    }

    record.amount = req.body.amount ?? record.amount;
    record.type = req.body.type ?? record.type;
    record.category = req.body.category ? String(req.body.category).trim() : record.category;
    record.date = req.body.date ? new Date(req.body.date) : record.date;
    record.note = req.body.note !== undefined ? String(req.body.note).trim() : record.note;

    const data = await record.save();
    return res.json(data);
  } catch (error) {
    return res.status(500).json({ message: "server error" });
  }
};

const deleteRecord = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "invalid id" });
    }

    const record = await Record.findById(req.params.id);
    if (!record || record.isDeleted) {
      return res.status(404).json({ message: "record not found" });
    }
    if (req.user.role !== "admin" && String(record.userId) !== String(req.user.userId)) {
      return res.status(403).json({ message: "forbidden" });
    }

    record.isDeleted = true;
    record.deletedAt = new Date();
    await record.save();
    return res.json({ message: "record deleted" });
  } catch (error) {
    return res.status(500).json({ message: "server error" });
  }
};

const restoreRecord = async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return res.status(403).json({ message: "forbidden" });
    }
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "invalid id" });
    }

    const record = await Record.findById(req.params.id);
    if (!record) {
      return res.status(404).json({ message: "record not found" });
    }
    if (!record.isDeleted) {
      return res.status(400).json({ message: "record is not deleted" });
    }

    record.isDeleted = false;
    record.deletedAt = null;
    const data = await record.save();
    return res.json(data);
  } catch (error) {
    return res.status(500).json({ message: "server error" });
  }
};

module.exports = { createRecord, getRecords, updateRecord, deleteRecord, restoreRecord };
