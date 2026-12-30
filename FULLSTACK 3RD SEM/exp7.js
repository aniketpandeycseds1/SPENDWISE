// 1. Switch to or create the database 'studentDB'
use studentDB

// 2. Explicitly create the collection 'students'
db.createCollection("students")

// 3. Insert a sample document into 'students'
db.students.insertOne({
  rollNo: 101,
  name: "Amit Sharma",
  branch: "CSE",
  semester: 3
})

// 4. Display all collections in studentDB
show collections

// 5. Fetch and verify the inserted document
db.students.find()