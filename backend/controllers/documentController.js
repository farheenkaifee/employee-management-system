const path = require("path");
const fs = require("fs");
const Document = require("../models/Document");
const Employee = require("../models/Employees");

const isStaff = (user) => ["admin", "hr"].includes(user?.role);

// Admin/HR upload for a selected employee. Employees upload to their own profile.
const uploadDocument = async (req, res) => {
  try {
    const { employeeId, documentType, documentName, remarks } = req.body;

    if (!documentType || !documentName?.trim()) {
      return res.status(400).json({ message: "Document type and document name are required." });
    }
    if (!req.file) {
      return res.status(400).json({ message: "Please select a document file." });
    }

    let employee;
    if (isStaff(req.user)) {
      if (!employeeId) {
        return res.status(400).json({ message: "Please select an employee." });
      }
      employee = await Employee.findById(employeeId);
    } else {
      employee = await Employee.findOne({ user: req.user._id });
    }

    if (!employee) {
      return res.status(404).json({
        message: isStaff(req.user)
          ? "Selected employee was not found."
          : "Your employee profile has not been created yet. Please contact HR.",
      });
    }

    const document = await Document.create({
      employee: employee._id,
      documentType: documentType.trim(),
      documentName: documentName.trim(),
      // Store only the generated filename; server.js exposes the uploads folder safely.
      filePath: req.file.filename,
      fileType: req.file.mimetype,
      fileSize: req.file.size,
      status: "Pending",
      uploadedBy: req.user._id,
      remarks: remarks?.trim(),
    });

    const populated = await Document.findById(document._id)
      .populate("employee", "employeeId firstName lastName email")
      .populate("uploadedBy", "name email role");

    return res.status(201).json({ message: "Document uploaded successfully.", document: populated });
  } catch (error) {
    console.error("UPLOAD DOCUMENT ERROR:", error);
    return res.status(500).json({ message: "Could not upload document.", error: error.message });
  }
};

// Staff see all records. Employees see only documents attached to their own employee profile.
const getDocuments = async (req, res) => {
  try {
    let filter = {};
    if (!isStaff(req.user)) {
      const employee = await Employee.findOne({ user: req.user._id }).select("_id");
      if (!employee) {
        return res.status(200).json({ count: 0, documents: [], profileExists: false });
      }
      filter.employee = employee._id;
    }

    const documents = await Document.find(filter)
      .populate("employee", "employeeId firstName lastName email")
      .populate("uploadedBy", "name email role")
      .populate("verifiedBy", "name email role")
      .sort({ createdAt: -1 });

    return res.status(200).json({ count: documents.length, documents, profileExists: true });
  } catch (error) {
    console.error("GET DOCUMENTS ERROR:", error);
    return res.status(500).json({ message: "Could not load documents.", error: error.message });
  }
};

// Retain the employee-specific endpoint for existing integrations.
const getEmployeeDocuments = async (req, res) => {
  try {
    const employee = await Employee.findById(req.params.employeeId);
    if (!employee) return res.status(404).json({ message: "Employee not found." });

    const documents = await Document.find({ employee: employee._id })
      .populate("uploadedBy", "name email role")
      .populate("employee", "employeeId firstName lastName email")
      .populate("verifiedBy", "name email role")
      .sort({ createdAt: -1 });

    return res.status(200).json({ count: documents.length, documents });
  } catch (error) {
    console.error("GET EMPLOYEE DOCUMENTS ERROR:", error);
    return res.status(500).json({ message: "Could not load employee documents.", error: error.message });
  }
};

const verifyDocument = async (req, res) => {
  try {
    const { status, remarks } = req.body;
    if (!["Verified", "Rejected"].includes(status)) {
      return res.status(400).json({ message: "Status must be Verified or Rejected." });
    }

    const document = await Document.findById(req.params.id);
    if (!document) return res.status(404).json({ message: "Document not found." });
    if (document.status !== "Pending") {
      return res.status(400).json({ message: "Only pending documents can be reviewed." });
    }

    document.status = status;
    document.remarks = remarks?.trim() ?? document.remarks;
    document.verifiedBy = req.user._id;
    document.verifiedAt = new Date();
    await document.save();

    const updated = await Document.findById(document._id)
      .populate("employee", "employeeId firstName lastName email")
      .populate("uploadedBy", "name email role")
      .populate("verifiedBy", "name email role");

    return res.status(200).json({ message: `Document ${status.toLowerCase()} successfully.`, document: updated });
  } catch (error) {
    console.error("VERIFY DOCUMENT ERROR:", error);
    return res.status(500).json({ message: "Could not update document status.", error: error.message });
  }
};

// Serve a document only to HR/admin or to the employee who owns it.
const downloadDocument = async (req, res) => {
  try {
    const document = await Document.findById(req.params.id);
    if (!document) return res.status(404).json({ message: "Document not found." });

    if (!isStaff(req.user)) {
      const employee = await Employee.findOne({ user: req.user._id }).select("_id");
      if (!employee || String(document.employee) !== String(employee._id)) {
        return res.status(403).json({ message: "You do not have permission to access this document." });
      }
    }

    const filename = path.basename(document.filePath || "");
    const fullPath = path.join(__dirname, "../uploads", filename);
    if (!filename || !fs.existsSync(fullPath)) {
      return res.status(404).json({ message: "The uploaded file could not be found on the server." });
    }

    return res.download(fullPath, filename);
  } catch (error) {
    console.error("DOWNLOAD DOCUMENT ERROR:", error);
    return res.status(500).json({ message: "Could not download document." });
  }
};

module.exports = { uploadDocument, getDocuments, getEmployeeDocuments, verifyDocument, downloadDocument };
