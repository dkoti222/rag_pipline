## Basic RAG Project

1.Create  our knowledge base(some .txt files)
2.Docment Loading
3.Chunking
4.Create Embeddings
5.Store the embedding into our vector DB
6.Create query
7.Create Embeddings
8.Retrive relevant Chunks from vector DB
9.Pass the Chunks and query into LLM
10.Genarate the final response of our query







1. Set up the Qdrant account
2. Create a cluster
3. Set up the project (empty repo)
4. `npm init`
5. Create a `.env` file and paste `QDRANT_API_KEY` and `QDRANT_HOST` in it
6. `git init` and add a `.gitignore` file
7. `npm install @qdrant/js-client-rest`
8. Connect to Qdrant Cloud
9. `npm i -D @types/node`
10. Add the node type in `tsconfig`
11. Create a collection named `items`
12. Build a points array from the data
13. Upsert the points to the collection
14. `npm install dotenv` and add `import "dotenv/config"` to indexing.ts
15. Run the code, and you should see the collection getting updated