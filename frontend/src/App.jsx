import { useEffect, useState } from "react";
import "./App.css";

const API_URL = "http://afe80c5c37ed64f6ba84caa244bf7612-1470129542.us-west-2.elb.amazonaws.com:8080/students";

function App() {
  const [students, setStudents] = useState([]);
  const [form, setForm] = useState({
    name: "",
    email: "",
    course: "",
  });
  const [editingId, setEditingId] = useState(null);
  const [message, setMessage] = useState("");

  const loadStudents = async () => {
    try {
      const response = await fetch(API_URL);

      if (!response.ok) {
        throw new Error("Failed to fetch students");
      }

      const data = await response.json();
      setStudents(data);
      setMessage("");
    } catch (error) {
      console.error(error);
      setMessage("Backend is not connected.");
    }
  };

  useEffect(() => {
    loadStudents();
  }, []);

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      let url = API_URL;
      let method = "POST";

      if (editingId !== null) {
        url = API_URL + "/" + editingId;
        method = "PUT";
      }

      const response = await fetch(url, {
        method: method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(form),
      });

      if (!response.ok) {
        throw new Error("Request failed");
      }

      if (editingId !== null) {
        setMessage("Student updated successfully!");
      } else {
        setMessage("Student added successfully!");
      }

      setForm({
        name: "",
        email: "",
        course: "",
      });

      setEditingId(null);

      await loadStudents();
    } catch (error) {
      console.error(error);
      setMessage("Operation failed.");
    }
  };

  const handleEdit = (student) => {
    setEditingId(student.id);

    setForm({
      name: student.name || "",
      email: student.email || "",
      course: student.course || "",
    });

    setMessage("");
  };

  const handleDelete = async (id) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this student?"
    );

    if (!confirmDelete) {
      return;
    }

    try {
      const response = await fetch(API_URL + "/" + id, {
        method: "DELETE",
      });

      if (!response.ok) {
        throw new Error("Delete failed");
      }

      setMessage("Student deleted successfully!");

      await loadStudents();
    } catch (error) {
      console.error(error);
      setMessage("Delete failed.");
    }
  };

  const handleCancel = () => {
    setEditingId(null);

    setForm({
      name: "",
      email: "",
      course: "",
    });

    setMessage("");
  };

  return (
    <div className="app">
      <header>
        <h1>Student Management System</h1>
        <p>EasyCRUD Application</p>
      </header>

      <main>
        <section className="form-card">
          <h2>{editingId !== null ? "Update Student" : "Add Student"}</h2>

          <form onSubmit={handleSubmit}>
            <input
              type="text"
              name="name"
              placeholder="Student Name"
              value={form.name}
              onChange={handleChange}
              required
            />

            <input
              type="email"
              name="email"
              placeholder="Email"
              value={form.email}
              onChange={handleChange}
              required
            />

            <input
              type="text"
              name="course"
              placeholder="Course"
              value={form.course}
              onChange={handleChange}
              required
            />

            <button type="submit">
              {editingId !== null ? "Update Student" : "Add Student"}
            </button>

            {editingId !== null && (
              <button
                type="button"
                className="cancel"
                onClick={handleCancel}
              >
                Cancel
              </button>
            )}
          </form>

          {message && <p className="message">{message}</p>}
        </section>

        <section className="table-card">
          <h2>Students</h2>

          {students.length === 0 ? (
            <p>No students found.</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Course</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {students.map((student) => (
                  <tr key={student.id}>
                    <td>{student.id}</td>
                    <td>{student.name}</td>
                    <td>{student.email}</td>
                    <td>{student.course}</td>
                    <td>
                      <button
                        className="edit"
                        onClick={() => handleEdit(student)}
                      >
                        Edit
                      </button>

                      <button
                        className="delete"
                        onClick={() => handleDelete(student.id)}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </main>
    </div>
  );
}

export default App;
