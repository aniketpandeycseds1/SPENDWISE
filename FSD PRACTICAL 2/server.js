const express = require('express');
const mongoose = require('mongoose');

const app = express();

app.use(express.json());

// MongoDB Connection
mongoose.connect('mongodb://localhost:27017/studentdb')
    .then(() => console.log('MongoDB connected'))
    .catch((err) => console.log('MongoDB error:', err.message));

// Student Schema and Model
const studentSchema = new mongoose.Schema({
    name: String,
    age: Number,
    course: String
});

const Student = mongoose.model('Student', studentSchema, 'students');

// Get All Students
app.get('/students', async (req, res) => {
    const students = await Student.find();
    res.json(students);
});

// Get Single Student
app.get('/students/:id', async (req, res) => {
    try {
        const student = await Student.findById(req.params.id);

        if (!student) {
            return res.status(404).json({ message: 'Student not found' });
        }

        res.json(student);
    } catch (err) {
        res.status(400).json({ message: 'Invalid id' });
    }
});

// Add New Student
app.post('/students', async (req, res) => {
    const student = await Student.create(req.body);
    res.status(201).json(student);
});

// Update Student
app.put('/students/:id', async (req, res) => {
    try {
        const student = await Student.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true }
        );

        if (!student) {
            return res.status(404).json({ message: 'Student not found' });
        }

        res.json(student);
    } catch (err) {
        res.status(400).json({ message: 'Invalid id' });
    }
});

// Delete Student
app.delete('/students/:id', async (req, res) => {
    try {
        const student = await Student.findByIdAndDelete(req.params.id);

        if (!student) {
            return res.status(404).json({ message: 'Student not found' });
        }

        res.json({ message: 'Student deleted', student });
    } catch (err) {
        res.status(400).json({ message: 'Invalid id' });
    }
});

// Start Server
app.listen(5001, () => {
    console.log('Server running on http://localhost:5001');
});