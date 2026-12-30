const express = require("express");
const mongoose = require("mongoose");

const app = express();
app.use(express.json());

mongoose.connect("mongodb://127.0.0.1:27017/studentDB")
    .then(() => console.log("MongoDB Connected"))
    .catch(err => console.log(err));

const studentSchema = new mongoose.Schema({
    name: String,
    branch: String,
    semester: Number,
    cgpa: Number
});

const Student = mongoose.model("Student", studentSchema);

app.post("/students", async (req, res) => {
    const student = new Student(req.body);
    await student.save();
    res.send(student);
});

app.get("/students", async (req, res) => {
    const students = await Student.find();
    res.send(students);
});

app.put("/students/:id", async (req, res) => {
    const student = await Student.findByIdAndUpdate(
        req.params.id,
        req.body,
        { new: true }
    );
    res.send(student);
});

app.delete("/students/:id", async (req, res) => {
    await Student.findByIdAndDelete(req.params.id);
    res.send("Student deleted successfully");
});

app.listen(4000, () => {
    console.log("Server running on port 4000");
});