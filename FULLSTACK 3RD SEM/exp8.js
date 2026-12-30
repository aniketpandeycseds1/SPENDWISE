const express = require('express');
const mongoose = require('mongoose');

const app = express();
app.use(express.json());

// MongoDB se connect
mongoose
    .connect('mongodb://localhost:27017/studentDB')
    .then(() => console.log('MongoDB connected'))
    .catch((err) => console.log('MongoDB error:', err.message));

// Student ka schema aur model
const studentSchema = new mongoose.Schema({
    name: String,
    age: Number,
    course: String,
});

const Student = mongoose.model('Student', studentSchema, 'students');

// Sab students dekho
app.get('/students', async (req, res) => {
    const students = await Student.find();
    res.json(students);
});

// Ek student dekho
app.get('/students/:id', async (req, res) => {
    try {
        const student = await Student.findById(req.params.id);
        if (!student) return res.status(404).json({ message: 'Student not found' });
        res.json(student);
    } catch (err) {
        res.status(400).json({ message: 'Invalid id' });
    }
});

// Naya student add karo
app.post('/students', async (req, res) => {
    const student = await Student.create(req.body);
    res.status(201).json(student);
});

// Student update karo
app.put('/students/:id', async (req, res) => {
    try {
        const student = await Student.findByIdAndUpdate(req.params.id, req.body, { new: true });
        if (!student) return res.status(404).json({ message: 'Student not found' });
        res.json(student);
    } catch (err) {
        res.status(400).json({ message: 'Invalid id' });
    }
});

// Student delete karo
app.delete('/students/:id', async (req, res) => {
    try {
        const student = await Student.findByIdAndDelete(req.params.id);
        if (!student) return res.status(404).json({ message: 'Student not found' });
        res.json({ message: 'Student deleted', student });
    } catch (err) {
        res.status(400).json({ message: 'Invalid id' });
    }
});

app.listen(5001, () => console.log('Server running on http://localhost:5001'));