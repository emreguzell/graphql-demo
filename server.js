import { ApolloServer } from '@apollo/server';
import { startStandaloneServer } from '@apollo/server/standalone';
import DataLoader from 'dataloader';

// --- Schema (SDL) ---
const typeDefs = `#graphql
  type Book {
    id: ID!
    title: String!
    author: Author!
    tags: [String!]!
    publishedYear: Int
  }

  type Author {
    id: ID!
    name: String!
    books: [Book!]!
  }

  type Query {
    # Simple list with optional full-text-ish search, tag filter and basic pagination
    books(
      search: String
      tag: String
      skip: Int = 0
      take: Int = 10
    ): [Book!]!
    book(id: ID!): Book
    authors: [Author!]!
  }

  type Mutation {
    addAuthor(name: String!): Author!
    addBook(
      title: String!,
      authorId: ID!,
      tags: [String!]!,
      publishedYear: Int
    ): Book!
  }
`;

// --- Mock data (in-memory) ---
const authors = [
  { id: "a1", name: "Ursula K. Le Guin" },
  { id: "a2", name: "Octavia E. Butler" },
  { id: "a3", name: "Iain M. Banks" }
];

const books = [
  { id: "b1", title: "A Wizard of Earthsea", authorId: "a1", tags: ["fantasy","classic"], publishedYear: 1968 },
  { id: "b2", title: "The Left Hand of Darkness", authorId: "a1", tags: ["scifi","classic"], publishedYear: 1969 },
  { id: "b3", title: "Kindred", authorId: "a2", tags: ["scifi","historical"], publishedYear: 1979 },
  { id: "b4", title: "Culture: Consider Phlebas", authorId: "a3", tags: ["scifi","space-opera"], publishedYear: 1987 }
];

// --- DataLoader to avoid N+1 queries ---
const authorByIdLoader = new DataLoader(async (ids) => {
  // Batch-resolve authors by id
  return ids.map(id => authors.find(a => a.id === id) || null);
});

// --- Resolvers ---
const resolvers = {
  Query: {
    books: (_, args) => {
      const { search, tag, skip = 0, take = 10 } = args;
      let result = books;

      if (search) {
        const s = search.toLowerCase();
        result = result.filter(b =>
          b.title.toLowerCase().includes(s)
        );
      }
      if (tag) {
        result = result.filter(b => b.tags.includes(tag));
      }
      return result.slice(skip, skip + take);
    },
    book: (_, { id }) => books.find(b => b.id === id),
    authors: () => authors
  },
  Book: {
    author: (book, _, ctx) => ctx.loaders.authorById.load(book.authorId)
  },
  Author: {
    books: (author) => books.filter(b => b.authorId === author.id)
  },
  Mutation: {
    addAuthor: (_, { name }, ctx) => {
      requireAuth(ctx);
      const newAuthor = { id: `a${authors.length + 1}`, name };
      authors.push(newAuthor);
      return newAuthor;
    },
    addBook: (_, { title, authorId, tags, publishedYear }, ctx) => {
      requireAuth(ctx);
      const exists = authors.some(a => a.id === authorId);
      if (!exists) {
        throw new Error("Author not found");
      }
      const newBook = {
        id: `b${books.length + 1}`,
        title,
        authorId,
        tags,
        publishedYear: publishedYear ?? null
      };
      books.push(newBook);
      return newBook;
    }
  }
};

// --- Very basic auth: require 'Authorization: Bearer dev-token' for mutations ---
function requireAuth(ctx) {
  if (ctx.token !== 'dev-token') {
    throw new Error("Unauthorized: send header 'Authorization: Bearer dev-token' for mutations");
  }
}

// --- Server bootstrap ---
const server = new ApolloServer({ typeDefs, resolvers });

const { url } = await startStandaloneServer(server, {
  listen: { port: 4000 },
  context: async ({ req }) => {
    // Parse token from Authorization header, e.g. "Bearer dev-token"
    const auth = req.headers["authorization"] || "";
    const token = auth.startsWith("Bearer ") ? auth.slice(7) : null;
    return {
      token,
      loaders: { authorById: authorByIdLoader }
    };
  }
});

console.log(`🚀 GraphQL ready at ${url}`);
console.log(`Try open the URL in your browser to use the embedded Apollo Sandbox`);
console.log(`Example query:
  query {
    books(tag: "scifi") { id title author { name } }
  }
`);
