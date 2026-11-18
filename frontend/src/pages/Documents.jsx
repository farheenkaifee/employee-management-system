import { useCallback, useEffect, useMemo, useState } from "react";
import api from "../services/api";
import "./Documents.css";

const API_ORIGIN = "http://localhost:5000";
const DOCUMENT_TYPES = [
  "Aadhaar Card",
  "PAN Card",
  "Passport",
  "Resume",
  "Educational Certificate",
  "Experience Letter",
  "Address Proof",
  "Other",
];

function getLoggedInUser() {
  try {
    return JSON.parse(localStorage.getItem("user") || "{}");
  } catch {
    return {};
  }
}


function getEmployeeName(employee) {
  if (!employee) return "—";
  const name = [employee.firstName, employee.lastName].filter(Boolean).join(" ");
  return name || employee.employeeId || employee.email || "—";
}

export default function Documents() {
  const user = useMemo(getLoggedInUser, []);
  const isStaff = ["admin", "hr"].includes(user.role);
  const [documents, setDocuments] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [employeeId, setEmployeeId] = useState("");
  const [documentType, setDocumentType] = useState("Aadhaar Card");
  const [documentName, setDocumentName] = useState("");
  const [remarks, setRemarks] = useState("");
  const [file, setFile] = useState(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [profileExists, setProfileExists] = useState(true);

  const loadDocuments = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await api.get("/documents");
      setDocuments(response.data.documents || []);
      setProfileExists(response.data.profileExists !== false);
    } catch (err) {
      setError(err.response?.data?.message || "Could not load document records.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDocuments();
  }, [loadDocuments]);

  useEffect(() => {
    if (!isStaff) return;
    api.get("/employees")
      .then((response) => setEmployees(response.data.employees || []))
      .catch((err) => setError(err.response?.data?.message || "Could not load employee list."));
  }, [isStaff]);

  const handleUpload = async (event) => {
    event.preventDefault();
    setError("");
    setMessage("");

    if (isStaff && !employeeId) {
      setError("Please select the employee for this document.");
      return;
    }
    if (!documentName.trim()) {
      setError("Please enter a document name.");
      return;
    }
    if (!file) {
      setError("Please select a file.");
      return;
    }

    const allowedTypes = [
      "application/pdf",
      "image/jpeg",
      "image/png",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ];
    const allowedExtensions = ["pdf", "jpg", "jpeg", "png", "doc", "docx"];
    const extension = file.name.split(".").pop()?.toLowerCase();
    if (!allowedTypes.includes(file.type) && !allowedExtensions.includes(extension)) {
      setError("Only PDF, JPG, PNG, DOC and DOCX files are allowed.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("File size must not exceed 5 MB.");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);
    formData.append("documentType", documentType);
    formData.append("documentName", documentName.trim());
    if (remarks.trim()) formData.append("remarks", remarks.trim());
    if (isStaff) formData.append("employeeId", employeeId);

    setUploading(true);
    try {
      await api.post("/documents", formData);
      setMessage("Document uploaded. It is now pending verification.");
      setDocumentName("");
      setRemarks("");
      setFile(null);
      const input = document.getElementById("document-file-input");
      if (input) input.value = "";
      await loadDocuments();
    } catch (err) {
      setError(err.response?.data?.message || "Document upload failed.");
    } finally {
      setUploading(false);
    }
  };

  const updateStatus = async (id, status) => {
    setError("");
    setMessage("");
    try {
      await api.put(`/documents/${id}/verify`, { status });
      setMessage(`Document ${status.toLowerCase()} successfully.`);
      await loadDocuments();
    } catch (err) {
      setError(err.response?.data?.message || "Could not update document status.");
    }
  };

  const downloadDocument = async (doc) => {
    setError("");
    try {
      const response = await api.get(`/documents/${doc._id}/file`, { responseType: "blob" });
      const blobUrl = window.URL.createObjectURL(response.data);
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = doc.documentName || "employee-document";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(blobUrl);
    } catch (err) {
      setError(err.response?.data?.message || "Could not download this document.");
    }
  };

  const filteredDocuments = documents.filter((doc) => {
    const employeeName = getEmployeeName(doc.employee);
    const text = [doc.documentName, doc.documentType, doc.status, employeeName, doc.employee?.employeeId]
      .join(" ").toLowerCase();
    const matchesSearch = text.includes(search.toLowerCase());
    const matchesStatus = statusFilter === "All" || doc.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="documents-page">
      <div className="documents-heading">
        <div>
          <h1>Documents</h1>
          <p>Store, find and verify employee documents in one place.</p>
        </div>
      </div>

      {error && <div className="document-alert document-error" role="alert">{error}</div>}
      {message && <div className="document-alert document-success" role="status">{message}</div>}

      {!isStaff && !profileExists && (
        <div className="document-alert document-hint">
          Your login is active, but HR has not created your employee profile yet. Please contact HR before uploading documents.
        </div>
      )}

      <section className="document-card">
        <h2>Upload a Document</h2>
        <form onSubmit={handleUpload} className="document-upload-form">
          {isStaff && (
            <label>
              Employee
              <select value={employeeId} onChange={(e) => setEmployeeId(e.target.value)} required>
                <option value="">Select employee</option>
                {employees.map((employee) => (
                  <option key={employee._id} value={employee._id}>
                    {employee.employeeId} — {getEmployeeName(employee)}
                  </option>
                ))}
              </select>
            </label>
          )}

          <label>
            Document type
            <select value={documentType} onChange={(e) => setDocumentType(e.target.value)} required>
              {DOCUMENT_TYPES.map((type) => <option key={type} value={type}>{type}</option>)}
            </select>
          </label>

          <label>
            Document name
            <input
              type="text"
              value={documentName}
              onChange={(e) => setDocumentName(e.target.value)}
              placeholder="e.g. xyz_Aadhaar_Card"
              maxLength={100}
              required
            />
          </label>

          <label>
            Select file
            <input
              id="document-file-input"
              type="file"
              accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              required
            />
          </label>
          <label>
            Remarks (optional)
            <input value={remarks} onChange={(e) => setRemarks(e.target.value)} placeholder="Add a note if needed" maxLength={500} />
          </label>
          <p className="document-hint">PDF, JPG, PNG, DOC or DOCX · Maximum 5 MB.</p>
          <button type="submit" disabled={uploading || (!isStaff && !profileExists) || (isStaff && employees.length === 0)}>
            {uploading ? "Uploading..." : "Upload Document"}
          </button>
        </form>
      </section>

      <section className="document-card">
        <div className="document-list-heading">
          <div>
            <h2>Document Records</h2>
            <p>{documents.length} document{documents.length === 1 ? "" : "s"} found</p>
          </div>
          <div className="document-filters">
            <input type="search" placeholder="Search documents..." value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search documents" />
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label="Filter by status">
              <option value="All">All statuses</option>
              <option value="Pending">Pending</option>
              <option value="Verified">Verified</option>
              <option value="Rejected">Rejected</option>
            </select>
          </div>
        </div>

        {loading ? <p>Loading documents...</p> : filteredDocuments.length === 0 ? (
          <p className="document-hint">{documents.length ? "No documents match your search." : "No documents uploaded yet."}</p>
        ) : (
          <div className="document-table-scroll">
            <table className="document-table">
              <thead>
                <tr>
                  <th>Document</th>
                  {isStaff && <th>Employee</th>}
                  <th>Type</th>
                  <th>Uploaded</th>
                  <th>Status</th>
                  <th>File</th>
                  {isStaff && <th>Review</th>}
                </tr>
              </thead>
              <tbody>
                {filteredDocuments.map((doc) => {
                  return (
                    <tr key={doc._id}>
                      <td>{doc.documentName || "Untitled document"}</td>
                      {isStaff && <td>{getEmployeeName(doc.employee)}</td>}
                      <td>{doc.documentType || "—"}</td>
                      <td>{doc.createdAt ? new Date(doc.createdAt).toLocaleDateString() : "—"}</td>
                      <td><span className={`document-status document-status-${(doc.status || "Pending").toLowerCase()}`}>{doc.status || "Pending"}</span></td>
                      <td><button type="button" onClick={() => downloadDocument(doc)}>Download</button></td>
                      {isStaff && (
                        <td>
                          {doc.status === "Pending" ? (
                            <div className="document-actions">
                              <button type="button" onClick={() => updateStatus(doc._id, "Verified")}>Verify</button>
                              <button type="button" className="document-reject-btn" onClick={() => updateStatus(doc._id, "Rejected")}>Reject</button>
                            </div>
                          ) : <span>Reviewed</span>}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
