import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import FormField from "./FormField.jsx";

// Projects and qualifications have the same fields in the database
const emptyRecord = {
  title: "",
  firstname: "",
  lastname: "",
  email: "",
  completion: "",
  description: "",
};

// Same rules as the backend models
function validateRecord(values) {
  const fieldErrors = {};
  if (!values.title.trim()) fieldErrors.title = "Enter a title.";
  if (!values.firstname.trim()) fieldErrors.firstname = "Enter a first name.";
  if (!values.lastname.trim()) fieldErrors.lastname = "Enter a last name.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
    fieldErrors.email = "Enter an email address like name@example.com.";
  }
  return fieldErrors;
}

// "2026-12-01T00:00:00.000Z" -> "2026-12-01" for the date input
function toDateInput(value) {
  return value ? String(value).slice(0, 10) : "";
}

function formatDate(value) {
  if (!value) return "No date";
  return new Date(value).toLocaleDateString("en-CA", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}

/*
 * The database records for one collection (projects or qualifications).
 * - Not signed in: a link to sign in.
 * - User: can read the records.
 * - Admin: can also add, edit, and delete them.
 */
export default function RecordManager({ api, singular, plural }) {
  const { isSignedIn, isAdmin } = useAuth();
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [formValues, setFormValues] = useState(emptyRecord);
  const [editingId, setEditingId] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const [confirmId, setConfirmId] = useState(null);

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      setRecords(await api.list());
    } catch (error) {
      setLoadError(error.message);
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    if (isSignedIn) {
      loadRecords();
    } else {
      setRecords([]);
    }
  }, [isSignedIn, loadRecords]);

  function updateField(event) {
    const { name, value } = event.target;
    setFormValues((current) => ({ ...current, [name]: value }));
  }

  function resetForm() {
    setFormValues(emptyRecord);
    setEditingId(null);
    setFieldErrors({});
    setFormError("");
  }

  function startEdit(record) {
    setFormValues({
      title: record.title || "",
      firstname: record.firstname || "",
      lastname: record.lastname || "",
      email: record.email || "",
      completion: toDateInput(record.completion),
      description: record.description || "",
    });
    setEditingId(record._id);
    setFieldErrors({});
    setFormError("");
    setNotice("");
    document.getElementById(`${plural}-form`)?.scrollIntoView({ behavior: "smooth" });
  }

  async function submitRecord(event) {
    event.preventDefault();
    const nextErrors = validateRecord(formValues);
    setFieldErrors(nextErrors);
    setFormError("");
    setNotice("");
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    const record = {
      title: formValues.title.trim(),
      firstname: formValues.firstname.trim(),
      lastname: formValues.lastname.trim(),
      email: formValues.email.trim(),
      completion: formValues.completion || null,
      description: formValues.description.trim(),
    };

    setSaving(true);
    try {
      if (editingId) {
        await api.update(editingId, record);
        setNotice(`The ${singular} was updated.`);
      } else {
        await api.create(record);
        setNotice(`The ${singular} was added.`);
      }
      resetForm();
      await loadRecords();
    } catch (error) {
      setFormError(error.message);
    } finally {
      setSaving(false);
    }
  }

  async function deleteRecord(id) {
    setNotice("");
    setLoadError("");
    try {
      await api.remove(id);
      if (editingId === id) resetForm();
      setConfirmId(null);
      setNotice(`The ${singular} was deleted.`);
      await loadRecords();
    } catch (error) {
      setLoadError(error.message);
    }
  }

  const headingId = `${plural}-records-heading`;

  return (
    <section aria-labelledby={headingId} style={{ marginTop: "3rem" }}>
      <header className="page-intro">
        <p className="kicker">Records</p>
        <h2 id={headingId}>
          {plural.charAt(0).toUpperCase() + plural.slice(1)} records
        </h2>
        {!isSignedIn && (
          <p className="lede">
            Sign in to read the {plural} saved in the database.
          </p>
        )}
      </header>

      {!isSignedIn && (
        <div className="hero-actions">
          <Link className="button" to="/signin">
            Sign in
          </Link>
          <Link className="button button-ghost" to="/signup">
            Sign up
          </Link>
        </div>
      )}

      {isSignedIn && (
        <>
          {notice && (
            <p className="kicker" role="status">
              {notice}
            </p>
          )}
          {loadError && (
            <p className="field-error" role="alert">
              {loadError}
            </p>
          )}
          {loading && <p>Loading {plural}...</p>}
          {!loading && !loadError && records.length === 0 && (
            <p>No {plural} in the database yet.</p>
          )}

          {records.length > 0 && (
            <ol className="education-list">
              {records.map((record) => (
                <li className="education-item" key={record._id}>
                  <p className="education-years">{formatDate(record.completion)}</p>
                  <div>
                    <h2>{record.title}</h2>
                    <p>
                      {record.firstname} {record.lastname} · {record.email}
                    </p>
                    {record.description && <p>{record.description}</p>}
                    {isAdmin && (
                      <div className="hero-actions">
                        {confirmId === record._id ? (
                          <>
                            <button
                              className="button"
                              type="button"
                              onClick={() => deleteRecord(record._id)}
                            >
                              Yes, delete
                            </button>
                            <button
                              className="button button-ghost"
                              type="button"
                              onClick={() => setConfirmId(null)}
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              className="button button-ghost"
                              type="button"
                              onClick={() => startEdit(record)}
                            >
                              Edit
                            </button>
                            <button
                              className="button button-ghost"
                              type="button"
                              onClick={() => setConfirmId(record._id)}
                            >
                              Delete
                            </button>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          )}

          {isAdmin && (
            <form
              id={`${plural}-form`}
              className="contact-form"
              onSubmit={submitRecord}
              noValidate
            >
              <h3>{editingId ? `Edit ${singular}` : `Add a ${singular}`}</h3>
              <FormField
                id={`${plural}-title`}
                name="title"
                label="Title"
                value={formValues.title}
                onChange={updateField}
                error={fieldErrors.title}
              />
              <div className="name-row">
                <FormField
                  id={`${plural}-firstname`}
                  name="firstname"
                  label="First name"
                  value={formValues.firstname}
                  onChange={updateField}
                  error={fieldErrors.firstname}
                />
                <FormField
                  id={`${plural}-lastname`}
                  name="lastname"
                  label="Last name"
                  value={formValues.lastname}
                  onChange={updateField}
                  error={fieldErrors.lastname}
                />
              </div>
              <div className="name-row">
                <FormField
                  id={`${plural}-email`}
                  name="email"
                  label="Email"
                  type="email"
                  value={formValues.email}
                  onChange={updateField}
                  error={fieldErrors.email}
                />
                <FormField
                  id={`${plural}-completion`}
                  name="completion"
                  label="Completion date"
                  type="date"
                  value={formValues.completion}
                  onChange={updateField}
                />
              </div>
              <FormField
                id={`${plural}-description`}
                name="description"
                label="Description"
                multiline
                value={formValues.description}
                onChange={updateField}
              />
              {formError && (
                <p className="field-error" role="alert">
                  {formError}
                </p>
              )}
              <div className="hero-actions">
                <button className="button" type="submit" disabled={saving}>
                  {saving ? "Saving..." : editingId ? `Save ${singular}` : `Add ${singular}`}
                </button>
                {editingId && (
                  <button className="button button-ghost" type="button" onClick={resetForm}>
                    Cancel edit
                  </button>
                )}
              </div>
            </form>
          )}
        </>
      )}
    </section>
  );
}
