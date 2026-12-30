const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3000;

// Home Route
app.get('/', (req, res) => {
    fs.readFile(path.join(__dirname, 'home.html'), 'utf8', (err, data) => {
        if (err) {
            return res.status(500).send('Error loading Home page');
        } else {
            res.send(data);
        }
    });
});

// About Route
app.get('/about', (req, res) => {
    fs.readFile(path.join(__dirname, 'about.html'), 'utf8', (err, data) => {
        if (err) {
            return res.status(500).send('Error loading About page');
        } else {
            res.send(data);
        }
    });
});

// Contact Route
app.get('/contact', (req, res) => {
    fs.readFile(path.join(__dirname, 'contact.html'), 'utf8', (err, data) => {
        if (err) {
            return res.status(500).send('Error loading Contact page');
        } else {
            res.send(data);
        }
    });
});

// Start Server
app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});