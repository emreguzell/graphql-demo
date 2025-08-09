# GraphQL Demo 🚀

A **minimal** GraphQL API built with [Apollo Server v4](https://www.apollographql.com/docs/apollo-server/) for learning and experimentation.

This project is designed as a **hands-on tutorial** — you’ll run it locally, open the Apollo Sandbox in your browser, and learn GraphQL step-by-step through practical queries and mutations.

---

## 📦 Tech Stack
- **Node.js** (LTS 18+)
- **Apollo Server v4** (standalone)
- **GraphQL** (schema-first)
- **DataLoader** (batching to avoid N+1 queries)
- **In-memory data** (no database — safe for testing)

---

## 🛠 Setup

### 1. Install prerequisites
Make sure you have Node.js and npm installed:

```bash
node -v
npm -v
```
If not, install from [https://nodejs.org/](https://nodejs.org/) (LTS recommended) and check “Add to PATH” during setup.

---

### 2. Clone & install
```bash
git clone https://github.com/<your-username>/graphql-demo.git
cd graphql-demo
npm install
```

---

### 3. Run the server
```bash
npm run dev
```

You should see:
```
🚀 GraphQL ready at http://localhost:4000/
```

---

### 4. Open Apollo Sandbox
Go to [http://localhost:4000/](http://localhost:4000/) in your browser.  
You’ll see:
- A **Docs** panel (auto-generated from the schema)
- A **query editor** for running operations
- Tabs for **Variables** and **Headers**

---

## 📚 Learn GraphQL by Doing

Below are exercises to help you learn the core GraphQL concepts using this demo.

---

### 1️⃣ Query basics
```graphql
query {
  books {
    id
    title
  }
}
```
Add nested fields:
```graphql
query {
  books {
    title
    author { name }
  }
}
```

---

### 2️⃣ Arguments: filter & pagination
Filter by tag:
```graphql
query {
  books(tag: "scifi") {
    title
    tags
  }
}
```

Search & paginate:
```graphql
query SearchAndPaginate($s: String, $skip: Int, $take: Int) {
  books(search: $s, skip: $skip, take: $take) {
    id
    title
  }
}
```
Variables:
```json
{ "s": "the", "skip": 0, "take": 2 }
```

---

### 3️⃣ Aliases
```graphql
query {
  scifi: books(tag: "scifi") { title }
  fantasy: books(tag: "fantasy") { title }
}
```

---

### 4️⃣ Fragments (reusable field sets)
```graphql
query {
  books {
    ...BookCard
    author { name }
  }
}

fragment BookCard on Book {
  id
  title
  tags
}
```

---

### 5️⃣ Conditional fields (@include / @skip)
```graphql
query Conditional($showTags: Boolean!) {
  books {
    title
    tags @include(if: $showTags)
  }
}
```
Variables:
```json
{ "showTags": true }
```

---

### 6️⃣ Get one by ID
```graphql
query {
  book(id: "b3") {
    id
    title
    author { name }
    tags
  }
}
```

---

### 7️⃣ Mutations (writes) + auth headers
Mutations require the header:
```json
{ "Authorization": "Bearer dev-token" }
```

Add an author:
```graphql
mutation {
  addAuthor(name: "Cixin Liu") { id name }
}
```

Add a book:
```graphql
mutation {
  addBook(
    title: "The Dark Forest",
    authorId: "a4",
    tags: ["scifi", "hard-sf"],
    publishedYear: 2008
  ) {
    id
    title
    author { name }
    tags
  }
}
```

---

### 8️⃣ Error handling
Try adding a book with a non-existent author:
```graphql
mutation {
  addBook(
    title: "Ghost Book",
    authorId: "nope",
    tags: ["test"],
    publishedYear: 2025
  ) { id title }
}
```
GraphQL still returns a structured error alongside `data`.

---

### 9️⃣ DataLoader & N+1 problem
The `Book.author` resolver batches lookups so large lists don’t trigger one DB call per item.  
In this demo it’s invisible (in-memory), but in real DBs it reduces queries drastically.
